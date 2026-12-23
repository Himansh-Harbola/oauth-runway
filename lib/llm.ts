import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'
import { SYSTEM } from './prompts.ts'
import { repair } from './repair.ts'

/** One way to ask a model for JSON. The model gets text and returns data; it has no tools and never sees a key or an address it could open. */

export type Stage = 'select' | 'extract' | 'gap' | 'judge' | 'routes' | 'steps'
export type LlmFailure = 'no_key' | 'bad_key' | 'no_credit' | 'refusal' | 'too_long' | 'schema' | 'rate_limit' | 'timeout' | 'unavailable'
export type Ask = { stage: Stage; prompt: string; schema: z.ZodType; timeoutMs: number; signal?: AbortSignal; /** The model that wrote what this question is about. It is asked last, so that another one judges its work. */ avoid?: string; /** Hears of each model that was passed over, and why. For the record of a run. */ note?: (hop: string) => void; /** False for an answer that is valid and far too thin. Another small model is then asked as well, and the thin one is kept in case that fails. */ enough?: (value: unknown) => boolean }
export type Answer = { ok: true; value: unknown; model: string; tokens: { in: number; out: number } } | { ok: false; reason: LlmFailure; detail?: string }
export interface Llm { name: string; /** false when answers are recordings or stand-ins */ live: boolean; /** Small models answer: they get one page at a time with its rules pointed out, and find their own replacement when one fails. */ small?: boolean; json(ask: Ask): Promise<Answer> }

const WRITING: Stage[] = ['judge', 'routes', 'steps']
const MAX_TOKENS = 32_000

type Json = { [key: string]: unknown }
/** The schema as providers accept it: no length or number limits (checked here afterwards), and "text or null" in its short form. */
export function wireSchema(schema: z.ZodType): Json {
  const DROP = new Set(['$schema', 'minLength', 'maxLength', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf', 'minItems', 'maxItems', 'pattern', 'default'])
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk)
    if (!node || typeof node !== 'object') return node
    const out: Json = {}
    for (const [k, v] of Object.entries(node)) if (!DROP.has(k)) out[k] = k === 'properties' ? Object.fromEntries(Object.entries(v as Json).map(([name, value]) => [name, walk(value)])) : walk(v)
    const either = out.anyOf as Json[] | undefined
    if (either?.length === 2 && either[1].type === 'null' && typeof either[0].type === 'string' && either[0].type !== 'object' && !either[0].enum) {
      const { anyOf: _, ...rest } = out
      return { ...rest, ...either[0], type: [either[0].type, 'null'] }
    }
    return out
  }
  return walk(z.toJSONSchema(schema)) as Json
}

function readJson(text: string): unknown | undefined {
  try { return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')) } catch { return undefined }
}

export function claude(env: Record<string, string | undefined>): Llm {
  const client = new Anthropic({ maxRetries: 2 })
  const modelFor = (stage: Stage) => env.ANTHROPIC_MODEL || (WRITING.includes(stage) ? env.ANTHROPIC_MODEL_WRITE || 'claude-sonnet-5-6' : env.ANTHROPIC_MODEL_FAST || 'claude-haiku-5-5')
  return { name: 'Claude', live: true, async json({ stage, prompt, schema, timeoutMs, signal }) {
    const model = modelFor(stage), limit = AbortSignal.timeout(timeoutMs), stop = signal ? AbortSignal.any([signal, limit]) : limit
    const body = { model, max_tokens: MAX_TOKENS, system: SYSTEM, messages: [{ role: 'user' as const, content: prompt }],
      output_config: { effort: stage === 'select' || stage === 'gap' ? 'low' as const : 'medium' as const, format: { type: 'json_schema' as const, schema: wireSchema(schema) } } }
    try {
      // If a safety filter declines a request, Anthropic retries it on another Claude model. Haiku has no such fallback.
      const message = model.includes('haiku')
        ? await client.messages.stream(body, { signal: stop }).finalMessage()
        : await client.beta.messages.stream({ ...body, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal: stop }).finalMessage()
      if (message.stop_reason === 'refusal') return { ok: false, reason: 'refusal' }
      if (message.stop_reason === 'max_tokens') return { ok: false, reason: 'too_long' }
      const texts = (message.content as { type: string; text?: string }[]).filter(block => block.type === 'text')
      const value = message.stop_reason === 'end_turn' ? readJson(texts.at(-1)?.text ?? '') : undefined
      if (value === undefined) return { ok: false, reason: 'schema', detail: String(message.stop_reason) }
      return { ok: true, value, model: message.model, tokens: { in: message.usage.input_tokens, out: message.usage.output_tokens } }
    } catch (error) {
      if (limit.aborted) return { ok: false, reason: 'timeout' }
      const status = error instanceof Anthropic.APIError ? error.status : undefined, detail = error instanceof Error ? error.message.slice(0, 200) : undefined
      return { ok: false, detail, reason: status === 401 || status === 403 ? 'bad_key' : status === 429 ? 'rate_limit' : /credit balance|usage limits/i.test(detail ?? '') ? 'no_credit' : /authentication method|api[_ ]?key/i.test(detail ?? '') ? 'no_key' : 'unavailable' }
    }
  } }
}

const pause = (ms: number, signal?: AbortSignal) => new Promise<void>(resolve => { const t = setTimeout(resolve, ms); signal?.addEventListener('abort', () => { clearTimeout(t); resolve() }, { once: true }) })

/** A free key allows only so many calls a minute, so they take turns instead of arriving together. */
function atMost(most: number) {
  let running = 0
  const waiting: (() => void)[] = []
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (running >= most) await new Promise<void>(go => waiting.push(go)); else running++
    // A finished call hands its place to the next in line.
    try { return await job() } finally { const next = waiting.shift(); if (next) next(); else running-- }
  }
}
/** "Please retry in 21.4s", or the same as a field. Over the limit for a whole day, waiting does not help. */
export function askedToWait(message: string): number | null | 'today' {
  if (/per ?day/i.test(message)) return 'today'
  const seconds = message.match(/retry in (\d+(?:\.\d+)?) ?s|retry_?delay\W+(\d+(?:\.\d+)?)s/i)
  return seconds ? Math.ceil(Number(seconds[1] ?? seconds[2]) * 1000) : null
}

