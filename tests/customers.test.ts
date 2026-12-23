import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { takesOauth } from '../lib/composio.ts'
import { consoleOf } from '../lib/console.ts'
import { library, titleOf } from '../lib/library.ts'
import { guideMarkdown } from '../lib/markdown.ts'
import { leftAloneSince } from '../lib/pages.ts'
import { figured, outside } from '../lib/pipeline/facts.ts'
import { whatIsLeft, worthAsking } from '../lib/pipeline/gap.ts'
import { stepsPrompt } from '../lib/prompts.ts'
import type { Claim, Guide, RawClaim } from '../lib/schema.ts'
import { viewOf } from '../lib/view.ts'
import { sentencesFor } from '../lib/words.ts'

/**
 * What the ninth real run showed. Twilio lets customers in through "Twilio Connect" or a key of their own. No search asked for that,
 * so the guide led them through an app that works only in the account that made it. Each test is one of the general rules that came of it.
 */
const ONLY_HOME = 'Account-level OAuth apps only work for the account they were created in.'
const slack = library().get('slack')!, some = slack.claims[0]
const access = (over: object) => ({ ...some, question: 'pre_review_access', quantity: null, polarity: 'asserts', sourceKind: 'official', support: 'yes', ...over }) as unknown as Claim

describe('an app that serves only its own account', () => {
  it('is pointed out to a small model, also in other words', () => {
    expect(sentencesFor('pre_review_access', `OAuth apps are free. ${ONLY_HOME} You can make 25 of them.`)).toContain(ONLY_HOME)
    for (const s of ['The token can only be used in the workspace that created it.', 'Private apps are only available to your organization.']) expect(sentencesFor('pre_review_access', s)).toHaveLength(1)
  })
  it('shuts out customers, and not the developer', () => {
    const read = (over: object) => outside({ question: 'pre_review_access', access: 'closed', audience: 'all', quote: ONLY_HOME, ...over } as unknown as RawClaim).audience
    expect(read({})).toBe('pilot'); expect(read({ audience: 'me' })).toBe('pilot')
    expect(read({ audience: 'everyone' })).toBe('everyone'); expect(read({ access: 'before_review' })).toBe('all'); expect(read({ quote: 'New apps are closed to outside users.' })).toBe('all')
  })
  it('leaves the question open which way in customers do have', () => {
    const shut = access({ id: 'a', audience: 'pilot', access: 'closed', quote: ONLY_HOME })
    expect(worthAsking([shut])).toContain('pre_review_access')
    expect(worthAsking([shut, access({ id: 'b', audience: 'pilot', access: 'before_review' }), access({ id: 'c', question: 'limits_before_review', audience: 'pilot', access: null })])).not.toContain('pre_review_access')
  })
  it('stands under an open question, and a sentence about something else does not', () => {
    const page = { finalUrl: 'https://quillbox.com/faq', url: 'https://quillbox.com/faq', title: 'FAQ', text: `Until review, unverified information about a phone number limits its users to one. ${ONLY_HOME}`, sourceKind: 'official', via: 'direct' }
    const seen = whatIsLeft([access({ id: 'made', question: 'create_app', access: null, finalUrl: page.finalUrl, quote: 'Make the app in the console.' })], [page] as never).find(q => q.question === 'pre_review_access')!.seenOn.map(s => s.sentence)
    expect(seen).toEqual([ONLY_HOME])
  })
})

