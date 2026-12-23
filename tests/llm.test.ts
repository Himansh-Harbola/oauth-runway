import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { askedToWait, askModel, forgetModels, gemini, LADDER, modelsFrom, questionKey, recorded, wireSchema, type Answer, type Llm } from '../lib/llm.ts'
import { DraftRoutes, DraftSteps, Extraction, Verdicts } from '../lib/schema.ts'

type Call = { model: string }
const google = vi.hoisted(() => ({ create: async (_call: Call, _options: { signal: AbortSignal; maxRetries: number }): Promise<unknown> => null }))
vi.mock('@google/genai', () => ({ GoogleGenAI: class { interactions = { create: (call: Call, options: { signal: AbortSignal; maxRetries: number }) => google.create(call, options) } } }))
const all = { Extraction, DraftRoutes, DraftSteps, Verdicts }
const nodes = (n: unknown): Record<string, unknown>[] => Array.isArray(n) ? n.flatMap(nodes) : n && typeof n === 'object' ? [n as Record<string, unknown>, ...Object.values(n).flatMap(nodes)] : []
describe('schemas we send', () => {
  it.each(Object.entries(all))('%s has nothing a provider rejects', (_, schema) => {
    const wire = wireSchema(schema), list = nodes(wire)
    expect(JSON.stringify(wire)).not.toMatch(/"(minLength|maxLength|maxItems|minItems|nullable|\$schema|pattern)":/)
    for (const n of list) if (n.type === 'object' && n.properties) { expect(n.additionalProperties).toBe(false); expect(new Set(n.required as string[])).toEqual(new Set(Object.keys(n.properties as object))) }
    for (const n of list) if (n.anyOf) expect(n.type).toBeUndefined()
  })
  it('writes "text or null" the short way', () => expect(wireSchema(z.object({ a: z.string().max(3).nullable() })).properties).toEqual({ a: { type: ['string', 'null'] } }))
})
const model = (name: string, ...answers: Answer[]): Llm & { calls: number } => ({ name, live: true, calls: 0, async json() { return answers[Math.min(this.calls++, answers.length - 1)] } })
const good: Answer = { ok: true, value: 1, model: 'm', tokens: { in: 0, out: 0 } }, ask = { stage: 'judge' as const, prompt: 'p', schema: z.object({ a: z.string() }), timeoutMs: 1500 }
describe('asking', () => {
  it('retries a malformed answer once', async () => { const m = model('A', { ok: false, reason: 'schema' }, good); expect((await askModel([m], ask)).ok).toBe(true); expect(m.calls).toBe(2) })
  it('moves to the second model and says why', async () => { const seen: string[] = []; const r = await askModel([model('A', { ok: false, reason: 'rate_limit' }), model('B', good)], ask, (...x) => seen.push(x.join(' '))); expect(r.ok).toBe(true); expect(seen).toEqual(['A B rate_limit']) })
  it('says no_key when nothing is configured', async () => expect(await askModel(modelsFrom({}), ask)).toMatchObject({ ok: false, reason: 'no_key' }))
  it('writes the question, waits, and reads the answer a helper leaves', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'standin-')), run = recorded(dir, { ask: true, everyMs: 20 }).json(ask)
    await new Promise(r => setTimeout(r, 60)); expect(readFileSync(join(dir, readdirSync(dir)[0]), 'utf8')).toContain('JSON Schema')
    writeFileSync(join(dir, questionKey('judge', 'p') + '.answer.json'), JSON.stringify({ producer: 'helper', value: { a: 'b' } }))
    expect(await run).toMatchObject({ ok: true, value: { a: 'b' }, model: 'helper' })
    expect(await recorded(dir).json(ask)).toMatchObject({ ok: true })
  })
})