/**
 * A free Google key gives every model its own small allowance, and any of them can be overloaded for minutes. So each kind of
 * question has a list of models, best first. The Flash Lite models allow 500 calls a day each and do the reading. The better
 * ones allow 20 a day, which is enough for the two questions that write the guide.
 */
const LITE = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'], BETTER = ['gemini-helium', 'gemini-3.6-flash', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3-flash-preview']
export const LADDER: Record<Stage, string[]> = { select: LITE, extract: LITE, gap: LITE, judge: LITE, routes: [...BETTER, ...LITE], steps: [...BETTER, ...LITE] }
/** One less than Google allows a free key, because its minute does not start when ours does. */
const perMinute = (model: string) => LITE.includes(model) ? 14 : 4
/** After this long without an answer a second model gets the same question, and the first good answer counts. */
const SECOND_AFTER: Record<Stage, number> = { select: 5000, gap: 5000, extract: 12_000, judge: 12_000, routes: 25_000, steps: 35_000 }
const MOST_TRIES = 10

/** Which models are over a limit or overloaded, and what was asked in the last minute. Shared by every run in this process. */
type Known = { rest: Map<string, number>; sent: Map<string, number[]> }
const shared = globalThis as { __runwayModels?: Known }
const known = (): Known => shared.__runwayModels ??= { rest: new Map(), sent: new Map() }
export const forgetModels = () => { shared.__runwayModels = undefined }
/** When a model may be asked again. In the past means now. */
function freeAt(model: string, most: number): number {
  const { rest, sent } = known(), recent = (sent.get(model) ?? []).filter(t => t > Date.now() - 60_000)
  return Math.max(rest.get(model) ?? 0, recent.length >= most ? recent[recent.length - most] + 60_000 : 0)
}
/** Google's day ends at midnight in California. We saw a model answer again minutes after it had said its day was over, so it is asked again after an hour. */
const restOfDay = () => { const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Los_Angeles' }).split(':').map(Number); return (86_400 - (h % 24) * 3600 - m * 60 - s) * 1000 }

type Tried = { answer: Answer; /** How long to leave this model alone */ rest: number; /** Asking it the same again cannot help */ hopeless: boolean; hop: string }
async function askGoogle(client: GoogleGenAI, model: string, { stage, prompt, schema }: Ask, stop: AbortSignal): Promise<Tried> {
  try {
    // The SDK would wait and try again by itself, for longer than a whole run has. The ladder does that better.
    const reply = await client.interactions.create({ model, input: prompt, system_instruction: SYSTEM, store: false, ...(model.includes('preview') ? { api_version: 'v1beta' } : {}),
      generation_config: { thinking_level: LITE.includes(model) && WRITING.includes(stage) ? 'medium' : 'low', max_output_tokens: MAX_TOKENS },
      response_format: { type: 'text', mime_type: 'application/json', schema: wireSchema(schema) } }, { signal: stop, maxRetries: 0 })
    const value = readJson(reply.output_text ?? '')
    if (value === undefined || repair(schema, value).data === null) return { answer: { ok: false, reason: 'schema', detail: String(reply.status) }, rest: 0, hopeless: false, hop: `${model}: malformed answer` }
    return { answer: { ok: true, value, model, tokens: { in: reply.usage?.total_input_tokens ?? 0, out: reply.usage?.total_output_tokens ?? 0 } }, rest: 0, hopeless: false, hop: '' }
  } catch (error) {
    const status = (error as { status?: number }).status, message = error instanceof Error ? `${error.message} ${(error as { body?: string }).body ?? ''}` : '', detail = message.slice(0, 200) || undefined, asked = askedToWait(message)
    const badKey = status === 401 || /api key not valid/i.test(message)
    return { answer: { ok: false, detail, reason: badKey || status === 403 ? 'bad_key' : status === 402 ? 'no_credit' : status === 429 ? 'rate_limit' : status === undefined && stop.aborted ? 'timeout' : 'unavailable' }, hopeless: badKey || status === 400 || status === 402,
      // An overloaded Flash Lite usually answers a few seconds later. The better models stay overloaded for minutes.
      rest: status === 404 || status === 403 ? Infinity : status === 429 ? asked === 'today' ? Math.min(restOfDay(), 3_600_000) : (asked ?? 20_000) + Math.random() * 500 : status === 400 ? 0 : LITE.includes(model) ? 3000 : 45_000,
      hop: `${model}: ${status === 429 ? asked === 'today' ? 'over its limit for today' : 'over its limit a minute' : status === 503 ? 'overloaded' : status ? `error ${status}` : stop.aborted ? 'too slow' : 'no connection'}` }
  }
}

export function gemini(env: Record<string, string | undefined>): Llm {
  const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }), turn = atMost(8)
  return { name: 'Gemini', live: true, small: true, json: ask => turn(async () => {
    const { stage, timeoutMs, signal, note } = ask, ladder = env.GEMINI_MODEL ? [env.GEMINI_MODEL] : [...LADDER[stage].filter(m => m !== ask.avoid), ...LADDER[stage].filter(m => m === ask.avoid)], end = Date.now() + timeoutMs, patience = Math.min(SECOND_AFTER[stage], timeoutMs / 3)
    const over = new AbortController(), limit = AbortSignal.timeout(timeoutMs), stop = AbortSignal.any([over.signal, limit, ...(signal ? [signal] : [])])
    const running = new Map<string, Promise<{ model: string; tried: Tried } | null>>()
    /** Malformed answers by model. After one, the others go first. After two, or where asking again cannot help, that model is out for this question. */
    const bad = new Map<string, number>(), badOf = (model: string) => bad.get(model) ?? 0
    const stopped = new Promise<null>(done => stop.addEventListener('abort', () => done(null), { once: true }))
    // Whoever names one model knows its limits. Google says so when they are reached.
    const free = (model: string) => freeAt(model, env.GEMINI_MODEL ? Infinity : perMinute(model))
    let last: Answer = { ok: false, reason: 'rate_limit' }, thin: Answer | null = null, thinUntil = Infinity, tries = 0, nextAt = 0
    try {
      while (!stop.aborted) {
        const now = Date.now()
        if (thin && now >= thinUntil) return thin
        const idle = tries < MOST_TRIES ? ladder.filter(m => !running.has(m) && badOf(m) < 2).sort((a, b) => badOf(a) - badOf(b)) : []
        if (now >= nextAt) {
          const open = idle.filter(m => free(m) <= now), next = running.size ? open.find(m => LITE.includes(m)) ?? open[0] : open[0]
          if (next) {
            known().sent.set(next, [...(known().sent.get(next) ?? []).filter(t => t > now - 60_000), now])
            // A connection that hangs must not hold its model for the whole time.
            const cap = AbortSignal.any([stop, AbortSignal.timeout(patience * 3)])
            running.set(next, askGoogle(client, next, ask, cap).then(tried => ({ model: next, tried })))
            tries++; nextAt = now + patience; continue
          }
        }
        const soonest = Math.max(Math.min(...idle.map(free)), running.size ? nextAt : 0)
        if (!running.size && soonest > (thin ? now + 5000 : end - Math.min(3000, timeoutMs / 5))) return thin ?? last
        const wake = new AbortController(), wait = Math.min(soonest, thinUntil), done = await Promise.race([...running.values(), stopped, ...(wait < end ? [pause(Math.max(20, wait - now), wake.signal).then(() => null)] : [])])
        wake.abort()
        if (!done || stop.aborted) continue
        running.delete(done.model)
        const { answer, rest, hop } = done.tried
        if (answer.ok) {
          if (!ask.enough || ask.enough(answer.value)) return answer
          thin ??= answer; thinUntil = Math.min(thinUntil, Date.now() + patience); nextAt = 0; bad.set(done.model, 2); note?.(`${done.model}: thin answer`); continue
        }
        last = answer; nextAt = 0; note?.(hop)
        if (rest) known().rest.set(done.model, Math.max(known().rest.get(done.model) ?? 0, Date.now() + rest))
        if (done.tried.hopeless || answer.reason === 'schema') bad.set(done.model, done.tried.hopeless ? 2 : badOf(done.model) + 1)
        // A refused key is refused by every model.
        if (answer.reason === 'bad_key' && done.tried.hopeless) return answer
      }
      return thin ?? (limit.aborted ? { ok: false, reason: 'timeout' } : last)
    } finally { over.abort() }
  }) }
}

