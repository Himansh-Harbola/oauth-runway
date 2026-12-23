import { beforeEach, describe, expect, it, vi } from 'vitest'
import { story, type Stop } from '../components/live/story.ts'
import type { Run, RunEvent, RunNews } from '../lib/events.ts'
import type { Llm } from '../lib/llm.ts'
import { research, type Tools } from '../lib/pipeline/research.ts'
import { forgetLimits, type SearchReply, type SearchService } from '../lib/search.ts'

/** The page is tested with what the real pipeline tells it: an invented provider and model, no network. */
const filler = 'This page explains the platform in general words that nobody needs to quote. '.repeat(6)
const PAGES: Record<string, string> = {
  'https://quillbox.com/': `<title>Quillbox</title><p>${filler}</p>`,
  'https://quillbox.com/create': `<title>Create an OAuth app | Quillbox Docs</title><p>${filler}</p><p>Register an OAuth app in the console to get a client ID.</p>`,
  'https://quillbox.com/review': `<title>App review</title><p>${filler}</p><p>Until your app is approved, only 25 users can connect to it.</p><p>Every app must pass review before it is offered to all users.</p><p>We review most apps within 6 business days.</p>`,
}
vi.mock('../lib/safe-fetch.ts', async real => ({ ...await real<object>(), safeFetch: async (url: string) => { const body = PAGES[url]; return { status: body ? 200 : 403, url, type: 'text/html', body: body ?? 'No' } } }))

const found: SearchReply = { ok: true, hits: ['create', 'review', 'blocked'].map(p => ({ url: `https://quillbox.com/${p}`, title: `Quillbox app ${p}`, excerpt: 'oauth app review' })) }
const service = (name: string, reply: SearchReply): SearchService => ({ name, copyOrder: 1, copies: async () => [], search: async () => reply })
const fact = (question: string, quote: string, over = {}) => ({ question, audience: 'all', appliesTo: 'apps', product: null, statement: quote, quote, pageId: 'p1', quantity: null, polarity: 'asserts', access: null, pageDate: null, speaker: null, ...over })
const FACTS = [fact('create_app', 'Register an OAuth app in the console to get a client ID.'), fact('review_trigger', 'Every app must pass review before it is offered to all users.'), fact('review_time', 'We review most apps within 6 business days.'), fact('review_time', 'Approval takes 2 days.')]
const model = (over: Partial<Record<string, unknown>> = {}): Llm => ({ name: 'Fake', live: true, json: async ({ stage }) => { const value = ({ extract: { claims: FACTS }, judge: { verdicts: [] }, gap: { queries: [], readIds: [], stillOpen: [] }, ...over } as Partial<Record<string, unknown>>)[stage]; return value ? { ok: true, value, model: 'fake', tokens: { in: 0, out: 0 } } : { ok: false, reason: 'unavailable' } } })
const none: Llm = { name: 'None', live: false, json: async () => ({ ok: false, reason: 'no_key' }) }

const T0 = Date.parse('2026-12-23T10:00:00Z'), iso = (seconds: number) => new Date(T0 + seconds * 1000).toISOString()
/** One second between any two events, so the sums of seconds are easy to check. */
const stamp = (news: RunNews[], from = 0): RunEvent[] => news.map((n, i) => ({ seq: from + i + 1, at: iso(from + i), ...n }))
const run = (over: Partial<Run> = {}): Run => ({ id: 'quillbox-1', slug: 'quillbox', query: 'Quillbox', name: 'Quillbox', site: null, status: 'running', jobs: 1, startedAt: iso(0), ...over })
async function play(tools: Partial<Tools> = {}, name = 'Quillbox'): Promise<RunNews[]> {
  const news: RunNews[] = [], result = await research({ id: 'quillbox-1', name, site: null, app: null, situation: null, twin: null, perCustomer: false, guideUrl: null }, { models: [model()], services: [service('Fake', found)], hardStopSeconds: 20, tell: n => news.push(n), ...tools })
  return [...news, result.kind === 'guide' ? { type: 'done', guideId: 'quillbox-1', status: result.guide.status } : { type: 'needs_site', reason: result.reason, options: result.options }]
}
const states = (stops: Stop[]) => Object.fromEntries(stops.map(s => [s.stage, s.state]))
const stop = (stops: Stop[], stage: string) => stops.find(s => s.stage === stage)!
beforeEach(forgetLimits)