describe('a free key and its limits', () => {
  const fails = (status: number, message = 'no') => Object.assign(new Error(message), { status }), answer = { output_text: '{"a":"b"}', status: 'completed' }, [first, second] = LADDER.judge, asked: string[] = []
  /** Answers by model. Everything not named here answers at once. */
  const google_says = (by: Record<string, (signal: AbortSignal) => Promise<unknown>>) => { google.create = async ({ model }, { signal }) => { asked.push(model); return by[model] ? by[model](signal) : answer } }
  beforeEach(() => { forgetModels(); asked.length = 0 })
  it('reads how long it is asked to wait', () => {
    expect(askedToWait('You exceeded your current quota. Please retry in 21.4s.')).toBe(21_400)
    expect(askedToWait('{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"17s"}')).toBe(17_000)
    expect(askedToWait('Quota exceeded for quota metric GenerateRequestsPerDayPerProject. Please retry in 21.4s.')).toBe('today'); expect(askedToWait('Resource exhausted')).toBeNull()
  })
  it('with one model named, waits that long and goes on', async () => {
    let calls = 0; google.create = async () => { if (++calls < 3) throw fails(429, 'Please retry in 0.1s.'); return answer }
    expect(await gemini({ GEMINI_MODEL: 'one' }).json({ ...ask, timeoutMs: 20_000 })).toMatchObject({ ok: true, value: { a: 'b' }, model: 'one' }); expect(calls).toBe(3)
  })
  it.each([{}, { GEMINI_MODEL: 'one' }])('does not wait for tomorrow, or longer than there is time (%o)', async env => {
    for (const message of ['Quota exceeded: requests per day. Please retry in 1s.', 'Please retry in 58s.']) {
      forgetModels(); const t = Date.now(); google.create = async () => { throw fails(429, message) }
      expect(await gemini(env).json({ ...ask, timeoutMs: 30_000 })).toMatchObject({ ok: false, reason: 'rate_limit' }); expect(Date.now() - t).toBeLessThan(500)
    }
  })
  it('asks the next model at once when one is overloaded, notes it, and turns off the waiting inside the SDK', async () => {
    const hops: string[] = [], t = Date.now(); let retries = -1
    google.create = async ({ model }, options) => { retries = options.maxRetries; if (model === first) throw fails(503); return answer }
    expect(await gemini({}).json({ ...ask, timeoutMs: 20_000, note: hop => hops.push(hop) })).toMatchObject({ ok: true, model: second })
    expect(Date.now() - t).toBeLessThan(2500); expect(hops).toEqual([`${first}: overloaded`]); expect(retries).toBe(0)
  })
  it('gives a slow model company, takes the first good answer and cancels the other call', async () => {
    let cancelled = false; google_says({ [first]: signal => new Promise((_, no) => signal.addEventListener('abort', () => { cancelled = true; no(new Error('aborted')) })) })
    expect(await gemini({}).json({ ...ask, timeoutMs: 1500 })).toMatchObject({ ok: true, model: second }); expect(asked).toEqual([first, second]); expect(cancelled).toBe(true)
  })
  it('leaves a model alone that is over its limit for the day, also for the next question', async () => {
    google_says({ [first]: async () => { throw fails(429, 'Quota exceeded: requests per day.') } }); const one = gemini({})
    await one.json(ask); await gemini({}).json(ask); expect(asked).toEqual([first, second, second])
  })
  it('counts the calls of a minute and moves on before Google has to say no', async () => {
    google_says({}); const one = gemini({}); for (let i = 0; i < 16; i++) await one.json(ask)
    expect(asked.filter(m => m === first).length).toBe(14); expect(asked.slice(-2)).toEqual([second, second])
  })
  it('asks another model when an answer is malformed or a model does not exist, and nobody else when the key is refused', async () => {
    google_says({ [first]: async () => ({ output_text: '{"b":1}' }) }); expect(await gemini({}).json(ask)).toMatchObject({ ok: true, model: second })
    google_says({ [first]: async () => { throw fails(404) } }); expect(await gemini({}).json(ask)).toMatchObject({ ok: true, model: second })
    forgetModels(); asked.length = 0; google_says({ [first]: async () => { throw fails(400, 'API key not valid.') } })
    expect(await gemini({}).json(ask)).toMatchObject({ ok: false, reason: 'bad_key' }); expect(asked).toEqual([first])
  })
  it('a thin answer is kept, and a second model is asked for a better one', async () => {
    const enough = (v: unknown) => (v as { a: string }).a.length > 3, thin = { output_text: '{"a":"no"}' }
    google_says({ [first]: async () => thin, [second]: async () => ({ output_text: '{"a":"plenty"}' }) }); expect(await gemini({}).json({ ...ask, enough })).toMatchObject({ ok: true, model: second, value: { a: 'plenty' } })
    forgetModels(); google_says({ [first]: async () => thin, [second]: async () => { throw fails(404) } }); expect(await gemini({}).json({ ...ask, enough })).toMatchObject({ ok: true, model: first, value: { a: 'no' } })
    // The second model does not get all the time there is.
    forgetModels(); google_says({ [first]: async () => thin, [second]: () => new Promise(() => {}) }); const t = Date.now(); expect(await gemini({}).json({ ...ask, enough, timeoutMs: 3000 })).toMatchObject({ ok: true, model: first }); expect(Date.now() - t).toBeLessThan(1700)
  })
  it('writes with the better models first, and never spends them on reading', () => { expect(LADDER.steps[0]).not.toContain('lite'); expect(LADDER.steps.at(-1)).toContain('lite'); for (const s of ['select', 'extract', 'gap', 'judge'] as const) expect(LADDER[s].every(m => m.includes('lite'))).toBe(true) })
  it('the model that wrote a fact is asked about it last, and still answers when no other one can', async () => {
    google_says({}); expect(await gemini({}).json({ ...ask, avoid: first })).toMatchObject({ model: second }); expect(await gemini({}).json({ ...ask, avoid: second })).toMatchObject({ model: first })
    forgetModels(); google_says({ [second]: async () => { throw fails(404) } }); expect(await gemini({}).json({ ...ask, avoid: first })).toMatchObject({ ok: true, model: first })
    forgetModels(); google_says({}); expect(await gemini({ GEMINI_MODEL: 'one' }).json({ ...ask, avoid: 'one' })).toMatchObject({ ok: true, model: 'one' })
  })
  it('asks eight questions at a time, and the ninth gets its turn', async () => {
    let now = 0, most = 0; google.create = async () => { most = Math.max(most, ++now); await new Promise(r => setTimeout(r, 30)); now--; return answer }
    const one = gemini({}), all = await Promise.all(Array.from({ length: 20 }, () => one.json({ ...ask, timeoutMs: 20_000 })))
    expect(all.every(a => a.ok)).toBe(true); expect(most).toBe(8)
  })
})