export const questionKey = (stage: Stage, prompt: string) => `${stage}-${createHash('sha256').update(prompt).digest('hex').slice(0, 16)}`

/**
 * Answers from files instead of a model. With `ask` set, an unanswered question is written to disk and we wait for a
 * helper to answer it, which is how the whole product was tested before it had a key. Never shown as a live run.
 */
export function recorded(folder: string, { ask = false, everyMs = 500, patience = 20 } = {}): Llm {
  return { name: ask ? 'Stand-in' : 'Replay', live: false, async json({ stage, prompt, schema, timeoutMs, signal }) {
    const file = join(folder, questionKey(stage, prompt)), read = (): Answer | null => {
      if (!existsSync(file + '.answer.json')) return null
      const saved = readJson(readFileSync(file + '.answer.json', 'utf8')) as { value?: unknown; producer?: string } | undefined
      return saved?.value === undefined ? null : { ok: true, value: saved.value, model: saved.producer ?? 'unknown', tokens: { in: 0, out: 0 } }
    }
    const saved = read()
    if (saved) return saved
    if (!ask) return { ok: false, reason: 'no_key', detail: 'no recording for this question' }
    mkdirSync(folder, { recursive: true })
    writeFileSync(file + '.question.md', `${SYSTEM}\n\n${prompt}\n\nReturn JSON that matches this JSON Schema:\n${JSON.stringify(wireSchema(schema))}\n`)
    for (const end = Date.now() + timeoutMs * patience; Date.now() < end && !signal?.aborted;) { const answer = read(); if (answer) return answer; await pause(everyMs, signal) }
    return { ok: false, reason: 'timeout' }
  } }
}

