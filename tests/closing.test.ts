import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { closingFacts, closingWords } from '../lib/closing.ts'
import { agentPrompt } from '../lib/handoff.ts'
import { guideMarkdown } from '../lib/markdown.ts'
import { closingWays } from '../lib/pipeline/gap.ts'
import type { Guide } from '../lib/schema.ts'
import { stepsFor, viewOf } from '../lib/view.ts'
import { claim } from './make.ts'

const says = (statement: string, over = {}) => claim('c1', { question: 'eligibility', statement, quote: statement, ...over })
const CLOSED = 'New requests for API access will no longer be accepted, from 31 October 2026.'

describe('news that the way in is closed', () => {
  it.each([CLOSED, 'Acme is no longer accepting new API applications.', 'We are not currently accepting new partners.', 'Applications for production access are currently closed.', 'New app registrations have been paused.', 'New developers cannot be approved until 2027.'])('hears it in: %s', text => expect(closingFacts([says(text)])).toHaveLength(1))
  it.each(['Creating classic apps is no longer possible for new accounts.', 'New apps can no longer select this type.', 'Your app is not reviewed until you submit it.', 'A new app is not available to other users until it is approved.', 'New apps are not approved automatically.', 'If a request is closed only for missing information, you can resubmit it.', 'Registration closes on 30 November.'])('does not hear it in: %s', text => expect(closingFacts([says(text)])).toEqual([]))
  it('takes it only from the provider, and tells the end of all access only beside it', () => {
    expect(closingFacts([says(CLOSED, { speaker: 'user', sourceKind: 'official_forum' }), says(CLOSED, { sourceKind: 'reported' }), says(CLOSED, { check: 'number_not_in_quote' as never })])).toEqual([])
    const end = says('Remaining public API access ends in March 2027.', { id: 'c2', url: 'https://docs.acme.com/changelog' })
    expect(closingFacts([end])).toEqual([]); expect(closingFacts([end, says(CLOSED)]).map(c => c.id)).toEqual(['c1', 'c2'])
  })
  it('says who says it', () => {
    expect(closingWords([says(CLOSED)], 'Acme')).toBe('Acme says it takes no new requests'); expect(closingWords([says(CLOSED, { sourceKind: 'official_forum', speaker: 'staff' })], 'Acme')).toBe('Acme says it takes no new requests')
    expect(closingWords([says(CLOSED, { sourceKind: 'official_forum', speaker: 'unknown' })], 'Acme')).toBe("a post on Acme's forum says Acme takes no new requests"); expect(closingWords([says(CLOSED, { sourceKind: 'official_unconfirmed' })], 'Acme')).toBe('a page on docs.acme.com says Acme takes no new requests')
  })
  it('sends the second look after what replaces it', () => expect(closingWays([says(CLOSED, { sourceKind: 'official_forum', speaker: 'unknown' as never })])).toHaveLength(1))
  it('stands above everything else: on the sign, in Markdown and in the text for an agent', () => {
    const guide = JSON.parse(readFileSync('guides/slack.json', 'utf8')) as Guide, news = { ...guide.claims[0], ...says(CLOSED, { id: 'z1' }) }, view = viewOf({ ...guide, claims: [...guide.claims, news], draft: { ...guide.draft!, routes: { ...guide.draft!.routes, routes: guide.draft!.routes.routes.map(r => ({ ...r, creation: 'unclear' as const })) } } })
    expect(view.closing.map(l => l.text)).toEqual([CLOSED]); expect(view.routes[0]).toMatchObject({ big: 'May be closed' }); expect(view.routes[0].line).toMatch(/^may be closed: Slack says it takes no new requests/)
    for (const who of ['me', 'pilot', 'everyone'] as const) expect(stepsFor(view, who, null)[0]).toMatchObject({ title: 'Ask Slack which way in is still open', owner: 'you' })
    expect(stepsFor(viewOf(guide), 'me', null)[0].key).not.toBe('closing')
    const text = guideMarkdown(view, 'Slack', 'https://runway.example/g/slack', null); expect(text.indexOf(CLOSED)).toBeGreaterThan(0); expect(text.indexOf(CLOSED)).toBeLessThan(text.indexOf('## How long it takes'))
    const prompt = agentPrompt(view, 'Slack', 'me', null, 'https://runway.example/g/slack'); expect(prompt.indexOf(CLOSED)).toBeGreaterThan(0); expect(prompt.indexOf(CLOSED)).toBeLessThan(prompt.indexOf('Steps, in order'))
    // Nothing sends the reader on to a review that may be closed.
    expect(view.shortcuts[0].title).toBe("Launch on Composio's shared app"); expect(view.shortcuts[0].text).toContain('keeps working after the news above'); expect(viewOf(guide).shortcuts[0].title).toContain('submit yours in parallel')
    // A route that the writer found open keeps its answer. The news still stands on top.
    const open = viewOf({ ...guide, claims: [...guide.claims, news] }); expect(open.closing).toHaveLength(1); expect(open.routes.map(r => r.big)).toEqual(viewOf(guide).routes.map(r => r.big))
  })
})
