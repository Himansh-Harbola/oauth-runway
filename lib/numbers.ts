import { plain } from './normalize.ts'

/**
 * Which numbers a sentence claims, and which numbers a quote supports.
 * The two sides differ on purpose: "each one you need" does not claim the number 1,
 * but a quote saying "a single workspace" does support "one workspace".
 */

const WORDS = new Map('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((word, value) => [word, value] as const))
for (const [word, value] of [['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['ninety', 90], ['hundred', 100], ['thousand', 1000], ['million', 1_000_000]] as const) WORDS.set(word, value)

/** Digits that are part of a name, not a fact. */
const NAMES = /oauth ?\d(\.\d)?|(microsoft|office|dynamics) 365|\bv\d+(\.\d+)*\b|\be?s256\b|\brfc ?\d+|\bsha-?\d+|https?:\/\/\S+/g
const COUNTED = '(?:business |working |calendar )?(?:minute|hour|day|week|month|year|user|person|people|customer|workspace|install|connection|request|app|time|account|store|site|server|call|message|review)s?'
const SCALE: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }

function digits(text: string): number[] {
  // Digits glued to a letter before them ("mp4", "web3") are names. Letters after them ("48hours", "16th") are not part of the number.
  return [...text.matchAll(/(?<![a-z\d.,])(\d[\d,]*(?:\.\d+)?)(?:\s?(k|m|million|thousand)\b)?/g)].map(m => Number(m[1].replace(/,/g, '')) * (SCALE[m[2]] ?? 1))
}

export function supportedNumbers(quote: string): Set<number> {
  const text = plain(quote).replace(NAMES, ' '), out = new Set(digits(text))
  for (const m of text.matchAll(/(?<![a-z\d.,])(\d[\d,]*)\s?(k|m)\b/g)) out.add(Number(m[1].replace(/,/g, '')))
  for (const word of text.match(/[a-z]+/g) ?? []) { const value = WORDS.get(word); if (value !== undefined) out.add(value) }
  if (/\bannual|\byearly|\bevery year/.test(text)) { out.add(1); out.add(12) }
  if (/\bonce\b|\bsingle\b|\ban? (?:business )?(day|week|month|year|hour)\b/.test(text)) out.add(1)
  return out
}

/** In an instruction, "connect one customer" is a suggestion. "Wait one week" and "only one user" still state a fact. */
const FACTUAL_ONE = /\bone[ -](?:business |working |calendar )?(?:minute|hour|day|week|month|year)\b|\b(?:only|just|at most|up to|maximum(?: of)?|more than|limited to|exactly) one\b/

export function claimedNumbers(sentence: string, instruction = false): Set<number> {
  // "One Call API" is a product name: a number word before a capitalised noun is not a count.
  const named = sentence.replace(/\b([A-Z][a-z]+)[ -](?=[A-Z][a-z]+)/g, (match, word: string) => WORDS.has(word.toLowerCase()) ? '' : match)
  const text = plain(named).replace(NAMES, ' ').replace(/\bone-(time|off|click)\b/g, ' '), out = new Set(digits(text))
  const said = instruction && !FACTUAL_ONE.test(text) ? text.replace(/\bone\b/g, ' ') : text
  for (const m of said.matchAll(new RegExp(`\\b([a-z]+)[ -]${COUNTED}\\b`, 'g'))) { const value = WORDS.get(m[1]); if (value !== undefined) out.add(value) }
  return out
}

/** Numbers in the sentence that none of the quotes contain. Empty means every number is backed. */
export function unsupportedNumbers(sentence: string, quotes: string[], instruction = false): number[] {
  const have = new Set(quotes.flatMap(quote => [...supportedNumbers(quote)]))
  return [...claimedNumbers(sentence, instruction)].filter(n => !have.has(n))
}
