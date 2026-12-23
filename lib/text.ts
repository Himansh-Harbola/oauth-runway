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
    .replace(BLOCK_END, '\n')
    .replace(/<(td|th)\b[^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' '))
  return decode(text).replace(/[ \t\r\f]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function titleOf(html: string): string {
  return decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 160)
}

const RELEVANT = /review|approv|verif|redirect|callback|client.?(id|secret)|oauth|publish|marketplace|submi|partner|limit|sandbox|production|test user|scope|\bdays?\b|\bweeks?\b|rate|\bfee|\bAI\b|terms/i

/** Long pages are cut down to the lines that can matter, with their neighbours, in page order. */
export function trimToRelevant(text: string, max = 45_000): string {
  if (text.length <= max) return text
  const lines = text.split('\n'), keep = new Set<number>()
  lines.forEach((line, i) => { if (i < 8 || RELEVANT.test(line)) for (let k = i - 1; k <= i + 1; k++) keep.add(k) })
  let out = '', last = -2
  for (let i = 0; i < lines.length && out.length < max; i++) if (keep.has(i)) { out += (i > last + 1 ? '\n[...]\n' : '\n') + lines[i]; last = i }
  return out.slice(0, max)
}
