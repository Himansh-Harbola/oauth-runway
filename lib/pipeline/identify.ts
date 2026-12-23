import known from '../../data/families.json' with { type: 'json' }
import { ABOUT_OTHERS, isShared, nameOf, OfficialSites, siteOf } from '../official.ts'
import { readPage, type Page } from '../pages.ts'
import { searchWith, type Context, type Found, type SearchService } from '../search.ts'

/** Which product did the person mean? Settled before any research, because a search engine answers confidently about the wrong company. */

export type Identity = { name: string; site: string; how: 'typed_site' | 'two_hints' | 'unconfirmed'; sites: OfficialSites; home: Page | null; searches: Found[] }
export type Unsure = { name: string; reason: 'ambiguous' | 'one_hint' | 'search_failed' | 'nothing_found'; options: string[]; searches: Found[] }

const key = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')
const label = (site: string) => key(nameOf(site))
function mentions(name: string, page: { title: string; url?: string }): boolean {
  const words = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1), text = ` ${page.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `
  return words.length > 0 && (words.every(w => text.includes(` ${w} `)) || key(page.title).includes(key(name)) || (!!page.url && key(page.url).includes(key(name))))
}

/** "Tiktok" in a catalog is "TikTok" on its own pages. Only capitals are ever changed. */
export function spelledBy(name: string, titles: string[]): string {
  const times = new Map<string, number>()
  for (const title of titles) for (const word of new Set(title.match(new RegExp(`(?<![\\p{L}\\p{N}.])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}]|\\.\\p{L})`, 'giu')) ?? [])) times.set(word, (times.get(word) ?? 0) + 1)
  const [best] = [...times].filter(([word]) => word !== word.toUpperCase() || word.length <= 4 || !times.has(name)).sort((a, b) => b[1] - a[1])
  return best && best[1] >= 2 && best[1] > (times.get(name) ?? 0) && best[0] !== best[0].toLowerCase() ? best[0] : name
}