describe('what the live page says, from what the pipeline tells it', () => {
  it('starts with the first stop, before anything has happened', () => {
    const s = story(run(), [], true)
    expect(s).toMatchObject({ phase: 'working', site: null, facts: 0, lastNews: iso(0) }); expect(states(s.stops)).toEqual({ identify: 'now', discover: 'later', read: 'later', extract: 'later', gap: 'later', write: 'later', compute: 'later' }); expect(s.stops[0].since).toBe(iso(0))
  })
  it('at every moment of a run, one stop is being worked on and says what it does', async () => {
    const events = stamp(await play())
    for (let n = 0; n < events.length - 2; n++) {
      const going = story(run(), events.slice(0, n), true).stops.filter(s => s.state === 'now')
      expect(going, `after ${n} events`).toHaveLength(1); if (going[0].stage !== 'compute') expect(going[0].sum, `${going[0].stage} after ${n} events`).toBeTruthy()
    }
  })
  it('counts what was searched, read, kept and thrown out', async () => {
    const s = story(run(), stamp(await play()), true)
    expect(stop(s.stops, 'identify').sum).toBe('quillbox.com, matched in at least two ways.')
    expect(stop(s.stops, 'discover').sum).toBe('10 searches, 30 results.')
    expect(stop(s.stops, 'read')).toMatchObject({ state: 'done', trouble: '1 could not be read.' }); expect(stop(s.stops, 'read').details.find(d => d.bad)).toMatchObject({ where: 'quillbox.com', side: 'not read: answered 403', href: 'https://quillbox.com/blocked' })
    expect(stop(s.stops, 'extract').sum).toBe('3 facts kept, 1 thrown out by the quote check.'); expect(stop(s.stops, 'gap').sum).toMatch(/^Looked again for: who can connect before a review, .* and [a-z ]+\./)
    expect(s.facts).toBe(3); expect(s.groups.map(g => g.question)).toEqual(['create_app', 'review_trigger', 'review_time'])
  })
  it('names a page by its title, and shows both wordings of a search', async () => {
    const { stops } = story(run(), stamp(await play()), true)
    expect(stop(stops, 'read').details.map(d => d.text)).toContain('Create an OAuth app'); expect(stop(stops, 'discover').details.map(d => d.text)).toEqual(expect.arrayContaining(['“Quillbox create OAuth app developer”, “Quillbox OAuth client ID redirect URL”', '“publish OAuth app review requirements”, only on quillbox.com']))
    expect(stop(stops, 'discover').details.map(d => d.seq)).toEqual(stop(stops, 'discover').details.map(d => d.seq).toSorted((a, b) => b - a))
  })
  it('a search that was refused never looks like a search that found nothing', async () => {
    const s = story(run(), stamp(await play({ services: [service('Down', { ok: false, reason: 'unauthorized' }), service('Fake', found)] })), true), { trouble, details, sum } = stop(s.stops, 'discover')
    expect(sum).toBe('10 searches, 30 results.'); expect(trouble).toBe('10 attempts failed.'); expect(details.filter(d => d.bad).map(d => d.side)).toEqual(Array(10).fill('failed: Down refused our key')); expect(details).toHaveLength(20); expect(JSON.stringify(details)).not.toContain('"0 results"')
  })
  it('says that it waits, while it waits for a search service', async () => {
    const events = stamp([{ type: 'stage', stage: 'identify', state: 'start' }, { type: 'pause', seconds: 30 }])
    expect(stop(story(run(), events, true).stops, 'identify').details).toMatchObject([{ text: 'Every search service is over its limit. Asking again after 30 seconds.', bad: true }])
  })
  it('says that a dead search is not a finding', async () => {
    const s = story(run(), stamp(await play({ services: [service('Down', { ok: false, reason: 'error' })] })), true)
    expect(stop(s.stops, 'discover')).toMatchObject({ sum: null, trouble: 'Search did not answer. That is a failed search, not a finding.' }); expect(stop(s.stops, 'identify').sum).toContain('please check that it is the right company')
  })
  it('without a model, says which steps need one', async () => {
    const s = story(run({ status: 'done' }), stamp(await play({ models: [none] })), false)
    expect(s).toMatchObject({ phase: 'ready', result: 'rules_only' }); expect(states(s.stops)).toEqual({ identify: 'done', discover: 'done', read: 'done', extract: 'done', gap: 'skipped', write: 'skipped', compute: 'skipped' })
    expect(stop(s.stops, 'extract').sum).toContain('Fixed rules'); expect(stop(s.stops, 'gap').sum).toMatch(/^Still open: .*\. Needs a model\.$/); expect(stop(s.stops, 'write').sum).toBe('Needs a model.')
    expect(states(story(run(), [], false).stops)).toEqual({ identify: 'now', discover: 'later', read: 'later', extract: 'later', gap: 'skipped', write: 'skipped', compute: 'skipped' })
  })
  it('promises a second challenge only when there is a model to do it', () => {
    const checking = stamp([{ type: 'stage', stage: 'extract', state: 'start' }, { type: 'checked', passed: 4, rejected: 0 }])
    expect(stop(story(run(), checking, true).stops, 'extract').sum).toBe('4 facts kept, none thrown out. The ones that matter most are challenged again before this step ends.')
    expect(stop(story(run(), checking, false).stops, 'extract').sum).toBe('4 facts kept, none thrown out.')
  })
  it('says why there was no second look', () => {
    const until = (page: boolean, after: RunNews[]) => stop(story(run(), stamp([{ type: 'stage', stage: 'identify', state: 'start' }, { type: 'stage', stage: 'identify', state: 'done' }, { type: 'identity', name: 'Q', site: 'q.com', how: 'typed_site' }, { type: 'stage', stage: 'read', state: 'start' }, { type: 'page', url: 'https://q.com/a', title: 'A', ok: page, words: 9, reason: null }, { type: 'stage', stage: 'read', state: 'done' }, ...after]), true).stops, 'gap').sum
    const skipped: RunNews[] = [{ type: 'open', questions: ['cost'] }, { type: 'stage', stage: 'gap', state: 'skipped' }]
    expect(until(true, skipped)).toBe('Still open: what it costs. No time left for a second look.'); expect(until(false, skipped)).toBe('Still open: what it costs. No page could be read, so there is nothing to look at again.')
    expect(until(true, [{ type: 'stage', stage: 'write', state: 'start' }])).toBe('Not needed: every question that decides the answer has a fact.'); expect(until(true, [{ type: 'stage', stage: 'gap', state: 'start' }])).toBe('Reading the pages once more, for what the first pass missed.')
  })
  it('does not call unfinished writing done', async () => { const s = story(run({ status: 'done' }), stamp(await play()), true); expect(s.result).toBe('partial'); expect(stop(s.stops, 'write')).toMatchObject({ state: 'failed', sum: 'Not finished. What was found before is kept.' }) })
  it('tells when the first model stepped aside', async () => {
    const s = story(run(), stamp(await play({ models: [{ name: 'Claude', live: true, json: async () => ({ ok: false, reason: 'no_credit' }) }, model()] })), true)
    expect(stop(s.stops, 'extract').details[0]).toMatchObject({ text: 'Claude is out of credit. Asked Fake instead.', bad: true })
  })
  it('a name nobody uses is an answer, not a guide', async () => {
    const s = story(run({ status: 'done' }), stamp(await play({ services: [service('Fake', { ok: true, hits: [] })] }, 'Zorblax')), true)
    expect(s.result).toBe('not_found'); expect(stop(s.stops, 'discover')).toMatchObject({ state: 'skipped', sum: 'Nothing to look at: no product with this name was found.' }); expect(stop(s.stops, 'read')).toMatchObject({ state: 'skipped', sum: null })
  })
  it('waits for the website, then tells only the second pass', async () => {
    const first = stamp(await play({ services: [service('Down', { ok: false, reason: 'error' })] }, 'Zorblax')), waiting = story(run({ status: 'needs_site' }), first, true)
    expect(waiting).toMatchObject({ phase: 'which_site', asks: { reason: 'search_failed' } }); expect(waiting.stops[0]).toMatchObject({ state: 'now', since: null, sum: 'Waiting for the website.', trouble: null })
    const again = run({ site: 'quillbox.com', jobs: 2, startedAt: iso(500) }), second = [...first, ...stamp([{ type: 'stage', stage: 'identify', state: 'start' }], 501)]
    expect(story(again, second, true)).toMatchObject({ phase: 'working', site: 'quillbox.com', asks: null }); expect(stop(story(again, second, true).stops, 'identify')).toMatchObject({ state: 'now', since: iso(501), details: [] })
  })
  it('tells a crash from a run that went silent', async () => {
    const events = stamp([{ type: 'stage', stage: 'identify', state: 'start' }, { type: 'stage', stage: 'identify', state: 'done' }, { type: 'identity', name: 'Quillbox', site: 'quillbox.com', how: 'typed_site' }, { type: 'stage', stage: 'discover', state: 'start' }])
    const silent = story(run({ status: 'failed' }), events, true); expect(silent.phase).toBe('interrupted'); expect(states(silent.stops)).toMatchObject({ identify: 'done', discover: 'failed', read: 'later' }); expect(silent.stops[0].seconds).toBe(1)
    const crashed = story(run({ status: 'failed' }), [...events, ...stamp([{ type: 'stage', stage: 'discover', state: 'failed' }, { type: 'failed', message: 'Something went wrong.' }], 4)], true)
    expect(crashed).toMatchObject({ phase: 'failed', message: 'Something went wrong.' }); expect(stop(crashed.stops, 'discover').sum).toBe('This step broke off.')
  })
  it('says what the clock cut off', () => {
    const s = story(run({ status: 'done' }), stamp([{ type: 'stage', stage: 'identify', state: 'start' }, { type: 'stage', stage: 'identify', state: 'done' }, { type: 'identity', name: 'Q', site: 'q.com', how: 'typed_site' }, { type: 'stage', stage: 'discover', state: 'start' }, { type: 'stage', stage: 'compute', state: 'done' }, { type: 'done', guideId: 'q', status: 'partial' }]), true)
    expect(stop(s.stops, 'discover')).toMatchObject({ state: 'failed', sum: 'Stopped at the time limit. What was found before is kept.' }); expect(stop(s.stops, 'write')).toMatchObject({ state: 'skipped', sum: 'The run ended before this step.' })
  })
})
