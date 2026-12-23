/** Same words, different typography: curly quotes, long dashes, odd spaces. */
export function plain(text: string): string {
  return text.normalize('NFKC')
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '')
    .replace(/[\u2018\u2019\u201b]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, ' ').trim().toLowerCase()
}

/** For comparing a quote with a page. Also drops markdown marks and spaces before punctuation. */
export function comparable(text: string): string {
  return plain(text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~#>|\\]+/g, ' ')).replace(/ ([.,;:!?)])/g, '$1')
}

/** Letters and digits only, for pages whose copy differs in spacing or punctuation. */
export const skeleton = (text: string) => comparable(text).replace(/[^\p{L}\p{N}]/gu, '')
