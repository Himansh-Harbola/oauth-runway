import { canonical, type Page } from './pages.ts'

/**
 * Where the app is made: the address behind "App dashboard" or "My apps" on the provider's own pages.
 * Taken from links and never from a model, so it cannot be invented. When no link is clear enough, none is shown.
 */
const PLACE = /\b(?:(?:apps?|applications?|developers?|api|cloud|partner|admin|integrations?)['’]?s?\s+(?:dashboard|console|portal|management|manager|settings|page|cent(?:er|re)|hub)|console|dashboard|builder hub|(?:my|your|manage|create|register|add|new)\s+(?:an?\s+|your\s+|the\s+|new\s+|a\s+new\s+)?(?:\p{Lu}\p{L}+\s+)?(?:apps?|applications?|integrations?|connections?|oauth\s+\w+|clients?|projects?))\b/iu
/** An address that is a workplace and not a page to read. */
const ROOM = /^https:\/\/(?:[\w-]*(?:console|dashboard|portal)|entra)\.|\/(?:console|dashboard|portal|my-?apps|my-?integrations|app-?management|builder-?hub|developer-?(?:hub|console|portal))\b|\/(?:apps|applications|integrations|clients|connections|credentials)(?:\/(?:new|create|mine|my))?$|\/(?:create|new)\/(?:oauth|apps?)$|\/settings\/(?:api|developers?)$/i
const READING = /^https:\/\/[\w-]*partner[\w-]*\.|^https:\/\/(?:docs?|help|support|blog|community|forum|status|learn|legal|marketplace|apps)\.|\/(?:docs?|documentation|guides?|reference|api[-_]?(?:reference|docs?|documentation|explorer)|help|support|articles?|blog|learn|tutorials?|changelog|hc|legal|terms|polic\w+|faqs?|community|forum|marketplace|store|directory|gallery|templates?|pricing|login|signin|sign-?up|download|status|events?|careers|contact|products?|solutions?|customers?|about|intl|partners?)\b|\.(?:pdf|md|png|svg)$/i
export const isReading = (url: string) => READING.test(url)
/** Where a person sees what they already said yes to, not where an app is made. */
const GRANTED = /\/settings\/(?:applications|apps\/authorizations)\b|\bauthori[sz]ed[-_ ]?(?:apps|connections)\b/i

/** On a dashboard's own host every address is a room. "/numbers" is about phone numbers: without a word about apps in the path, only the front door is sure. */
const OWN_HOST = /^(https:\/\/(?:[\w-]*(?:console|dashboard|portal)|entra)\.[^/]+)(\/.+)$/i, FOR_APPS = /(?:^|[/_-])(?:apps?|applications?|integrations?|clients?|connect(?:ions?)?|o?auth2?|apis?|keys?|credentials?|developers?|projects?|tokens?|settings|security|webhooks?|extensions?|plugins?|bots?)(?:[/_-]|$)/i
const frontDoor = (url: string) => { const room = OWN_HOST.exec(url); return room && !FOR_APPS.test(room[2]) ? room[1] : url }

export type Place = { url: string; seenOn: string }
export function consolesIn(pages: Pick<Page, 'finalUrl' | 'links'>[], isOwn: (url: string) => boolean): (Place & { score: number; words: string })[] {
  const found = new Map<string, Place & { score: number; words: string; pages: Set<string>; named: boolean }>()
  for (const page of pages) for (const link of page.links) {
    if (!link.href.startsWith('https://') || link.text.length > 60) continue
    const full = canonical(link.href).split(/[?#]/)[0].replace(/\/$/, ''), url = frontDoor(full)
    if (!ROOM.test(full) || READING.test(full) || GRANTED.test(full) || !isOwn(full)) continue
    const had = found.get(url) ?? { url, seenOn: page.finalUrl, score: 0, words: link.text, pages: new Set<string>(), named: false }
    if (!had.named && (PLACE.test(link.text) || (link.text.includes('.') && full.endsWith(link.text.replace(/^https?:\/\/(?:www\.)?|\/$/g, '').trim() || '-')))) Object.assign(had, { named: true, score: had.score + 2, seenOn: page.finalUrl, words: link.text })
    if (!had.pages.has(page.finalUrl)) { had.pages.add(page.finalUrl); if (had.pages.size <= 4) had.score++ }
    found.set(url, had)
  }
  return [...found.values()].filter(f => f.named).sort((a, b) => b.score - a.score || a.url.length - b.url.length)
}
/** One clear place, or none: named as such on at least two pages, or on one with no rival. */
export function consoleOf(pages: Pick<Page, 'finalUrl' | 'links'>[], isOwn: (url: string) => boolean): Place | null {
  const [first, second] = consolesIn(pages, isOwn)
  return first && (first.score >= 4 || !second) ? { url: first.url, seenOn: first.seenOn } : null
}