export const none: Llm = { name: 'None', live: false, async json() { return { ok: false, reason: 'no_key' } } }

/** Whichever key exists. The first is used; the second steps in if the first is over its limit or down. */
export function modelsFrom(env: Record<string, string | undefined>): Llm[] {
  const has = { anthropic: !!env.ANTHROPIC_API_KEY, gemini: !!env.GEMINI_API_KEY }, wanted = env.LLM_PROVIDER || 'auto', folder = env.REPLAY_DIR || 'fixtures/replay'
  if (wanted === 'none') return [none]
  if (wanted === 'replay') return [recorded(folder)]
  if (wanted === 'standin') return [recorded(folder, { ask: true })]
  if (wanted === 'anthropic') return [claude(env), ...(has.gemini ? [gemini(env)] : [])]
  if (wanted === 'gemini') return [gemini(env), ...(has.anthropic ? [claude(env)] : [])]
  const found = [...(has.anthropic ? [claude(env)] : []), ...(has.gemini ? [gemini(env)] : [])]
  return found.length ? found : [none]
}

/** Asks once, retries a malformed answer once, and moves to the next model when one is over its limit or down. */
export async function askModel(models: Llm[], ask: Ask, onSwitch?: (from: string, to: string, reason: LlmFailure) => void): Promise<Answer> {
  let last: Answer = { ok: false, reason: 'no_key' }
  for (const [i, model] of models.entries()) {
    last = await model.json(ask)
    if (!last.ok && last.reason === 'schema' && !model.small) last = await model.json(ask)
    if (last.ok || ask.signal?.aborted) return last
    if (models[i + 1]) onSwitch?.(model.name, models[i + 1].name, last.reason)
  }
  return last
}