/** Twitter is X now: the new name is on the buttons, the old one is what people still type and search for. */
export function nowCalled(name: string, site: string, titles: string[]): string {
  const label = nameOf(site), plain = label.charAt(0).toUpperCase() + label.slice(1), now = spelledBy(plain, titles)
  const used = titles.filter(t => new RegExp(`(?<![\\p{L}\\p{N}.])${now.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(t)).length
  return used >= 2 && key(now) !== key(name) ? `${now} (${name})` : name
}

/** Which other domains the company's own pages send people to for developer matters. */
const DEVELOPER_LINK = /developer|\bdocs?\b|documentation|\bapi\b|help|support/i
export function learnFrom(home: Page, sites: OfficialSites) {
  const own = siteOf(home.url)
  if (siteOf(home.finalUrl) !== own) sites.add(home.finalUrl, 'redirect')
  for (const link of home.links) if (siteOf(link.href) !== own && DEVELOPER_LINK.test(link.text + ' ' + link.href)) sites.add(link.href, 'linked')
}

export async function identify(input: { name: string; site: string | null }, services: SearchService[], context: Context, restOver = async () => false): Promise<Identity | Unsure> {
  const { name } = input, wanted = key(name)
  if (input.site) {
    const home = await readPage(`https://${input.site}/`, { signal: context.signal, timeoutMs: 8000 }), sites = new OfficialSites(input.site)
    learnFrom(home, sites)
    return { name, site: input.site, how: 'typed_site', sites, home, searches: [] }
  }

  const look = () => searchWith(services, { objective: `Official website and developer documentation of the product called ${name}`, queries: [`${name} developer documentation API`, `${name} OAuth app`], max: 10 }, context), searches = [await look()]
  if (!searches[0].ok && await restOver()) searches.push(await look())
  const found = searches.at(-1)!

  const votes = new Map<string, { hits: number; named: number }>()
  for (const hit of found.hits) {
    const site = siteOf(hit.url)
    if (!site || (ABOUT_OTHERS.has(site) && label(site) !== wanted)) continue
    const v = votes.get(site) ?? { hits: 0, named: 0 }
    votes.set(site, { hits: v.hits + 1, named: v.named + (mentions(name, hit) ? 1 : 0) })
  }
  const closeness = (site: string) => { const l = label(site); return l === wanted ? 2 : l.length >= 4 && (wanted.startsWith(l) || l.startsWith(wanted)) ? 1 : 0 }
  // Search often returns only the developer site, so the plain address of the name is always tried too.
  const plain = `${wanted}.com`
  if (/^[a-z0-9]{2,40}$/.test(wanted) && !votes.has(plain)) votes.set(plain, { hits: 0, named: 0 })
  const likely = [...votes].map(([site, v]) => ({ site, ...v, close: closeness(site) })).filter(c => c.close || c.named >= 3).sort((a, b) => (b.close - a.close) || (b.hits - a.hits)).slice(0, 4)
  const homes = await Promise.all(likely.map(c => readPage(`https://${c.site}/`, { signal: context.signal, timeoutMs: 6000 }))), renamed = new Map<string, string>()

  // A renamed company answers under its new address: twitter.com sends everyone to x.com, so pages found there are its pages.
  const foundAt = (site: string) => found.hits.filter(h => siteOf(h.url) === site).length
  likely.forEach((c, i) => {
    const now = siteOf(homes[i].finalUrl)
    if (c.close !== 2 || !now || now === c.site || isShared(now) || likely.some(x => x.site === now) || foundAt(now) <= c.hits) return
    // A small business may send its address to its Facebook page. That does not make it Facebook.
    if (ABOUT_OTHERS.has(now) && !(known.sites as Record<string, string[]>)[c.site]?.includes(now)) return
    renamed.set(c.site, now); c.hits += foundAt(now)
  })

  // One company can own several of these. Its own pages say so by linking or redirecting to the others.
  const together = (a: number, b: number) => {
    const listed = (known.sites as Record<string, string[]>)[likely[a].site]?.includes(likely[b].site), reaches = siteOf(homes[a].finalUrl) === likely[b].site || homes[a].links.some(l => siteOf(l.href) === likely[b].site)
    const sharedDocs = isShared(likely[b].site) && likely[a].close === 2 && likely[b].close === 2
    return listed || sharedDocs || (reaches && !ABOUT_OTHERS.has(likely[b].site))
  }
  const groups: number[][] = []
  likely.forEach((_, i) => { const mine = groups.find(g => g.some(j => together(i, j) || together(j, i))); if (mine) mine.push(i); else groups.push([i]) })
  const scored = groups.map(members => {
    const hits = members.reduce((n, i) => n + likely[i].hits, 0), named = members.reduce((n, i) => n + likely[i].named, 0)
    const says = members.filter(i => mentions(name, { title: homes[i].title })), exact = members.filter(i => likely[i].close === 2)
    const hints = [exact.length > 0, says.length > 0, hits >= 2 && (exact.length > 0 || members.some(i => likely[i].close === 1)), named >= 3].filter(Boolean).length
    // The main site is the plain name, best on .com; the rest of the family is added as official.
    const main = [...members].sort((a, b) => Number(isShared(likely[a].site)) - Number(isShared(likely[b].site)) || (likely[b].close - likely[a].close) || Number(likely[b].site.endsWith('.com')) - Number(likely[a].site.endsWith('.com')) || Number(homes[b].via !== 'unreadable') - Number(homes[a].via !== 'unreadable') || likely[b].hits - likely[a].hits)[0]
    return { members, main, hits, hints }
  }).filter(g => g.hits > 0 || g.hints >= 2).sort((a, b) => b.hits - a.hits || b.hints - a.hints)

  // Search is busy: the plain address may still do, when its own page carries the name. The guide then asks the reader to check it.
  if (!found.ok && !(scored[0]?.hints >= 2)) return { name, reason: 'search_failed', options: [], searches }
  if (!scored.length) return { name, reason: 'nothing_found', options: [], searches }
  const address = (i: number) => renamed.get(likely[i].site) ?? likely[i].site
  const [best, second] = scored, options = scored.slice(0, 4).map(g => address(g.main))
  if (best.hints < 2) return { name, reason: 'one_hint', options, searches }
  if (second && second.hints >= 2 && second.hits >= 2 && best.hits < second.hits * 2) return { name, reason: 'ambiguous', options, searches }

  const site = address(best.main), home = homes[best.main], sites = new OfficialSites(site)
  if (site !== likely[best.main].site) sites.add(likely[best.main].site, 'redirect')
  learnFrom(home, sites); sites.addSameName(found.hits.map(h => h.url))
  for (const i of best.members) if (i !== best.main && (likely[i].close === 2 || together(best.main, i))) sites.add(likely[i].site, together(best.main, i) && !isShared(likely[i].site) ? 'linked' : 'same_name')
  const titles = [home.title, ...found.hits.map(h => h.title)]
  return { name: renamed.has(likely[best.main].site) ? nowCalled(name, site, titles) : spelledBy(name, titles), site, how: found.ok ? 'two_hints' : 'unconfirmed', sites, home, searches }
}
