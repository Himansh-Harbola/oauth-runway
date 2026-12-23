import { describe, expect, it } from 'vitest'
import { consoleOf } from '../lib/console.ts'
import { waitOf } from '../lib/levels.ts'
import { library } from '../lib/library.ts'
import { authorizeUrlIn } from '../lib/pipeline/read.ts'
import { waitAfterSubmit } from '../lib/pipeline/write.ts'
import type { DraftSteps, Guide } from '../lib/schema.ts'
import { trimToRelevant } from '../lib/text.ts'
import { viewOf } from '../lib/view.ts'
import { conditions, promise } from '../lib/words.ts'
import { claim, facts, route } from './make.ts'

/**
 * What the tenth real run showed. Intercom tells of one review on two pages, "up to 7 business days" and "typically 7 to 14 days",
 * and the guide added them up to three weeks. Each test is one of the general rules that came of it.
 */
describe('one review that two pages tell of', () => {
  const needed = claim('needed', { question: 'review_trigger' }), banner = claim('banner', { question: 'review_time', quote: 'It can take up to seven business days for review.', quantity: { min: null, max: 7, unit: 'business_day', per: null }, finalUrl: 'https://quillbox.com/submit' })
  const usual = claim('usual', { question: 'review_time', quote: 'Reviews typically take 7-14 days.', quantity: { min: 7, max: 14, unit: 'day', per: null }, finalUrl: 'https://quillbox.com/review' })
  const wait = (decisions: number, ...claims: ReturnType<typeof claim>[]) => waitOf(route({ review: 'needed_before_outside_users', reviewClaimIds: ['needed'], waitStageClaimIds: claims.map(c => c.id) }), 'review_first', facts([needed, ...claims]), decisions)
  it('is one wait, and the longer figure counts', () => {
    expect(wait(1, banner, usual).stages.map(s => s.claimId)).toEqual(['usual']); expect(wait(1, banner, usual).totalMaxDays).toBe(14)
  })
  it('stays two waits where the steps wait for two decisions, or one page gives both stages', () => {
    expect(wait(2, banner, usual).stages).toHaveLength(2)
    expect(wait(1, banner, { ...usual, finalUrl: banner.finalUrl }).stages).toHaveLength(2)
  })
})

describe('the wait that comes after handing in', () => {
  type Step = DraftSteps['steps'][number]
  const step = (audience: Step['audience'], kind: Step['kind'], over: Partial<Step> = {}): Step => ({ audience, variant: null, carriesOver: false, kind, title: `${audience} ${kind}`, detail: '', doneWhen: '', claimIds: [], ...over }) as Step
  const names = (steps: Step[]) => waitAfterSubmit(steps).map(s => `${s.audience} ${s.kind}${s.carriesOver ? ' (carries over)' : ''}`)
  it('stands behind each hand-in, not in front of the second one', () => {
    expect(names([step('pilot', 'submit_review'), step('pilot', 'provider_review', { carriesOver: true }), step('everyone', 'submit_review')]))
      .toEqual(['pilot submit_review', 'pilot provider_review', 'everyone submit_review', 'everyone provider_review'])
  })
  it('is left alone when the hand-in itself counts for both, or when the wait is there already', () => {
    const once = [step('pilot', 'submit_review', { carriesOver: true }), step('pilot', 'provider_review', { carriesOver: true })]
    expect(waitAfterSubmit(once)).toEqual(once)
    expect(names([step('pilot', 'submit_review'), step('pilot', 'provider_review', { carriesOver: true }), step('everyone', 'submit_review'), step('everyone', 'provider_review')]).filter(n => n.startsWith('everyone'))).toEqual(['everyone submit_review', 'everyone provider_review'])
  })
})

describe('what a small model gets to read', () => {
  it('keeps the line that turns a list into a ban', () => {
    const list = ['You agree not to:', ...Array.from({ length: 9 }, (_, i) => `(${i}) do something that nobody asked about`), '(x) train AI models with the data'], page = [...Array.from({ length: 400 }, (_, i) => `Filler ${i} ${'x'.repeat(120)}`), ...list, ...Array.from({ length: 400 }, (_, i) => `Filler ${i} ${'y'.repeat(120)}`)].join('\n')
    const cut = trimToRelevant(page, 20_000)
    expect(cut).toContain('You agree not to:'); expect(cut).toContain('train AI models'); expect(cut.length).toBeLessThanOrEqual(20_000)
  })
  it('sees that anyone can install an app which no store lists', () => {
    const way = 'An unlisted app is available for anyone to install with its link, but does not appear in the store.'
    expect(conditions(`Some text about the weather in the office today. ${way}`)).toEqual([way])
  })
  it('does not take a table of contents for rules', () => {
    expect(conditions('- How to submit your app for review\n- What you need before you publish your app')).toEqual([])
  })
  it('does not take a preview for a review', () => {
    expect(promise({ url: 'https://quillbox.com/docs/preview', title: 'Preview your app', excerpt: '' }).topics).toEqual(promise({ url: 'https://quillbox.com/docs/look', title: 'Look at your app', excerpt: '' }).topics)
  })
})

describe('small things that were missing', () => {
  it('an address with a client ID in it is where a user says yes, unless a better one is printed', () => {
    const run = { subject: { sites: { standing: () => 'official' } } } as unknown as Parameters<typeof authorizeUrlIn>[1], read = (text: string) => authorizeUrlIn([{ text }] as unknown as Parameters<typeof authorizeUrlIn>[0], run)
    expect(read('Send people to https://app.quillbox.com/oauth?client_id=example-id&state=example-state')).toBe('https://app.quillbox.com/oauth')
    expect(read('https://app.quillbox.com/oauth?client_id=x and https://app.quillbox.com/oauth/authorize?client_id=x')).toBe('https://app.quillbox.com/oauth/authorize')
    expect(read('https://api.quillbox.com/auth/token?client_id=x')).toBeNull()
  })
  it('a developer hub is a place where an app is made', () => {
    const own = (u: string) => /^https:\/\/(?:[\w-]+\.)*quillbox\.com/.test(u)
    expect(consoleOf([{ finalUrl: 'https://quillbox.com/docs', links: [{ href: 'https://app.quillbox.com/a/developer-hub', text: 'Developer Hub' }] }], own)?.url).toBe('https://app.quillbox.com/a/developer-hub')
  })
  it('an own app that needs no OAuth asks for no client ID', () => {
    const slack = library().get('slack')!, own = (detail: string) => ({ ...slack, draft: { ...slack.draft!, steps: { ...slack.draft!.steps!, steps: slack.draft!.steps!.steps.map((s, i) => i ? s : { ...s, audience: 'me', variant: null, detail }) } } }) as Guide
    const mine = (guide: Guide) => viewOf(guide).routes.filter(r => r.who === 'me').map(r => r.usesRedirect), others = (guide: Guide) => viewOf(guide).routes.filter(r => r.who !== 'me').map(r => r.usesRedirect)
    const without = own('A private app gets an access token at once. You do not need to set up OAuth for it.'), withIt = own('Copy the client ID.')
    expect(mine(without).some(Boolean)).toBe(false); expect(mine(withIt).some(Boolean)).toBe(true); expect(others(without)).toEqual(others(withIt))
  })
})
