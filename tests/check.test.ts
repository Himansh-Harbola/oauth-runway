import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { checkClaim, type CheckInput } from '../lib/check.ts'
import { comparable } from '../lib/normalize.ts'
import type { Claim } from '../lib/schema.ts'

const page = 'The review process typically takes 24–48 hours. Apps limited to 10 users need no review.\n401 Unauthorized\nYour key is wrong.\nAccess tokens expire after 60 days.'
const base: CheckInput = { question: 'review_time', statement: 'Review typically takes 24 to 48 hours.', quote: 'The review process typically takes 24–48 hours.', quantity: { min: 24, max: 48, unit: 'hour', per: null }, polarity: 'asserts' }

describe('claim checker', () => {
  it('accepts a claim the page supports, across dash styles', () => expect(checkClaim(base, page)).toBeNull())
  it('rejects a quote that is not on the page', () => expect(checkClaim({ ...base, quote: 'The review takes 24 to 48 hours at most.' }, page)).toBe('quote_not_on_page'))
  it('rejects one changed word', () => expect(checkClaim({ ...base, quote: 'The review process usually takes 24–48 hours.' }, page)).toBe('quote_not_on_page'))
  it('rejects a changed number in the statement', () => expect(checkClaim({ ...base, statement: 'Review typically takes 24 to 72 hours.' }, page)).toBe('statement_adds_number_72'))
  it('rejects a changed quantity', () => expect(checkClaim({ ...base, quantity: { min: 24, max: 72, unit: 'hour', per: null } }, page)).toBe('number_72_not_in_quote'))
  it('rejects a changed unit', () => expect(checkClaim({ ...base, quantity: { min: 24, max: 48, unit: 'day', per: null } }, page)).toBe('unit_not_in_quote'))
  it('rejects a token lifetime filed as a review time', () => expect(checkClaim({ ...base, statement: 'It takes 60 days.', quote: 'Access tokens expire after 60 days.', quantity: { min: 60, max: 60, unit: 'day', per: null } }, page)).toBe('not_a_review_time'))
  it('rejects a denial the page does not state', () => expect(checkClaim({ ...base, question: 'review_trigger', statement: 'Reviews are quick.', quantity: null, polarity: 'denies' }, page)).toBe('denial_without_sentence'))
  it('accepts a denial the page states', () => expect(checkClaim({ ...base, question: 'review_trigger', statement: 'Apps limited to 10 users need no review.', quote: 'Apps limited to 10 users need no review.', quantity: null, polarity: 'denies' }, page)).toBeNull())
  it('allows an error code that stands right beside the quote', () => expect(checkClaim({ ...base, question: 'common_errors', statement: '401 means your key is wrong.', quote: 'Your key is wrong.', quantity: null }, page)).toBeNull())
  it('finds a quote whose spacing differs', () => expect(checkClaim({ ...base, quote: 'The review process typically takes 24 – 48hours.' }, page)).toBeNull())
  it('rejects a quote that is too short to mean anything', () => expect(checkClaim({ ...base, quote: 'hours' }, page)).toBe('quote_not_on_page'))
})

// Every fact keeps the passage its quote stood in, as it was read from the live page. That is enough to check it again without the page.
const factsIn = (folder: string) => readdirSync(new URL(`../${folder}/`, import.meta.url)).flatMap(file => (JSON.parse(readFileSync(new URL(`../${folder}/${file}`, import.meta.url), 'utf8')) as { claims: Claim[] }).claims)
const facts = factsIn('library'), problems = (all: Claim[]) => all.flatMap(c => { const why = checkClaim(c, c.context); return why ? `${c.id} ${why}` : [] })
/** The facts that still pass after the change. A change that does not apply to a fact returns null. */
const survivors = (change: (fact: Claim, n: number) => Partial<Claim> | null) => facts.flatMap((fact, n) => { const wrong = change(fact, n); return wrong && checkClaim({ ...fact, ...wrong }, wrong.context ?? fact.context) === null ? fact.id : [] })
describe('the library, against the stored passages', () => {
  it('every fact passes', () => { expect(facts.length).toBeGreaterThan(300); expect(problems(facts)).toEqual([]) })
  it('so does every fact in the guides on the site', () => expect(problems(factsIn('guides'))).toEqual([]))
  it('a passage is more than the quote again, or passing would mean nothing', () => expect(facts.filter(f => f.context.length < comparable(f.quote).length + 40).map(f => f.id)).toEqual([]))
  it('fails with one word of the quote changed', () => expect(survivors(f => { const words = f.quote.split(' '); words[Math.floor(words.length / 2)] = 'zebra'; return { quote: words.join(' ') } })).toEqual([]))
  it('fails with one number of the quote changed', () => expect(survivors(f => { const quote = comparable(f.quote), wrong = quote.replace(/\d+/, n => String(Number(n) + 1)); return wrong === quote ? null : { quote: wrong } })).toEqual([]))
  it('fails with a number the quote does not have', () => expect(survivors(f => ({ statement: `${f.statement} It takes 987 days.` }))).toEqual([]))
  it('fails with another limit or wait', () => expect(survivors(f => f.quantity && { quantity: { ...f.quantity, max: 987 } })).toEqual([]))
  it('fails against the passage of another fact', () => expect(survivors((_, n) => ({ context: facts[(n + 97) % facts.length].context }))).toEqual([]))
})
