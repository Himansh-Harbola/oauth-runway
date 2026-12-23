import { getDomain, getDomainWithoutSuffix, parse } from 'tldts'
import known from '../data/families.json' with { type: 'json' }
import type { SourceKind } from './schema.ts'

/** Is this page the provider speaking? Decided from links, redirects and metadata, never because a name looks right. */

export type Signal = 'confirmed' | 'family' | 'redirect' | 'linked' | 'metadata' | 'same_name'
const WEIGHT: Record<Signal, number> = { confirmed: 2, family: 2, redirect: 2, linked: 1, metadata: 1, same_name: 1 }
export type PageKind = 'docs' | 'help' | 'legal' | 'changelog' | 'blog' | 'forum' | 'other'

/** Shared hosts: every customer has its own corner, so there the corner is the site, not the whole domain. */
const SHARED_HOSTS = new Set(['notion.site', 'canva.site', 'github.io', 'gitbook.io', 'readme.io', 'webflow.io', 'myshopify.com', 'wordpress.com', 'substack.com', 'atlassian.net', 'zendesk.com', 'freshdesk.com', 'helpscoutdocs.com', 'intercom.help', 'stoplight.io', 'mintlify.app', 'vercel.app', 'netlify.app', 'herokuapp.com', 'blogspot.com', 'hashnode.dev'])
/** Sites that write about everybody's API. A link to one of these says nothing about who runs it. */
export const ABOUT_OTHERS = new Set('github.com stackoverflow.com medium.com npmjs.com postman.com zapier.com make.com composio.dev nango.dev merge.dev youtube.com reddit.com wikipedia.org linkedin.com x.com twitter.com facebook.com instagram.com g2.com capterra.com rapidapi.com pipedream.com n8n.io dev.to pypi.org apitracker.io workos.com auth0.com unified.to paragon.so useparagon.com truto.one knit.dev getknit.dev apideck.com rollout.com producthunt.com crunchbase.com google.com apple.com'.split(' '))
const USER_HOSTS = new Set(['github.com', 'gist.github.com', 'sites.google.com', 'docs.google.com', 'drive.google.com'])

export function siteOf(url: string): string | null {
  try {
    const host = new URL(url).hostname, site = getDomain(host)
    return site && SHARED_HOSTS.has(site) ? host.split('.').slice(-site.split('.').length - 1).join('.') : site
  } catch { return null }
}
export const isShared = (site: string) => SHARED_HOSTS.has(getDomain(site) ?? '')
/** The name part of a site: "canva" for canva.dev, "pipedrive" for pipedrive.readme.io. */
export const nameOf = (site: string) => isShared(site) ? site.split('.')[0] : getDomainWithoutSuffix(site) ?? ''

export class OfficialSites {
  private readonly signals = new Map<string, Set<Signal>>()
  /** Sections of somebody else's site that belong to this provider, such as LinkedIn's documentation on Microsoft Learn. */
  private readonly sections: string[] = []

  constructor(confirmed: string | null) {
    if (!confirmed) return
    this.add(confirmed, 'confirmed')
    for (const site of (known.sites as Record<string, string[]>)[confirmed] ?? []) { if (site.includes('/')) this.sections.push(site); else this.add(site, 'family') }
  }

  add(siteOrUrl: string, signal: Signal) {
    const site = siteOrUrl.includes('/') ? siteOf(siteOrUrl) : siteOrUrl
    if (!site || SHARED_HOSTS.has(site) || (signal === 'linked' && ABOUT_OTHERS.has(site))) return
    this.signals.set(site, (this.signals.get(site) ?? new Set()).add(signal))
  }

