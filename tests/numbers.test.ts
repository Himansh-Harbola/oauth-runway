import { describe, expect, it } from 'vitest'
import { forReaders } from '../lib/guard.ts'
import { readdirSync, readFileSync } from 'node:fs'
import { unsupportedNumbers } from '../lib/numbers.ts'

const cases: [string, string, number[]][] = [
  ['List each one you need.', 'Set them under Configuration.', []],
  ['Works in one workspace.', 'can be installed in many workspaces', [1]],
  ['Works in one workspace.', 'exist on a single workspace', []],
  ['Up to 10 business days.', 'takes up to 10 business days', []],
  ['Up to 12 weeks.', 'up to 10 weeks', [12]],
  ['You need a yearly check every 12 months.', 'must undergo an annual security assessment', []],
  ['At most 250,000 users.', '250k MAUs', []],
  ['Uses OAuth 2.0 with PKCE S256.', 'OAuth is supported', []],
  ['Two apps can be registered.', 'You may register 3 apps', [2]],
  ['Five other users.', 'up to five other Spotify users', []],
  ['The first step takes minutes.', 'approved within minutes', []],
  ['Fifteen messages per request.', 'at most 15 messages per request', []],
  ['Approval in 3 days.', 'approved within a few days', [3]],
  ['One-time setup, then 6 weeks.', '6 weeks', []],
  ['Costs $5,000.', 'costs $500', [5000]],
  ['One Call API usage is charged.', 'You will only be charged for API calls', []],
  ['In one case Figma asked for a recording.', 'please provide a screen recording', []],
  ['Ends February 16, 2027.', 'ends on February 16th, 2027', []],
  ['Up to 48 hours.', 'within 48hours', []],
  ['Up to 15 minutes.', 'about 15min', []],
  ['Upload an MP4 file.', 'a video file', []],
  ['Costs 1,500 dollars.', 'costs $1500 a year', []],
  ['Only one call per minute.', 'limited to 5 requests per minute', [1]],
]
describe('numbers a sentence claims must be in its quotes', () => {
  it.each(cases)('%s / %s', (sentence, quote, missing) => expect(unsupportedNumbers(sentence, [quote])).toEqual(missing))
})

describe('real facts', () => {
  it('flags none of the library statements', () => {
    const flagged: string[] = []; let n = 0
    for (const file of readdirSync('library')) for (const claim of (JSON.parse(readFileSync(`library/${file}`, 'utf8')) as { claims: { id: string; statement: string; quote: string }[] }).claims) {
      n++; const missing = unsupportedNumbers(claim.statement, [claim.quote]); if (missing.length) flagged.push(`${claim.id} ${missing} | ${claim.statement} | ${claim.quote}`)
    }
    expect(n).toBeGreaterThan(300); expect(flagged).toEqual([])
  })
  it.each([['Read one product or order.', []], ['Have one customer install the app, then try 2 accounts.', [2]], ['Wait one week.', [1]], ['Only one user can connect.', [1]]])('as an instruction: %s', (sentence, missing) => expect(unsupportedNumbers(sentence, ['nothing countable'], true)).toEqual(missing))
})

describe('words a reader knows', () => {
  it.each([
    ['No claim says whether a few customers can connect.', 'We found no page that says whether a few customers can connect.'],
    ['This rule is new. The claims show no way around it, and the claim does not name the controls.', 'This rule is new. The pages we read show no way around it, and what we found does not name the controls.'],
    ['The claims do not say how long it takes.', 'What we found does not say how long it takes.'],
    ['Read the claims in the ID token before you trust it.', 'Read the claims in the ID token before you trust it.'],
    ['Do not claim that Google endorses you.', 'Do not claim that Google endorses you.'],
  ])('%s', (written, read) => expect(forReaders(written)).toBe(read))
})
