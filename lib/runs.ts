import { createHash, randomUUID } from 'node:crypto'
import { guideFor, lookup, type Lookup } from './catalog.ts'
import type { Run, RunEvent, RunNews } from './events.ts'
import { modelsFrom } from './llm.ts'
import { research, slugOf, type Job } from './pipeline/research.ts'
import type { Guide } from './schema.ts'
import { servicesFrom } from './search.ts'
import type { Store } from './store.ts'

/** Starting, following and finishing live investigations. Everything is stored as it happens, so a reload or a second viewer sees the same run. */

type Env = Record<string, string | undefined>
const DAY = 86_400, KEEP_EVENTS = 30 * DAY
const limit = (env: Env, name: string, normal: number) => { const n = Number(env[name]); return Number.isFinite(n) && env[name] ? n : normal }
export const hardStop = (env: Env) => limit(env, 'RUN_HARD_STOP_SECONDS', 270)

export type Refusal = { reason: 'paused' | 'too_many' | 'bad_input'; retryAt?: string }
export type Started = { ok: true; run: Run; joined: boolean } | { ok: false; refusal: Refusal }

async function overLimit(store: Store, env: Env, visitor: string, now: Date): Promise<Refusal | null> {
  if (env.LIVE_RUNS === 'off') return { reason: 'paused' }
  const hour = now.toISOString().slice(0, 13), day = hour.slice(0, 10), who = createHash('sha256').update(visitor).digest('hex').slice(0, 16)
  const next = (ms: number) => new Date(Math.ceil((now.getTime() + 1) / ms) * ms).toISOString()
  // The visitor's own counts come first, so one person who is over them does not use up everybody's day.
  if (await store.count(`limit:${who}:${hour}`, 3600) > limit(env, 'RUNS_PER_IP_PER_HOUR', 5)) return { reason: 'too_many', retryAt: next(3_600_000) }
  if (await store.count(`limit:${who}:${day}`, DAY) > limit(env, 'RUNS_PER_IP_PER_DAY', 10)) return { reason: 'too_many', retryAt: next(DAY * 1000) }
  if (await store.count(`limit:day:${day}`, DAY) > limit(env, 'RUNS_PER_DAY', 30)) return { reason: 'too_many', retryAt: next(DAY * 1000) }
  if (await store.count(`limit:month:${day.slice(0, 7)}`, 31 * DAY) > limit(env, 'RUNS_PER_MONTH', 120)) return { reason: 'too_many' }
  return null
}

const nameAndSite = (found: Lookup): { name: string; site: string | null } | null =>
  found.kind === 'app' ? { name: found.app.name, site: found.site } : found.kind === 'unknown' ? { name: found.name, site: found.site } : null

/** Reserves a run and its permanent address. The caller then starts the work with `work(run.id)`. */
export async function startRun(store: Store, env: Env, input: { query: string; visitor: string }, now = new Date()): Promise<Started> {
  const subject = nameAndSite(lookup(input.query, { asTyped: true }))
  if (!subject) return { ok: false, refusal: { reason: 'bad_input' } }
  const slug = slugOf(subject.name), id = `${slug}-${randomUUID().slice(0, 8)}`
  // Two people asking about one app at the same moment watch the same run.
  const holder = await store.claim(`active:${slug}`, id, hardStop(env) + 60)
  if (holder !== id) { const run = await store.get<Run>(`run:${holder}`); if (run) return { ok: true, run, joined: true } }
  const refusal = await overLimit(store, env, input.visitor, now)
  if (refusal) { await store.remove(`active:${slug}`); return { ok: false, refusal } }
  const run: Run = { id, slug, query: input.query.trim().slice(0, 120), ...subject, status: 'running', jobs: 1, startedAt: now.toISOString() }
  await store.set(`run:${id}`, run)
  return { ok: true, run, joined: false }
}

