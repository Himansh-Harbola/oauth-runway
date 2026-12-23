import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exa, forgetLimits, parseExa, readRpc, restLeft, searchWith, servicesFrom, type SearchReply, type SearchService } from '../lib/search.ts'

const request = { objective: 'o', queries: ['q'], max: 5 }, context = { sessionId: 's' }
const fake = (name: string, ...replies: SearchReply[]): SearchService & { calls: number } => ({ name, calls: 0, copyOrder: 1, copies: async () => [], async search() { return replies[Math.min(this.calls++, replies.length - 1)] } })
const hit = { url: 'https://a.dev/', title: 'A', excerpt: 'x' }
beforeEach(() => { forgetLimits(); vi.useRealTimers() })

describe('search chain', () => {
  it('moves on when a service refuses for an hour, and says so', async () => {
    const first = fake('One', { ok: false, reason: 'rate_limited', retryAfterSec: 3600 }), second = fake('Two', { ok: true, hits: [hit] })
    const found = await searchWith([first, second], request, context)
    expect(found.ok).toBe(true); expect(found.attempts.map(a => [a.provider, a.ok, a.reason])).toEqual([['One', false, 'rate_limited'], ['Two', true, null]])
    await searchWith([first, second], request, context); expect(first.calls).toBe(1)
  })
  it('retries a short refusal', async () => {
    vi.useFakeTimers(); const one = fake('One', { ok: false, reason: 'rate_limited' }, { ok: true, hits: [hit] })
    const run = searchWith([one], request, context); await vi.advanceTimersByTimeAsync(3000); expect((await run).ok).toBe(true); expect(one.calls).toBe(2)
  })
  it('knows how long all of them still rest', async () => {
    vi.useFakeTimers(); const one = fake('One', { ok: false, reason: 'rate_limited', retryAfterSec: 20 })
    await searchWith([one], request, context); expect([restLeft([one]), restLeft([one, fake('Two')]), restLeft([])]).toEqual([20_000, 0, 0])
    vi.advanceTimersByTime(20_000); expect(restLeft([one])).toBe(0)
  })
  it('keeps "failed" and "found nothing" apart', async () => {
    const empty = await searchWith([fake('One', { ok: true, hits: [] })], request, context), failed = await searchWith([fake('Two', { ok: false, reason: 'error' })], request, context)
    expect([empty.ok, empty.hits.length, failed.ok, failed.hits.length]).toEqual([true, 0, false, 0])
  })
  it('puts services with a key first and can switch the free ones off', () => {
    expect(servicesFrom({}).map(s => s.name)).toEqual(['Parallel (free)', 'Exa (free)'])
    expect(servicesFrom({ TAVILY_API_KEY: 'k', SEARCH_KEYLESS: 'off' }).map(s => s.name)).toEqual(['Tavily'])
  })
  it('reads both answer formats', () => { expect(readRpc('event: message\ndata: {"result":{"content":[]}}\n')).toEqual({ content: [] }); expect(readRpc('{"result":{"content":[]}}')).toEqual({ content: [] }); expect(readRpc('<html>')).toBeNull() })
  it('splits an Exa answer into hits', () => expect(parseExa('Title: One\nURL: https://one.dev/a\nPublished: 2026\nText one\n\nTitle: Two\nURL: https://two.dev/\nText two')).toEqual([{ url: 'https://one.dev/a', title: 'One', excerpt: 'Text one' }, { url: 'https://two.dev/', title: 'Two', excerpt: 'Text two' }]))
})
describe.skipIf(!process.env.LIVE)('for real', () => {
  it('answers four searches started at the same moment', async () => {
    const services = [exa()]; const all = await Promise.all(['Strava API app review', 'Etsy API commercial access', 'Dropbox production status', 'Zoom marketplace review'].map(q => searchWith(services, { ...request, queries: [q] }, context)))
    expect(all.map(r => r.ok && r.hits.length > 0)).toEqual([true, true, true, true])
  }, 40_000)
})
