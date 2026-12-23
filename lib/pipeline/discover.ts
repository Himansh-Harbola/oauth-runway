import { aboutBuilding, developerHosts, docsSite, siteOf, sourceOf } from '../official.ts'
import { canonical, linksIn, readPage, samePage, type Page } from '../pages.ts'
import { safeFetch } from '../safe-fetch.ts'
import type { Guide, Observation, SourceKind } from '../schema.ts'
import type { Hit } from '../search.ts'
import { promise } from '../words.ts'
import { restOver, search, type Run } from './context.ts'

/** Collects pages that might answer the questions: nine searches, the provider's developer sites, and their own indexes. */

export type Candidate = { id: string; url: string; title: string; excerpt: string; source: SourceKind; developerHost: string | null; score: number }
type Oauth = Guide['app']['oauth']

const MOST_CANDIDATES = 40, EACH_FURTHER = 5
const WORTH: Record<SourceKind, number> = { official: 3, official_unconfirmed: 2, official_blog: 1, official_forum: 1, composio: 0, reported: -1 }

/** The same help article in Italian and in Korean says nothing new, and takes the place of a page that does. */
const TRANSLATED = /\/(?:docs?[-_])?(?:ar|cs|da|de|es|fi|fr|he|hu|id|it|ja|ko|nb|nl|no|pl|pt|ro|ru|sv|th|tr|uk|vi|zh)(?:[-_][a-z]{2,4})?\/|^https?:\/\/(?:de|es|fr|it|ja|ko|nl|pl|pt|ru|zh)\./i

export function rank(run: Pick<Run, 'subject'>, hits: (Hit & { bonus?: number })[]): Omit<Candidate, 'id'>[] {
  const byAddress = new Map<string, Omit<Candidate, 'id'>>(), names = run.subject.name.toLowerCase().split(/[()]/).map(n => n.replace(/[^\p{L}\p{N}]/gu, '')).filter(n => n.length > 1)
  // The same page with and without "?tab=2" is one page.
  const plainPaths = new Set(hits.map(h => canonical(h.url)).filter(u => !u.includes('?')))
  for (const hit of hits) {
    const full = canonical(hit.url), bare = full.split('?')[0].replace(/\/$/, ''), url = plainPaths.has(bare) ? bare : full, source = sourceOf(url, run.subject.sites), seen = byAddress.get(samePage(url))
    // Another company's page about its own review process answers the wrong question, however well it matches.
    if (TRANSLATED.test(url) || /^https?:\/\/[^/]*@|\/\.well-known\/|\.(?:json|xml|png|jpe?g|svg|zip)$|\/search\/?\?/i.test(url)) continue
    if (source === 'reported' && !names.some(n => `${hit.title} ${url}`.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(n))) continue
    const score = promise(hit).score + WORTH[source] + (hit.bonus ?? 0)
    if (seen) { seen.score = Math.max(seen.score, score) + 0.5; if (hit.excerpt.length > seen.excerpt.length) seen.excerpt = hit.excerpt; seen.title ||= hit.title; continue }
    byAddress.set(samePage(url), { url, title: hit.title, excerpt: hit.excerpt, source, developerHost: null, score })
  }
  return [...byAddress.values()].sort((a, b) => b.score - a.score)
}

/** The addresses a sign-in server publishes about itself. Also shows whether clients can register themselves. */
async function readMetadata(run: Run): Promise<{ oauth: Oauth; observations: Observation[] }> {
  const oauth: Oauth = { authorizeUrl: null, tokenUrl: null, pkce: [], registers: false }, observations: Observation[] = []
  const hosts = ['', 'auth.', 'accounts.', 'api.', 'mcp.'].map(prefix => prefix + run.subject.site)
  await Promise.all(hosts.flatMap(host => ['oauth-authorization-server', 'openid-configuration'].map(async name => {
    const url = `https://${host}/.well-known/${name}`
    try {
      const reply = await safeFetch(url, { signal: run.signal, timeoutMs: 5000 }), found = reply.status === 200 ? JSON.parse(reply.body) as Record<string, unknown> : {}
      const at = (key: string) => typeof found[key] === 'string' ? found[key] as string : null, authorizeUrl = at('authorization_endpoint'), registers = at('registration_endpoint') !== null
      if (!authorizeUrl) return
      for (const address of [authorizeUrl, at('token_endpoint')]) if (address && siteOf(address) !== run.subject.site) run.subject.sites.add(address, 'metadata')
      const isMcp = host.startsWith('mcp.') || /mcp/i.test(authorizeUrl)
      if (!isMcp && !oauth.authorizeUrl) Object.assign(oauth, { authorizeUrl, tokenUrl: at('token_endpoint'), pkce: Array.isArray(found.code_challenge_methods_supported) ? found.code_challenge_methods_supported.map(String) : [], registers })
      if (observations.some(o => o.detail.includes(host))) return
      const statement = isMcp && registers ? `${run.subject.name}'s MCP server publishes an address where a client can register itself. We did not try it, and it may let in only clients it already knows.`
        : `${run.subject.name} publishes the addresses of its OAuth sign-in${registers ? ', including one where clients can register themselves' : ''}.`
      observations.push({ id: `o${observations.length + 1}`, kind: 'probe', audience: 'all', statement, detail: `Read ${url}: sign-in address ${authorizeUrl}.`, observedAt: new Date().toISOString(), logRef: url, reached: null, notTested: null })
      run.tell({ type: 'probe', what: `Sign-in details at ${host}`, found: true, note: statement })
    } catch { /* most hosts have none */ }
  })))
  return { oauth, observations }
}

