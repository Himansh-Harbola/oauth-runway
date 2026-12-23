import { comparable } from './normalize.ts'
import type { Claim, Guide } from './schema.ts'

/** Words that any product may carry, so they tell two of them apart no better than the provider's own name does. */
const COMMON = /^(?:apps?|apis?|the|and|for|with|platforms?|developers?|accounts?|integrations?)$/
const words = (text: string) => comparable(text).split(' ').filter(w => w.length > 2 && !COMMON.test(w)).map(w => w.replace(/s$/, ''))

/** The sentence itself names the product that it is about, so the label is more than a small model's guess. */
export const namesItsProduct = (c: Pick<Claim, 'product' | 'quote'>) => { const quote = comparable(c.quote); return !!c.product && words(c.product).some(w => quote.includes(w)) }

/** Everything the provider is called: Threads belongs to Meta, and "Meta Horizon Store" is still another product. */
export const makerOf = (app: Pick<Guide['app'], 'name' | 'officialSites'>) => [app.name, ...app.officialSites.map(s => s.site.split('.')[0])].join(' ')

/**
 * One site often documents several products: what Reddit asks of a Devvit app says nothing about its Data API. A fact is about another
 * product when no word of that product's name stands in the products the cited facts are about. A fact that names no product always counts.
 */
export function ofOtherProducts(maker: string, claims: Iterable<Claim>, cited: Iterable<string>): Set<string> {
  const all = [...claims], ids = new Set(cited), names = new Set(words(maker)), own = new Set(all.flatMap(c => ids.has(c.id) && c.product ? words(c.product) : []))
  if (!own.size) return new Set()
  return new Set(all.filter(c => { const said = c.product ? words(c.product).filter(w => !names.has(w)) : []; return said.length > 0 && !said.some(w => own.has(w)) }).map(c => c.id))
}