describe('an app that Composio connects with keys only', () => {
  const auth = (...kinds: string[]) => ({ ...slack.app.composio!, auth: kinds, managed: false, mcpTwin: null }), keyed = auth('API_KEY', 'BASIC', 'S2S_OAUTH2')
  const guide = { ...slack, app: { ...slack.app, composio: keyed }, computed: { ...slack.computed!, routes: slack.computed!.routes.map(r => ({ ...r, level: 'unclear', signLine: 'not enough evidence to say' })) },
    draft: { ...slack.draft!, routes: { ...slack.draft!.routes, routes: slack.draft!.routes.routes.map(r => ({ ...r, exists: 'yes', accessClaimIds: [], summary: 'Outside customers can connect with your app.' })) } } } as unknown as Guide
  it('gets no script for an OAuth app', () => {
    expect([takesOauth(keyed as never), takesOauth(auth('OAUTH2', 'API_KEY') as never), takesOauth(null as never)]).toEqual([false, true, true])
    expect(viewOf(guide).composio).toBeNull(); expect(viewOf(slack).composio).not.toBeNull()
    expect(viewOf(guide).shortcuts.map(s => s.title)).toContain('Composio takes no OAuth app for Slack')
  })
  it('says "Not known" about the OAuth app, and that a customer can connect with a key', () => {
    const [me, pilot] = viewOf(guide).routes, words = 'for an OAuth app; on Composio each customer can connect with a key of their own'
    expect([me.big, me.small]).toEqual(['Not known', 'not enough evidence to say']); expect(pilot.big).toBe('Not known'); expect(pilot.small).toContain(words); expect(pilot.line).toContain(words)
    expect(guideMarkdown(viewOf(guide), titleOf(guide), 'https://example.test')).toContain(words)
  })
  it('does not promise under "Not known" that customers can connect', () => {
    const [me, pilot] = viewOf(guide).routes
    expect(pilot.summary.text).toBe("We found no page that says how an outside customer's Slack account connects."); expect(me.summary.text).toBe('Outside customers can connect with your app.')
  })
})

describe('small things that misled', () => {
  it('a footer link to a page about integrations is not the place where an app is made', () => {
    const own = (u: string) => /^https:\/\/(?:[\w-]+\.)*quillbox\.com/.test(u), page = (...links: [string, string][]) => ({ finalUrl: 'https://quillbox.com/terms', links: links.map(([href, text]) => ({ href, text })) })
    expect(consoleOf([page(['https://www.quillbox.com/en-us/integrations', 'integrations'])], own)).toBeNull()
    expect(consoleOf([page(['https://quillbox.com/create/oauth', 'quillbox.com/create/oauth'])], own)?.url).toBe('https://quillbox.com/create/oauth')
  })
  it('32 characters are not 32 users', () => {
    const read = (quote: string, max: number, unit = 'user') => figured({ question: 'create_app', quote, quantity: { min: null, max, unit, per: null } } as unknown as RawClaim).quantity
    expect(read('The name can have at most 32 characters.', 32)).toBeNull(); expect(read('You can add up to 100 scopes.', 100, 'connection')).toBeNull()
    expect(read('An app is limited to 100 users and 32 characters.', 100)).toMatchObject({ max: 100, unit: 'user' })
  })
  it('the old year under every article of a help centre does not make a new article old', () => {
    expect(leftAloneSince('How to make an app. © Quillbox 2021. Powered by Zendesk', 2026)).toBeNull(); expect(leftAloneSince('How to make an app. © 2021 Quillbox', 2026)).toBe('2021-12-31')
  })
  it('"at no additional cost" is a price', () => {
    const claim = { ...some, id: 'price', question: 'cost', statement: 'OAuth apps come at no additional cost.', polarity: 'asserts', sourceKind: 'official', support: 'yes', sourceDate: null, quantity: null } as Claim
    expect(JSON.stringify(viewOf({ ...slack, claims: [...slack.claims, claim] }))).toContain('OAuth apps come at no additional cost.')
  })
  it('one search asks how a customer lets another product in, and a small model hears that a private app is no way in', () => {
    expect(readFileSync('lib/pipeline/discover.ts', 'utf8')).toMatch(/How a customer of \$\{name\} lets another company's product into its own \$\{name\} account/)
    expect(readFileSync('lib/prompts.ts', 'utf8')).toMatch(/works only in the account that made it, or signs in as\s+itself/)
    expect(typeof stepsPrompt).toBe('function')
  })
})