/** The person told us which website they mean. The same address carries on. */
export async function giveSite(store: Store, env: Env, id: string, typed: string, now = new Date()): Promise<Started> {
  const run = await store.get<Run>(`run:${id}`), found = lookup(typed), site = found.kind === 'app' || found.kind === 'unknown' ? found.site : null
  // Only a run that asked. A finished guide keeps its address and its content, whoever has the link.
  if (!run || !site || run.jobs >= 3 || run.status !== 'needs_site') return { ok: false, refusal: { reason: 'bad_input' } }
  const next: Run = { ...run, site, status: 'running', jobs: run.jobs + 1, startedAt: now.toISOString() }
  await store.set(`run:${id}`, next); await store.claim(`active:${run.slug}`, id, hardStop(env) + 60)
  return { ok: true, run: next, joined: false }
}

export async function work(store: Store, env: Env, id: string): Promise<void> {
  const run = await store.get<Run>(`run:${id}`)
  if (!run) return
  let seq = await store.append(`events:${id}`, []), line: Promise<unknown> = Promise.resolve()
  // One after another, so a slow write can never put two events in the wrong order.
  const tell = (news: RunNews) => { const event: RunEvent = { seq: ++seq, at: new Date().toISOString(), ...news }; line = line.then(() => store.append(`events:${id}`, [event], KEEP_EVENTS)).catch(() => {}) }
  const found = lookup(run.query, { asTyped: true }), app = found.kind === 'app' ? found.app : null
  const job: Job = { id, name: run.name, site: run.site, app, situation: found.kind === 'app' ? found.situation : null, twin: found.kind === 'app' ? found.twin?.name ?? null : null, perCustomer: found.kind === 'app' && found.perCustomer, guideUrl: app && guideFor(app) }
  let status: Run['status'] = 'done'
  try {
    const result = await research(job, { models: modelsFrom(env), services: servicesFrom(env), hardStopSeconds: hardStop(env), tell })
    if (result.kind === 'needs_site') { status = 'needs_site'; tell({ type: 'needs_site', reason: result.reason, options: result.options }) }
    else { await store.set(`guide:${id}`, result.guide); await store.set(`latest:${run.slug}`, id); tell({ type: 'done', guideId: id, status: result.guide.status }) }
  } catch (error) {
    // The visitor sees a plain sentence; the details stay in the server log.
    console.error('Run failed', id, error); status = 'failed'; tell({ type: 'failed', message: 'Something went wrong on our side. You can start the run again.' })
  }
  await line
  await store.set(`run:${id}`, { ...run, status }); await store.remove(`active:${run.slug}`)
}

/** What the page needs since it last asked. A run that should have ended long ago is reported as stopped. */
export async function follow(store: Store, env: Env, id: string, after: number, now = Date.now()): Promise<{ run: Run; events: RunEvent[]; guide: Guide | null } | null> {
  const run = await store.get<Run>(`run:${id}`)
  if (!run) return null
  const late = run.status === 'running' && now - Date.parse(run.startedAt) > (hardStop(env) + 45) * 1000
  const [events, guide] = await Promise.all([store.list<RunEvent>(`events:${id}`, after), run.status === 'done' ? store.get<Guide>(`guide:${id}`) : null])
  return { run: late ? { ...run, status: 'failed' } : run, events, guide }
}

/**
 * The last full guide that somebody's run left behind, so the next person who asks for this app does not wait again.
 * A visitor can point a run at any website. Such a guide is only offered to people who type that same website.
 */
export async function earlierGuide(store: Store, found: Lookup, now = Date.now()): Promise<Guide | null> {
  const subject = nameAndSite(found), id = subject && await store.get<string>(`latest:${slugOf(subject.name)}`), guide = id ? await store.get<Guide>(`guide:${id}`) : null
  if (!guide?.computed || (guide.status !== 'live' && guide.status !== 'recorded') || now - Date.parse(guide.createdAt) > 30 * DAY * 1000) return null
  return (subject!.site ? guide.app.site === subject!.site : guide.app.identity === 'two_hints') ? guide : null
}
