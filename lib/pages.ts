import { BlockedUrlError, safeFetch } from './safe-fetch.ts'
import { htmlToText, markdownToText, titleOf } from './text.ts'

/** Reading one page, the same way for the library and for live runs, so a quote checked once checks again. */

export type Page = { url: string; finalUrl: string; title: string; status: number; via: 'direct' | 'markdown' | 'search_copy' | 'unreadable'; text: string; links: { href: string; text: string }[]; fetchedAt: string; published: string | null; reason: string | null }

/** When the page was written, read from its address or its own metadata. Never from a model. */
export function publishedOf(url: string, html: string): string | null {
  const inPath = url.match(/\/(20\d\d)[/-](0[1-9]|1[0-2])(?:[/-](0[1-9]|[12]\d|3[01]))?(?=[/-]|$)/)
  if (inPath) return `${inPath[1]}-${inPath[2]}-${inPath[3] ?? '01'}`
  const meta = html.match(/(?:article:published_time|datePublished|date_published)["'][^>]{0,40}?["'](20\d\d-\d\d-\d\d)/i) ?? html.match(/content=["'](20\d\d-\d\d-\d\d)[^"']*["'][^>]{0,40}article:published_time/i)
  return meta?.[1] ?? null
}

/** The year in a page's copyright line, when it is an old one: nobody has touched the page since. A recent year says nothing. */
export function leftAloneSince(text: string, thisYear = new Date().getFullYear()): string | null {
  // One footer serves every article of a help centre, new ones too, so its year says nothing about this page.
  if (/\bpowered by (?:zendesk|intercom|freshdesk|help ?scout)\b/i.test(text)) return null
  const last = Math.max(0, ...[...text.matchAll(/(?:©|\(c\)|\bcopyright\b)\s*(?:20\d\d\s*[-\u2013,]\s*)?(20\d\d)/gi)].map(m => Number(m[1])))
  return last && last <= thisYear - 3 ? `${last}-12-31` : null
}

const ENOUGH = 300, EMPTY = 'almost no text without a browser'
const WALL = /just a moment|access denied|attention required|verify you are (a )?human|enable javascript and cookies|unusual traffic/i

export function linksIn(html: string, base: string): Page['links'] {
  const out: Page['links'] = [], seen = new Set<string>()
  const add = (raw: string, text: string) => { try { const u = new URL(raw, base); u.hash = ''; if (u.protocol === 'https:' && !seen.has(u.href)) { seen.add(u.href); out.push({ href: u.href, text: text.replace(/\s+/g, ' ').trim().slice(0, 120) }) } } catch { /* not an address */ } }
  // Links do not stand inside links, so each is looked for between its own beginning and the next one.
  for (const part of html.split(/(?=<a\b)/i)) { const m = /^<a\b[^>]*?href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/i.exec(part.slice(0, 40_000)); if (m) add(m[1].replace(/&amp;/g, '&'), htmlToText(m[2])) }
  for (const m of html.matchAll(/\[([^\]]{1,160})\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g)) add(m[2], m[1])
  return out.slice(0, 800)
}

/** The same page under two addresses is one page. */
export function canonical(url: string): string {
  try {
    const u = new URL(url); u.hash = ''; u.protocol = 'https:'
    for (const name of [...u.searchParams.keys()]) if (/^(utm|ps_|gs|ref$|gclid|fbclid|cms_guid|hl$|lang$|locale$|source$|sort$|segment$|highlight$)/i.test(name)) u.searchParams.delete(name)
    return u.href.replace(/\/$/, '').replace(/\/index\.html?$/, '')
  } catch { return url }
}

/** Many docs sites list a page twice: for people, and as Markdown with ".md" at the end. For comparing only. A page is opened at the address where it was found. */
export const samePage = (url: string) => canonical(url).replace(/\.mdx?$/i, '')

export async function readPage(url: string, { signal, timeoutMs = 12_000 }: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<Page> {
  const page: Page = { url, finalUrl: url, title: '', status: 0, via: 'direct', text: '', links: [], fetchedAt: new Date().toISOString(), published: null, reason: null }
  try {
    const got = await safeFetch(url, { signal, timeoutMs }), html = /html/i.test(got.type) || /^\s*</.test(got.body)
    page.status = got.status; page.finalUrl = got.url; page.title = html ? titleOf(got.body) : (got.body.match(/^#\s+(.+)$/m)?.[1] ?? '').slice(0, 160)
    page.text = html ? htmlToText(got.body) : markdownToText(got.body); page.via = html ? 'direct' : 'markdown'; page.links = linksIn(html ? got.body : `${got.body}\n${page.text}`, got.url); page.published = publishedOf(got.url, got.body)
    const wall = WALL.test(page.title) || (page.text.length < 1500 && WALL.test(page.text))
    if (got.status === 200 && page.text.length >= ENOUGH && !wall) return page
    page.reason = wall ? 'asks for a human check' : got.status !== 200 ? `answered ${got.status}` : EMPTY
  } catch (error) {
    page.reason = error instanceof BlockedUrlError ? 'not a public web page' : /abort|timeout/i.test(String(error)) ? 'took too long' : error instanceof Error ? error.message.slice(0, 80) : 'failed'
  }
  return { ...page, via: 'unreadable', text: '' }
}

/** A page that opens but needs a browser to show anything. Search services keep copies of these. A refusal is different: it is the site's answer. */
export const needsBrowser = (page: Page) => page.via === 'unreadable' && (page.reason === EMPTY || /application\/pdf/.test(page.reason ?? ''))
export const isGone = (page: Page) => [401, 404, 410].includes(page.status) || page.reason === 'not a public web page'
export const withText = (page: Page, text: string, title = '', at: string | null = null): Page => ({ ...page, via: 'search_copy', text, title: page.title && page.title.length > 12 ? page.title : title || page.title, links: linksIn(text, page.finalUrl), fetchedAt: at ?? page.fetchedAt })

/** Runs jobs with at most `width` at a time, keeping their order. */
export async function pool<T, R>(items: T[], width: number, job: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length); let next = 0
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await job(items[i], i) } }))
  return out
}