/** llms.txt and sitemaps are lists of pages, so they are followed and never quoted. */
async function readIndex(run: Run, url: string): Promise<Hit[]> {
  try {
    const reply = await safeFetch(url, { signal: run.signal, timeoutMs: 6000 })
    if (reply.status !== 200) return []
    if (url.endsWith('.txt')) return /^\s*</.test(reply.body) ? [] : linksIn(reply.body, reply.url).map(l => ({ url: l.href, title: l.text, excerpt: '' }))
    const places = [...reply.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'))
    const nested = /<sitemapindex/.test(reply.body) ? places.filter(p => /doc|dev|help|guide/i.test(p)).concat(places).slice(0, 2) : []
    return nested.length ? (await Promise.all(nested.map(p => readIndex(run, p.includes('.xml') ? p : p + '.xml')))).flat() : places.map(p => ({ url: p, title: '', excerpt: '' }))
  } catch { return [] }
}

async function askDeveloperSites(run: Run): Promise<{ hosts: Page[]; hits: Hit[] }> {
  const addresses = developerHosts([run.subject.site, ...run.subject.sites.list().filter(s => s.site !== run.subject.site && s.standing !== 'reported').map(s => s.site)])
  const pages = await Promise.all(addresses.map(url => readPage(url, { signal: run.signal, timeoutMs: 6000 })))
  const hosts: Page[] = [], seen = new Set<string>()
  pages.forEach((page, i) => {
    const where = canonical(page.finalUrl), answered = page.status === 200 && page.via !== 'unreadable' && page.text.length > 300
    run.coverage.developerHosts.push({ url: addresses[i], answered })
    if (!answered || seen.has(where) || sourceOf(where, run.subject.sites) === 'reported') return
    for (const link of page.links) { run.subject.sites.addGithub(link.href); run.subject.sites.addRelated(link.href) }
    seen.add(where); hosts.push(page); run.opened.set(where, page); run.opened.set(canonical(addresses[i]), page)
  })
  const origins = [...new Set([...hosts.map(p => new URL(p.finalUrl).origin), `https://${run.subject.site}`])]
  const lists = await Promise.all([...origins.slice(0, 5).map(o => readIndex(run, `${o}/llms.txt`)), ...origins.filter(o => o !== `https://${run.subject.site}`).slice(0, 2).map(o => readIndex(run, `${o}/sitemap.xml`))])
  return { hosts, hits: [...hosts.flatMap(p => p.links.map(l => ({ url: l.href, title: l.text, excerpt: '' }))), ...lists.flat()] }
}

export async function discover(run: Run): Promise<{ candidates: Candidate[]; oauth: Oauth; observations: Observation[] }> {
  const { name, site, docs } = run.subject
  const questions = [
    { objective: `How a developer creates an OAuth app with ${name} so that other people's ${name} accounts can connect`, queries: [`${name} create OAuth app developer`, `${name} OAuth client ID redirect URL`], max: 10 },
    { objective: `How ${name} reviews, approves or verifies third-party apps before outside users can connect, what it asks for and how long it takes`, queries: [`${name} app review approval process`, `${name} app verification submission requirements`, `${name} app review how long`], max: 10 },
    { objective: `Who can connect to an unreviewed ${name} app, user limits before approval, whether calling the API needs a paid plan, and recent changes to the developer rules`, queries: [`${name} unverified app user limit test users`, `${name} developer changelog API terms`, `${name} API pricing paid access`], max: 10 },
    { objective: `${name}'s own pages about publishing an OAuth app and getting it approved`, queries: [docs === site ? 'publish OAuth app review requirements' : `${name} publish OAuth app review requirements`], max: 10, site: docs },
  ]
  // In nine graded guides, most of what was missing stood on a page that no search had turned up. These are the kinds of page.
  const further = [
    { objective: `${name}'s own terms for developers: API terms of use, developer policy, rules for an app's name and logo, and what they say about AI`, queries: [`${name} API terms of use for developers`, `${name} developer policy AI`, `${name} brand guidelines app name logo`], max: 10 },
    { objective: `How a developer lets testers, test users or a sandbox account use a ${name} app before it is approved, and how to add them`, queries: [`${name} add test users app`, `${name} sandbox test account developer`], max: 10 },
    { objective: `${name}'s own OAuth reference: sign-in address, scopes, rules for the redirect address, how long access and refresh tokens last`, queries: [`${name} OAuth 2.0 authorization scopes`, `${name} refresh token expiration`], max: 10 },
    { objective: `How an administrator of a ${name} customer allows or blocks third-party apps, and what changes after an app is approved`, queries: [`${name} admin approve third-party apps`, `${name} update approved app new scopes review`], max: 10 },
    { objective: `Whether ${name} still accepts new apps and API access requests: what it has closed, ended, limited or moved in the last twelve months, from what date, and what replaces it`, queries: [`${name} API no longer accepting new applications`, `${name} API deprecation shutdown announcement`, `${name} developer changelog access ends`], max: 10 },
    { objective: `How a customer of ${name} lets another company's product into its own ${name} account: connect, authorize or install an app, act on behalf of another account, or hand over a key`, queries: [`${name} let customers connect their own ${name} account to my application`, `${name} authorize access to another account on behalf of customers`], max: 10 },
  ]
  const [metadata, developer, found, more] = await Promise.all([readMetadata(run), askDeveloperSites(run), Promise.all(questions.map(q => search(run, q))), Promise.all(further.map(q => search(run, q, true)))])
  // Without an answer about the review there is no guide worth waiting for, so what was refused is asked once more.
  const aboutReview = () => found[1].ok || found[3].ok
  if (!aboutReview() && await restOver(run)) await Promise.all(questions.map(async (q, i) => { if (!found[i].ok) found[i] = await search(run, q) }))
  run.coverage.reviewSearchSucceeded = aboutReview()

  const official = (url: string) => sourceOf(url, run.subject.sites).startsWith('official')
  const seen = [...found, ...more].flatMap(f => f.hits.map(h => h.url))
  run.subject.sites.addSameName(seen); run.subject.docs = docsSite(seen, run.subject.sites, site)
  const listed = developer.hits.filter(h => official(h.url) && aboutBuilding(h.url) && promise(h).topics.length)
  const ranked = rank(run, [...found.flatMap(f => f.hits.map(h => ({ ...h, bonus: 1 }))), ...listed])
  const doors = developer.hosts.map(page => ({ url: canonical(page.finalUrl), title: page.title, excerpt: page.text.slice(0, 400), source: sourceOf(page.finalUrl, run.subject.sites), developerHost: new URL(page.finalUrl).hostname, score: 4 }))
  const inHost = (url: string) => { try { const host = new URL(url).hostname; return doors.find(d => d.developerHost === host)?.developerHost ?? null } catch { return null } }
  const rest = ranked.filter(c => !doors.some(d => samePage(d.url) === samePage(c.url)) && c.score > 0).map(c => ({ ...c, developerHost: inHost(c.url) }))
  const list = [...doors, ...rest.slice(0, MOST_CANDIDATES - doors.length)], listedNow = new Set(list.map(c => samePage(c.url)))
  // Each further question adds its own best pages at the end, in the order of the search. It never pushes another page out.
  for (const { hits } of more) for (const c of hits.flatMap(h => rank(run, [h])).filter(c => c.source.startsWith('official') && !listedNow.has(samePage(c.url))).slice(0, EACH_FURTHER)) if (!listedNow.has(samePage(c.url))) { listedNow.add(samePage(c.url)); list.push({ ...c, developerHost: inHost(c.url) }) }
  const candidates = list.map((c, i) => ({ ...c, id: `u${i + 1}` }))
  return { candidates, ...metadata }
}
