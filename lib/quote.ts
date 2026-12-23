/** How a quote and its page are named and linked. Used in the browser too, so nothing heavy is imported here. */

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Page titles arrive with front matter, site names and menu text stuck to them. Better no title than a wrong one. */
export function pageName(title: string, url: string): string {
  const t = title.replace(/^(title|name):\s*/i, '').replace(/^[#>\s"']+/, '').replace(/\s*Skip to (main )?content.*$/i, '').split(/ [|·] /)[0].replace(/ [-–] [^-–]*\b(help|docs|documentation|learn|changelog|developers?)$/i, '').replace(/["'\s]+$/, '').trim()
  const good = t.length > 3 && t.length <= 72 && !/^(description|canonical_url|agent|last modified|you are reading)/i.test(t) && !/\]\(/.test(t) && !/[.!?]$/.test(t)
  if (good) return t
  const last = new URL(url).pathname.replace(/\.md$/, '').split('/').filter(Boolean).at(-1) ?? ''
  return /[a-z]{3}/i.test(last) ? upper(last.replace(/[-_]+/g, ' ')) : new URL(url).hostname
}

/** Quotes are stored as the page has them. For reading, link targets and formatting marks go. */
export const readable = (quote: string) => quote.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\{#[\w-]+\}/g, '').replace(/\\([^\w\s])/g, '$1').replace(/[*`]+/g, '').replace(/^\s*[#>-]+\s*/gm, '').replace(/\s+/g, ' ').trim()

/** Opens the page at the quote in browsers that support it, and at the top in the rest. */
export function quoteLink(url: string, quote: string): string {
  const words = readable(quote).split(' '), part = (ws: string[]) => encodeURIComponent(ws.join(' ')).replace(/-/g, '%2D')
  const text = words.length <= 10 ? part(words) : `${part(words.slice(0, 5))},${part(words.slice(-5))}`
  return `${url.replace(/#.*$/, '')}#:~:text=${text}`
}
