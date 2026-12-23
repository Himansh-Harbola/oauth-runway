import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Answer } from '../lib/answer.ts'
import type { Run, RunEvent } from '../lib/events.ts'

// Nothing here may reach the network: work that would start after the reply is only collected, and page requests are answered here.
const web = vi.hoisted(() => ({ later: [] as (() => unknown)[], asked: [] as string[], page: null as null | { status: number; body: string } }))
vi.mock('next/server', () => ({ after: (job: () => unknown) => { web.later.push(job) } }))
vi.mock('../lib/safe-fetch.ts', async real => ({ ...await real<object>(), safeFetch: async (url: string) => {
  web.asked.push(url)
  if (!web.page) throw new Error('no answer')
  return { ...web.page, url, type: 'text/html' }
} }))

const { store } = await import('../lib/store.ts')
const { library } = await import('../lib/library.ts')
const api = { lookup: await import('../app/api/lookup/route.ts'), runs: await import('../app/api/runs/route.ts'), run: await import('../app/api/runs/[id]/route.ts'), site: await import('../app/api/runs/[id]/site/route.ts'), check: await import('../app/api/check-setup/route.ts'), health: await import('../app/api/health/route.ts') }

const HERE = 'https://runway.example', at = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (body: unknown, headers: Record<string, string> = {}) => new Request(`${HERE}/api`, { method: 'POST', headers: { host: 'runway.example', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
const get = (path: string) => new Request(HERE + path)
const read = async <T = Record<string, unknown>>(response: Promise<Response> | Response) => { const r = await response; expect(r.headers.get('cache-control')).toBe('no-store'); return { status: r.status, body: await r.json() as T } }

beforeEach(() => {
  // The app keeps one store for its whole life, so each test drops it and starts in an empty folder.
  delete (globalThis as { __runwayStore?: unknown }).__runwayStore
  vi.stubEnv('DATA_DIR', mkdtempSync(join(tmpdir(), 'api-')))
  web.later = []; web.asked = []; web.page = null
})
afterEach(() => vi.unstubAllEnvs())

const saved = async (over: Partial<Run> = {}, events: RunEvent[] = []) => {
  const run: Run = { id: 'acme-12345678', slug: 'acme', query: 'Acme', name: 'Acme', site: null, status: 'running', jobs: 1, startedAt: new Date().toISOString(), ...over }
  await store().set(`run:${run.id}`, run); await store().append(`events:${run.id}`, events)
  return run
}

describe('GET /api/lookup', () => {
  it('answers from the catalog without going online', async () => {
    const { status, body } = await read<Answer>(api.lookup.GET(get('/api/lookup?q=hubspot')))
    expect(status).toBe(200); expect(body).toMatchObject({ kind: 'guide', app: 'HubSpot', guide: { href: '/g/hubspot' } }); expect(web.asked).toEqual([])
  })
  it.each([['', 'Type an app name'], ['a'.repeat(200), 'too long'], ['http://192.168.0.1/admin', 'not a public web address'], ['localhost:3000', 'not a public web address']])('says what is wrong with "%s"', async (q, words) => {
    expect((await read<Answer>(api.lookup.GET(get(`/api/lookup?q=${encodeURIComponent(q)}`)))).body).toMatchObject({ kind: 'message', title: expect.stringContaining(words), run: null })
  })
  it('offers the guide of an earlier run, and still answers when the store is down', async () => {
    const guide = library().get('hubspot')!, made = { ...guide, id: 'acme-12345678', status: 'live', createdAt: new Date().toISOString(), app: { ...guide.app, name: 'Acme', site: 'acme.com', identity: 'two_hints' } }
    await store().set(`guide:${made.id}`, made); await store().set('latest:acme', made.id)
    expect((await read<Answer>(api.lookup.GET(get('/api/lookup?q=acme')))).body).toMatchObject({ kind: 'guide', app: 'Acme', guide: { href: '/g/acme-12345678' }, run: { query: 'acme' } })
    vi.spyOn(store(), 'get').mockRejectedValue(new Error('down')); expect(await read<Answer>(api.lookup.GET(get('/api/lookup?q=acme')))).toMatchObject({ status: 200, body: { kind: 'unknown', app: 'Acme' } })
  })
})

describe('POST /api/runs', () => {
  it('starts one run, and a second person joins it', async () => {
    const first = await read<{ id: string }>(api.runs.POST(post({ query: 'Acme Rockets' })))
    expect(first).toMatchObject({ status: 200, body: { id: expect.stringMatching(/^acme-rockets-[0-9a-f]{8}$/), url: `/g/${first.body.id}`, joined: false } }); expect(web.later).toHaveLength(1)
    expect((await read(api.runs.POST(post({ query: 'acme rockets' }, { 'x-forwarded-for': '9.9.9.9' })))).body).toEqual({ id: first.body.id, url: `/g/${first.body.id}`, joined: true }); expect(web.later).toHaveLength(1)
  })
  it.each([[{ query: '  ' }, 'Type an app name'], [{ query: 7 }, 'Type an app name'], ['{"query":', 'Type an app name'], ['["acme"]', 'Type an app name'], [{ query: 'a'.repeat(200) }, 'too long'], [{ query: 'x'.repeat(9000) }, 'Type an app name'], [{ query: 'https://10.0.0.8/' }, 'not a public web address']])('refuses %j and says why', async (body, words) => {
    expect(await read(api.runs.POST(post(body)))).toMatchObject({ status: 400, body: { kind: 'message', title: expect.stringContaining(words) } }); expect(web.later).toEqual([])
  })
  it('asks which product when the name is a whole family', async () => expect(await read(api.runs.POST(post({ query: 'Zoho Corp' })))).toMatchObject({ status: 400, body: { kind: 'choose', options: expect.arrayContaining(['Zoho Books']) } }))
  it('only takes requests from its own pages', async () => {
    for (const origin of ['https://evil.example', 'https://runway.example.evil.example', 'null']) expect((await read(api.runs.POST(post({ query: 'Acme' }, { origin })))).status).toBe(403)
    expect(web.later).toEqual([]); expect((await read(api.runs.POST(post({ query: 'Acme' }, { origin: HERE })))).status).toBe(200)
    expect((await read(api.runs.POST(post({ query: 'Other' }, { host: '10.1.1.1:3000', 'x-forwarded-host': 'runway.example', origin: HERE })))).status).toBe(200)
  })
  it('says when the limit ends, and when runs are paused', async () => {
    vi.stubEnv('RUNS_PER_IP_PER_HOUR', '1'); await api.runs.POST(post({ query: 'One' }))
    expect(await read(api.runs.POST(post({ query: 'Two' })))).toEqual({ status: 429, body: { reason: 'too_many', retryAt: expect.stringMatching(/:00:00\.000Z$/) } })
    vi.stubEnv('LIVE_RUNS', 'off'); expect(await read(api.runs.POST(post({ query: 'Three' })))).toEqual({ status: 503, body: { reason: 'paused' } })
  })
  it('replaces a run that died instead of joining it', async () => {
    const dead = await saved({ startedAt: new Date(Date.now() - 320_000).toISOString() }); await store().claim('active:acme', dead.id, 300)
    const next = await read<{ id: string }>(api.runs.POST(post({ query: 'Acme' }))); expect(next.body).toMatchObject({ joined: false }); expect(next.body.id).not.toBe(dead.id)
  })
})

describe('GET /api/runs/{id}', () => {
  const events: RunEvent[] = [{ seq: 1, at: '2026-12-23T10:00:00Z', type: 'stage', stage: 'identify', state: 'start' }, { seq: 2, at: '2026-12-23T10:00:01Z', type: 'identity', name: 'Acme', site: 'acme.com', how: 'two_hints' }]
  it('sends the run and only the news since last time', async () => {
    const run = await saved({}, events)
    expect(await read(api.run.GET(get('/api/runs/x?after=0'), at(run.id)))).toEqual({ status: 200, body: { run, events, done: false } })
    expect((await read<{ events: RunEvent[] }>(api.run.GET(get('/api/runs/x?after=1'), at(run.id)))).body.events).toEqual([events[1]])
    expect((await read<{ events: RunEvent[] }>(api.run.GET(get('/api/runs/x?after=-5'), at(run.id)))).body.events).toHaveLength(2)
  })
  it.each([['done', true], ['failed', true], ['needs_site', false]] as const)('%s means done: %s', async (status, done) => { const run = await saved({ status }); expect((await read(api.run.GET(get('/x'), at(run.id)))).body).toMatchObject({ done }) })
  it('reports a run that should have ended long ago as failed', async () => { const run = await saved({ startedAt: '2026-01-01T00:00:00.000Z' }); expect((await read(api.run.GET(get('/x'), at(run.id)))).body).toMatchObject({ run: { status: 'failed' }, done: true }) })
  it('does not know an unknown run, and never looks for an id of another shape', async () => {
    for (const id of ['../../secrets', 'UPPER', 'a']) { await saved({ id }); expect((await read(api.run.GET(get('/x'), at(id)))).status).toBe(404) }
    expect((await read(api.run.GET(get('/x'), at('nobody-1234')))).status).toBe(404)
  })
})

describe('POST /api/runs/{id}/site', () => {
  const give = (site: unknown, id = 'acme-12345678', headers = {}) => read(api.site.POST(post({ site }, headers), at(id)))
  it('carries on at the same address', async () => {
    await saved({ status: 'needs_site' }); expect(await give('https://acme.io/pricing')).toEqual({ status: 200, body: { id: 'acme-12345678', url: '/g/acme-12345678', joined: false } })
    expect(web.later).toHaveLength(1); expect(await store().get('run:acme-12345678')).toMatchObject({ status: 'running', site: 'acme.io', jobs: 2 })
  })
  it.each([['127.0.0.1', 'not a public web address'], ['just words', 'address of its website'], [null, 'address of its website']])('refuses %s', async (site, words) => { await saved({ status: 'needs_site' }); expect(await give(site)).toMatchObject({ status: 400, body: { title: expect.stringContaining(words) } }); expect(web.later).toEqual([]) })
  it('says why it cannot start again', async () => {
    await saved(); expect((await give('acme.io')).body).toMatchObject({ title: expect.stringContaining('still working') })
    await saved({ status: 'needs_site', jobs: 3 }); expect((await give('acme.io')).body).toMatchObject({ title: expect.stringContaining('three tries') })
  })
  it('keeps out other sites, unknown runs and paused servers', async () => {
    await saved({ status: 'needs_site' }); expect((await give('acme.io', undefined, { origin: 'https://evil.example' })).status).toBe(403); expect((await give('acme.io', 'nobody-1234')).status).toBe(404)
    vi.stubEnv('LIVE_RUNS', 'off'); expect((await give('acme.io')).status).toBe(503); expect(web.later).toEqual([])
  })
})

describe('POST /api/check-setup', () => {
  const input = { guideId: 'spotify', clientId: '0123456789abcdef', redirectUri: 'https://app.example.com/callback', scopes: 'user-read-email' }
  const check = (over: object = {}, headers = {}) => read<{ state?: string; note: string; link?: string | null }>(api.check.POST(post({ ...input, ...over }, headers)))
  it('builds the link from the guide and reads the provider\'s answer', async () => {
    web.page = { status: 400, body: '<p>INVALID_CLIENT: Invalid client</p>' }
    const { status, body } = await check({ authorizeUrl: 'https://evil.example/authorize' }), link = new URL(body.link!)
    expect(status).toBe(200); expect(body.state).toBe('unknown_client'); expect(link.origin + link.pathname).toBe('https://accounts.spotify.com/authorize'); expect(link.searchParams.get('client_id')).toBe(input.clientId); expect(web.asked).toEqual([body.link])
  })
  it('refuses secrets before anything is sent', async () => {
    expect(await check({ clientId: 'GOCSPX-abcdefghijk' })).toMatchObject({ status: 400, body: { note: expect.stringContaining('looks like a secret') } })
    for (const name of ['clientSecret', 'client_secret', 'SECRET']) expect(await check({ [name]: 'x' })).toMatchObject({ status: 400, body: { note: expect.stringContaining('client secret') } })
    expect(web.asked).toEqual([])
  })
  it('gives no link where there is no single address', async () => {
    expect((await check({ guideId: 'shopify' })).body).toMatchObject({ state: 'after_sign_in', link: null })
    await store().set('guide:acme-1', { app: { name: 'Acme', oauth: { authorizeUrl: null } } }); expect((await check({ guideId: 'acme-1' })).body).toMatchObject({ state: 'after_sign_in', note: expect.stringContaining('did not find'), link: null })
    await store().set('guide:acme-2', { app: { name: 'Acme', oauth: { authorizeUrl: 'javascript:alert(1)' } } }); expect((await check({ guideId: 'acme-2' })).body.link).toBeNull()
    expect((await check({ guideId: 'nobody-1234' })).status).toBe(404)
  })
  it('a provider that does not answer is not a finding', async () => expect(await check()).toMatchObject({ status: 200, body: { state: 'after_sign_in', note: expect.stringContaining('says nothing about your app'), link: expect.stringContaining('accounts.spotify.com') } }))
  it('allows ten an hour for each visitor and keeps nothing they typed', async () => {
    web.page = { status: 200, body: '<h1>Log in</h1>' }
    for (let i = 0; i < 10; i++) expect((await check()).status).toBe(200)
    expect((await check()).status).toBe(429); expect((await check({}, { 'x-forwarded-for': '9.9.9.9' })).status).toBe(200)
    // A visitor can write anything in front. Only what the host adds at the end counts.
    expect((await check({}, { 'x-forwarded-for': 'made-up, local' })).status).toBe(429)
    const folder = process.env.DATA_DIR!, files = readdirSync(folder), kept = files.map(f => f + readFileSync(join(folder, f), 'utf8')).join()
    expect(files).toHaveLength(2); for (const typed of [input.clientId, 'app.example.com', 'user-read-email', '9.9.9.9']) expect(kept).not.toContain(typed)
  })
})

it('GET /api/health tells which keys are set and never their values', async () => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-very-private')
  const { body } = await read(await api.health.GET()); expect(body).toMatchObject({ model: { anthropic: true }, store: { file: true, upstash: false, answers: true }, liveRuns: true }); expect(JSON.stringify(body)).not.toContain('private')
})

it('is asked once a day by the host, so that a free database is not deleted for lack of use', () => {
  const { crons } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons: { path: string; schedule: string }[] }
  expect(crons.map(c => c.path)).toEqual(['/api/health']); expect(crons[0].schedule).toMatch(/^\d+ \d+ \* \* \*$/) // Vercel's free plan allows one call a day
})
