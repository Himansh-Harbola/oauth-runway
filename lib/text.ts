/** Page HTML to the plain text a person would read. Quotes are compared with exactly this text. */

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...', bull: '*', middot: '·', copy: '(c)', reg: '(R)', trade: '(TM)', rarr: '->', larr: '<-', times: 'x', laquo: '"', raquo: '"', zwnj: '', shy: '' }

export function decode(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] !== '#') return NAMED[entity.toLowerCase()] ?? match
    const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
    try { return String.fromCodePoint(code) } catch { return ' ' }
  })
}

const INLINE = /<\/?(a|abbr|b|strong|em|i|code|span|u|sup|sub|mark|small|font|kbd|time|wbr)\b[^>]*>/gi
const BLOCK_END = /<\/(p|li|h[1-6]|div|section|article|tr|table|ul|ol|dl|dt|dd|blockquote|pre|header|footer|nav|main|aside|summary|details|button|label)>/gi

/** Past the last end there is nothing to find. Looking for one from each of a million beginnings would stop the server on a broken page. */
function upToLast(html: string, end: RegExp, change: (part: string) => string): string {
  let at = 0
  for (const m of html.matchAll(end)) at = m.index + m[0].length
  return change(html.slice(0, at)) + html.slice(at)
}

export function htmlToText(html: string): string {
  let text = upToLast(html, /-->/g, part => part.replace(/<!--[\s\S]*?-->/g, ' '))
  text = upToLast(text, /<\/(?:script|style|svg|noscript|template|iframe)>/gi, part => part.replace(/<(script|style|svg|noscript|template|iframe)\b[\s\S]*?<\/\1>/gi, ' '))
  text = upToLast(text, />/g, part => part
    .replace(INLINE, '')
    .replace(/<(br|hr)\b[^>]*>/gi, '\n')
    // Without its mark a line below "You shall not:" reads as something you may do.
    .replace(/<li\b[^>]*>\s*(?:<p\b[^>]*>\s*)?/gi, '\n- ')
    .replace(BLOCK_END, '\n')
    .replace(/<(td|th)\b[^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' '))
  return decode(text).replace(/[ \t\r\f]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

const VOID = /^(?:br|hr|wbr|img|p|li|td|th|tr)$/i, PAIRED = /^(?:a|abbr|b|blockquote|code|dd|details|div|dl|dt|em|figure|figcaption|font|g|h[1-6]|i|iframe|kbd|mark|ol|path|picture|pre|section|small|source|span|strong|sub|summary|sup|svg|table|tbody|thead|u|ul|video)$/i
const WITHIN = /^(?:a|abbr|b|code|em|font|i|kbd|mark|small|span|strong|sub|sup|u|wbr|Anchor|Link|Tooltip)$/, LINKED = /<(a|[A-Z][A-Za-z]*)\b([^<>]*?\s)href=["']([^"'<>\s]+)["']([^<>]*?)(?:\/>|>(?:([^<]{0,300})<\/\1>)?)/g
const named = (attributes: string, name: string) => new RegExp(`\\b${name}=["']([^"'<>]+)["']`).exec(attributes)?.[1]

/**
 * Docs that come as Markdown keep tags such as <Anchor href="..."> and <br />. Left in, they cut a sentence in two: the quote of
 * a true fact is not found, and the address inside is lost. A link becomes a Markdown link, other tags go. Code stays as it is,
 * and so does a placeholder such as <YOUR_API_ID>.
 */
export function markdownToText(text: string): string {
  const closed = new Set([...text.matchAll(/<\/([A-Za-z][\w.]*)\s*>/g)].map(m => m[1]))
  const link = (whole: string, _name: string, before: string, href: string, after: string, inner = '') => {
    const title = named(before + after, 'title'), words = inner.trim() || named(before + after, 'label')
    return title ? `[${title}](${href})\n${inner}` : words ? `[${words}](${href})` : whole
  }
  const tag = (whole: string, name: string, rest: string) => {
    const real = VOID.test(name) || ((PAIRED.test(name) || /^[A-Z][a-z]/.test(name)) && (closed.has(name) || rest.includes('=') || rest.endsWith('/')))
    if (!real) return whole
    if (/^[bh]r$/i.test(name)) return '\n'
    const title = named(rest, 'title')
    return WITHIN.test(name) ? '' : title ? `\n${title}\n` : ' '
  }
  return decode(text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, i) => i % 2 ? part : upToLast(part, /-->/g, p => p.replace(/<!--[\s\S]*?-->/g, ' ')).replace(LINKED, link).replace(/<\/?([A-Za-z][\w.]*)((?:[\s/][^<>]*)?)>/g, tag)).join(''))
}

export function titleOf(html: string): string {
  return decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 160)
}

const RELEVANT = /review|approv|verif|redirect|callback|client.?(id|secret)|oauth|publish|marketplace|submi|partner|limit|sandbox|production|test user|scope|\bdays?\b|\bweeks?\b|rate|\bfee|\bAI\b|terms/i

/** Long pages are cut down to the lines that can matter, with their neighbours, in page order. */
export function trimToRelevant(text: string, max = 45_000): string {
  if (text.length <= max) return text
  const lines = text.split('\n')
  let out = ''
  // As many neighbours as fit. "You agree not to:" stands some lines above the point that matters, and without it a ban reads like a permission.
  for (const near of [12, 6, 3, 1]) {
    const keep = new Set<number>()
    lines.forEach((line, i) => { if (i < 8 || RELEVANT.test(line)) for (let k = i - near; k <= i + near; k++) keep.add(k) })
    let last = -2
    out = ''
    for (let i = 0; i < lines.length && out.length <= max; i++) if (keep.has(i)) { out += (i > last + 1 ? '\n[...]\n' : '\n') + lines[i]; last = i }
    if (out.length <= max) return out
  }
  return out.slice(0, max)
}
