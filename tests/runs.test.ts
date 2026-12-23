import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Job, Result, Tools } from '../lib/pipeline/research.ts'
import type { Run } from '../lib/events.ts'
import { memoryStore } from './make.ts'

const act = vi.hoisted(() => ({ research: null as null | ((job: Job, tools: Tools) => Promise<Result>) }))
vi.mock('../lib/pipeline/research.ts', async real => ({ ...await real<object>(), research: (job: Job, tools: Tools) => act.research!(job, tools) }))
const { earlierGuide, follow, giveSite, startRun, work } = await import('../lib/runs.ts')
const { lookup } = await import('../lib/catalog.ts')

const now = new Date('2026-12-23T03:10:00Z'), ask = (query: string, visitor = 'a') => ({ query, visitor }), env = { LLM_PROVIDER: 'none' }
const guide = (id: string) => ({ kind: 'guide', guide: { id, status: 'rules_only' } }) as unknown as Result
let store = memoryStore()
beforeEach(() => { store = memoryStore(); act.research = async (job, { tell }) => { tell({ type: 'identity', name: job.name, site: 'x.com', how: 'two_hints' }); return guide(job.id) } })
const begin = async (query: string, visitor?: string, over: Record<string, string> = {}) => { const s = await startRun(store, { ...env, ...over }, ask(query, visitor), now); if (!s.ok) throw new Error(s.refusal.reason); return s }

describe('live runs', () => {
  it('has a lasting address before any work is done', async () => {
    const { run } = await begin('Acme Rockets'); expect(run).toMatchObject({ slug: 'acme-rockets', status: 'running', name: 'Acme Rockets' })
    await work(store, env, run.id)
    const seen = await follow(store, env, run.id, 0, now.getTime()); expect(seen).toMatchObject({ run: { status: 'done' }, guide: { id: run.id } }); expect(seen!.events.map(e => [e.seq, e.type])).toEqual([[1, 'identity'], [2, 'done']]); expect(await store.get('latest:acme-rockets')).toBe(run.id)
  })
  it('sends only what is new', async () => { const { run } = await begin('Acme'); await work(store, env, run.id); expect((await follow(store, env, run.id, 1))!.events.map(e => e.seq)).toEqual([2]) })
  it('two people asking for one app share a run, and the second is not counted', async () => {
    const [a, b] = [await begin('Acme', 'a'), await begin('acme', 'b')]; expect(b).toMatchObject({ joined: true, run: { id: a.run.id } })
    await work(store, env, a.run.id); expect((await begin('Acme', 'c')).run.id).not.toBe(a.run.id)
  })
  it('stops at the hourly limit and says when to come back', async () => {
    for (const n of [1, 2]) await begin(`App ${n}`, 'a', { RUNS_PER_IP_PER_HOUR: '2' })
    expect(await startRun(store, { ...env, RUNS_PER_IP_PER_HOUR: '2' }, ask('App 3'), now)).toEqual({ ok: false, refusal: { reason: 'too_many', retryAt: '2026-12-23T04:00:00.000Z' } })
    expect((await begin('App 3', 'someone else')).ok).toBe(true)
  })
  it('can be paused by the owner', async () => expect(await startRun(store, { LIVE_RUNS: 'off' }, ask('Acme'), now)).toEqual({ ok: false, refusal: { reason: 'paused' } }))
  it('refuses nonsense', async () => expect(await startRun(store, env, ask('   '), now)).toEqual({ ok: false, refusal: { reason: 'bad_input' } }))
  it('carries on at the same address once the website is given', async () => {
    act.research = async job => job.site ? guide(job.id) : { kind: 'needs_site', reason: 'ambiguous', options: ['a.com', 'b.com'] }
    const { run } = await begin('Acme'); await work(store, env, run.id); expect((await follow(store, env, run.id, 0))!.run.status).toBe('needs_site')
    expect(await giveSite(store, env, run.id, 'not a site', now)).toMatchObject({ ok: false })
    expect(await giveSite(store, env, run.id, 'b.com', now)).toMatchObject({ ok: true, run: { id: run.id, site: 'b.com', jobs: 2 } }); await work(store, env, run.id)
    const seen = await follow(store, env, run.id, 0); expect(seen!.run.status).toBe('done'); expect(seen!.events.map(e => e.seq)).toEqual([1, 2])
  })
  it('a finished guide keeps its content, whoever has the link', async () => {
    const { run } = await begin('Acme'); await work(store, env, run.id)
    expect(await giveSite(store, env, run.id, 'evil.com', now)).toEqual({ ok: false, refusal: { reason: 'bad_input' } }); expect((await follow(store, env, run.id, 0))!.run).toMatchObject({ status: 'done', jobs: 1 })
  })
  it('one visitor cannot use up everybody\'s day', async () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 23, hour)), limits = { ...env, RUNS_PER_IP_PER_DAY: '2' }
    for (const h of [1, 3]) expect((await startRun(store, limits, ask(`App ${h}`), at(h))).ok).toBe(true)
    expect(await startRun(store, limits, ask('App 5'), at(5))).toEqual({ ok: false, refusal: { reason: 'too_many', retryAt: '2026-12-24T00:00:00.000Z' } }); expect((await startRun(store, limits, ask('App 5', 'b'), at(5))).ok).toBe(true)
  })
  it('a crash is told plainly and frees the app for another try', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {}); act.research = async () => { throw new Error('secret detail') }
    const { run } = await begin('Acme'); await work(store, env, run.id); const seen = (await follow(store, env, run.id, 0))!
    expect(seen.run.status).toBe('failed'); expect(JSON.stringify(seen.events)).not.toContain('secret detail'); expect((await begin('Acme')).joined).toBe(false); log.mockRestore()
  })
  it('a run whose server died is not shown as running for ever', async () => { const { run } = await begin('Acme'); expect((await follow(store, env, run.id, 0, now.getTime() + 100_000))!.run.status).toBe('running'); expect((await follow(store, env, run.id, 0, now.getTime() + 320_000))!.run.status).toBe('failed') })
  it('an unknown address is unknown', async () => expect(await follow(store, env, 'nope', 0)).toBeNull())
})
void ({} as Run)

describe('a guide that an earlier run left behind', () => {
  const left = async (app: object, more: object = {}) => { await store.set('latest:acme', 'acme-1'); await store.set('guide:acme-1', { id: 'acme-1', status: 'live', computed: {}, createdAt: now.toISOString(), app: { site: 'acme.com', identity: 'two_hints', ...app }, ...more }) }
  const offered = async (typed: string, at = now) => (await earlierGuide(store, lookup(typed), at.getTime()))?.id ?? null
  it('is offered to the next person, by name and by website', async () => { await left({}); expect(await offered('Acme')).toBe('acme-1'); expect(await offered('acme.com')).toBe('acme-1'); expect(await offered('Acme Rockets')).toBeNull() })
  it('is not offered under the name when a visitor chose the website, because that could be anybody\'s site', async () => {
    await left({ site: 'acme.evil.com', identity: 'typed_site' }); expect(await offered('Acme')).toBeNull(); expect(await offered('acme.com')).toBeNull()
    await left({ site: 'acme.io', identity: 'typed_site' }); expect(await offered('acme.io')).toBe('acme-1')
  })
  it('is not offered when it is unfinished or old', async () => {
    await left({}, { status: 'partial' }); expect(await offered('Acme')).toBeNull(); await left({}, { status: 'rules_only', computed: null }); expect(await offered('Acme')).toBeNull()
    await left({}); expect(await offered('Acme', new Date('2027-01-30T00:00:00Z'))).toBeNull()
  })
})