  /** The provider's own organisation on GitHub, once its developer pages link to it. Discussions and issues there are its forum. */
  addGithub(url: string) {
    const [host, org] = url.replace(/^https:\/\//, '').split('/'), own = [...this.signals.keys()].map(nameOf)
    if (host === 'github.com' && org && own.some(name => name.length >= 3 && org.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(name)) && !this.sections.includes(`github.com/${org}/`)) this.sections.push(`github.com/${org}/`)
  }

  /** redditinc.com and reddithelp.com: the brand's name plus one plain company word, linked from the provider's own pages. */
  addRelated(url: string) {
    const site = siteOf(url), name = site && !isShared(site) ? nameOf(site).replace(/-/g, '') : ''
    if (site && [...this.signals.keys()].map(nameOf).some(own => own.length >= 3 && name.startsWith(own) && COMPANY_WORDS.has(name.slice(own.length)))) this.add(site, 'linked')
  }

  /** The brand's exact name on another ending (canva.com and canva.dev), seen at least three times in search results. */
  addSameName(urls: string[]) {
    const names = new Set([...this.signals].filter(([, s]) => s.has('confirmed') || s.has('family')).map(([site]) => nameOf(site)))
    const seen = new Map<string, number>()
    for (const url of urls) { const site = siteOf(url); if (site) seen.set(site, (seen.get(site) ?? 0) + 1) }
    for (const [site, times] of seen) if (times >= 3 && names.has(nameOf(site))) this.add(site, 'same_name')
  }

  standing(site: string | null): 'official' | 'official_unconfirmed' | 'reported' {
    const weight = [...(site ? this.signals.get(site) ?? [] : [])].reduce((sum, s) => sum + WEIGHT[s], 0)
    return weight >= 2 ? 'official' : weight === 1 ? 'official_unconfirmed' : 'reported'
  }

  ownsSection(url: URL) { return this.sections.some(section => (url.hostname + url.pathname).startsWith(section)) }

  list() { return [...this.signals].map(([site, signals]) => ({ site, signals: [...signals], standing: this.standing(site) })) }
}

const words = (list: string) => new Set(list.split(' '))
const COMPANY_WORDS = words('inc corp hq group labs help support docs dev developer developers api app apps status legal partner partners community')
/** Posts by anybody on a site that is itself the provider. What a user writes on Reddit is not Reddit speaking. */
const POSTS = /^(?:[\w-]+\.)?(?:reddit\.com\/(?:r\/(?!reddit\w*\/wiki\/)|u(?:ser)?\/)|youtube\.com\/(?:watch|shorts|@)|(?:x|twitter)\.com\/\w+\/status\/|linkedin\.com\/(?:pulse|posts|feed)\/|facebook\.com\/(?:groups|share|[\w.-]+\/posts)\/|instagram\.com\/(?:p|reels?)\/|(?:medium|tiktok|threads)\.(?:com|net)\/@)|^[^/]+\/@[\w.-]+\/(?:post|status|video|p)\//i
const FORUM = words('community communityhub communities forum forums discuss discussion discussions answers ideas devforum devcommunity dev-community developer-community developercommunity question questions')
/** The address of a post on Discourse, the forum software that most developer communities run: /t/how-long-does-it-take/6007. */
const DISCOURSE = /\/t\/[^/]+\/\d+(?:\/|$)/
/** A forum too, unless documentation is about them: Meta's /docs/threads, Discord's /docs/topics/oauth2, GitHub's /rest/issues. A post's number or ID after the word makes it a forum again. */
const TALK = words('thread threads topic topics issues')
const CHANGELOG = words('changelog changelogs change-log release-notes releasenotes releases whats-new')
const BLOG = words('blog blogs devblog news press newsroom engineering')
const LEGAL = words('legal terms terms-of-service terms-of-use tos policy policies agreement agreements privacy developer-terms api-terms developer-policy developer-policies')
const HELP = words('help support help-center helpcenter hc kb faq faqs')
const DOCS = words('docs doc documentation developer developers dev api apis reference guides guide learn platform')
const inTalk = (parts: string[]) => parts.some((p, i) => TALK.has(p) && (/^(?:\d+|(?=\w*\d)[a-z\d]{8,})$/.test(parts[i + 1] ?? '') || !parts.slice(0, i).some(before => DOCS.has(before))))

/** Whole words of the address only: LinkedIn's "community-management" pages are documentation, not a forum. */
export function kindOf(url: string): PageKind {
  let parts: string[]
  try { const u = new URL(url), host = parse(u.hostname); if (POSTS.test(u.hostname + u.pathname) || DISCOURSE.test(u.pathname)) return 'forum'; parts = [...(host.subdomain ?? '').split('.'), ...(host.publicSuffix === 'blog' ? ['blog'] : []), ...u.pathname.toLowerCase().split('/')].filter(Boolean) } catch { return 'other' }
  const has = (set: Set<string>) => parts.some(p => set.has(p))
  return has(CHANGELOG) ? 'changelog' : has(FORUM) || inTalk(parts) ? 'forum' : has(BLOG) ? 'blog' : has(LEGAL) ? 'legal' : has(DOCS) ? 'docs' : has(HELP) ? 'help' : 'other'
}

/** Docs, help, terms, news, forum or prices. A form template called "verification" and a customer's own form are on the provider's site too, and say nothing about building an app. */
export function aboutBuilding(url: string): boolean {
  try { const u = new URL(url); return kindOf(url) !== 'other' || u.hostname.endsWith('.dev') || /\/(?:pricing|plans|billing|partners?|marketplace)(?:\/|$)/i.test(u.pathname) } catch { return false }
}

export function sourceOf(url: string, sites: OfficialSites): SourceKind {
  const site = siteOf(url), host = (() => { try { return new URL(url) } catch { return null } })()
  if (site === 'composio.dev') return 'composio'
  if (!host) return 'reported'
  const standing = sites.ownsSection(host) ? 'official' : sites.standing(site)
  if (standing === 'reported') return 'reported'
  const kind = kindOf(url)
  const path = host.pathname.split('/').filter(Boolean)
  if (!sites.ownsSection(host) && USER_HOSTS.has(host.hostname) && path.length >= 2 && path[0] !== getDomainWithoutSuffix(host.hostname) && kind !== 'forum') return 'reported'
  return kind === 'forum' ? 'official_forum' : kind === 'blog' ? 'official_blog' : standing
}

/** Where the documentation stands, by the pages a search found. For Threads that is facebook.com: on threads.com there are only its users' posts. */
export function docsSite(urls: string[], sites: OfficialSites, own: string): string {
  const pages = new Map<string, number>()
  for (const url of new Set(urls)) { const site = siteOf(url); if (site && kindOf(url) === 'docs' && sourceOf(url, sites) === 'official') pages.set(site, (pages.get(site) ?? 0) + 1) }
  const [best] = [...pages].sort((a, b) => b[1] - a[1])
  return best && best[1] > (pages.get(own) ?? 0) ? best[0] : own
}

/** Places a provider's own developer pages usually live. Always offered as candidates, whatever search returned. */
export function developerHosts(sites: string[]): string[] {
  const [main, ...others] = sites
  return [...['developers.', 'developer.', 'docs.', 'dev.', 'api.'].map(prefix => `https://${prefix}${main}/`), `https://${main}/developers`,
    // Another official site may be the documentation itself (shopify.dev) or carry it (developer.intuit.com).
    ...others.slice(0, 3).flatMap(site => /\.dev$|^(?:docs?|api|developers?)/.test(site) ? [`https://${site}/`] : [`https://developer.${site}/`, `https://developers.${site}/`])].slice(0, 12)
}
