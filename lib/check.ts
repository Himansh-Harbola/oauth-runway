import { comparable, skeleton } from './normalize.ts'
import { claimedNumbers, supportedNumbers } from './numbers.ts'
import type { RawClaim } from './schema.ts'

/** Units as they appear in text. A quantity whose unit word is not in the quote is not proven. */
const word = (forms: string) => new RegExp(`(?<![a-z])(?:${forms})\\b`)
const UNIT_WORDS: Partial<Record<string, RegExp>> = {
  minute: word('min(?:ute)?s?'), hour: word('hours?|hrs?'), day: word('days?'), business_day: word('(?:business|working) days?|weekdays'), week: word('weeks?'),
  month: word('months?'), year: word('years?|annual(?:ly)?|yearly'),
}
const REVIEW_WORDS = /review|approv|verif|assess|certif|respond|response|process/
const NEGATIVE = /\b(no|not|never|without|cannot|free|nor|none|neither|instead of|\w+n't)\b/

export type CheckInput = Pick<RawClaim, 'question' | 'statement' | 'quote' | 'quantity' | 'polarity'> & { pageDate?: string | null }

/** Where the quote sits on the page: exact after normalising, then ignoring spacing and punctuation. */
export function findQuote(quote: string, pageText: string): { near: string } | null {
  const text = comparable(pageText), wanted = comparable(quote)
  if (wanted.length < 8) return null
  const at = text.indexOf(wanted)
  if (at >= 0) return { near: text.slice(Math.max(0, at - 200), at + wanted.length + 200) }
  const bare = skeleton(quote)
  if (bare.length < 24 || !skeleton(pageText).includes(bare)) return null
  const anchor = text.indexOf(wanted.slice(0, 24))
  return { near: anchor >= 0 ? text.slice(Math.max(0, anchor - 200), anchor + wanted.length + 260) : wanted }
}

/**
 * null when the page really says it, otherwise the reason it was thrown out.
 * Nothing a model writes about a provider is shown unless it gets through here.
 */
export function checkClaim(claim: CheckInput, pageText: string): string | null {
  if (claim.quote.length > 400) return 'quote_too_long'
  const found = findQuote(claim.quote, pageText)
  if (!found) return 'quote_not_on_page'
  const quote = comparable(claim.quote), have = supportedNumbers(claim.quote)
  for (const n of claimedNumbers(claim.statement)) {
    if (have.has(n)) continue
    // An HTTP status or a year is often in the heading right beside the quote.
    const nearby = (n >= 400 && n < 600) || (n >= 2000 && n < 2100)
    if (nearby && (supportedNumbers(found.near).has(n) || claim.pageDate?.includes(String(n)))) continue
    return `statement_adds_number_${n}`
  }
  if (claim.quantity) {
    for (const value of [claim.quantity.min, claim.quantity.max]) if (value !== null && !have.has(value)) return `number_${value}_not_in_quote`
    const unit = UNIT_WORDS[claim.quantity.unit]
    if (unit && !unit.test(quote)) return 'unit_not_in_quote'
  }
  if (claim.question === 'review_time' && (!REVIEW_WORDS.test(found.near) || /\b(tokens?|sessions?)\b/.test(quote))) return 'not_a_review_time'
  if (claim.polarity === 'denies' && !NEGATIVE.test(quote)) return 'denial_without_sentence'
  return null
}
