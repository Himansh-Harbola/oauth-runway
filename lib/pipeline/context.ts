import type { RunNews, StageName } from '../events.ts'
import { askModel, type Ask, type Llm, type LlmFailure } from '../llm.ts'
import type { OfficialSites } from '../official.ts'
import type { Page } from '../pages.ts'
import type { Coverage } from '../schema.ts'
import { restLeft, searchWith, wait, type Found, type SearchRequest, type SearchService } from '../search.ts'

/** What every stage of one run shares: the clock, the services, the notes for the page, and the record of what was tried. */

export type Subject = { name: string; site: string; sites: OfficialSites; /** The site that holds the documentation, which can be the parent company's. */ docs: string }
export type ReadPage = Page & { id: string; forModel: string }

export type Run = {
  subject: Subject
  models: Llm[]
  services: SearchService[]
  signal: AbortSignal
  /** Seconds since we knew which company this is about. */
  seconds(): number
  tell(news: RunNews): void
  boundary: string
  coverage: Coverage
  /** Every page this run opened, by address, so nothing is fetched twice. */
  opened: Map<string, Page>
  usedModels: Set<string>
}

export const emptyCoverage = (): Coverage => ({ searches: [], pages: [], developerHosts: [], createAppSourced: false, reviewSearchSucceeded: false, unreadReviewPage: false, judged: false, switches: [], skipped: [], seconds: 0 })

const FREE = /\(free\)$/
/** `spread`: the free services each allow a limited number of calls an hour, so half of the questions start with the other one. */
export async function search(run: Run, request: SearchRequest, spread = false): Promise<Found> {
  const services = spread && run.services.every(s => FREE.test(s.name)) ? [...run.services].reverse() : run.services
  const found = await searchWith(services, request, { sessionId: run.boundary, signal: run.signal })
  noteSearches(run, found)
  return found
}
const PATIENCE = 35_000
/** When every service is over its limit, one of them usually answers again within half a minute. A run has that time, so it waits once and asks again. */
export async function restOver({ services, signal, tell }: { services: SearchService[]; signal?: AbortSignal; tell(news: RunNews): void }): Promise<boolean> {
  const rest = restLeft(services)
  if (!rest || rest > PATIENCE || signal?.aborted) return false
  tell({ type: 'pause', seconds: Math.ceil(rest / 1000) })
  return wait(rest + 200, signal).then(() => true, () => false)
}
export function noteSearches(run: Pick<Run, 'coverage' | 'tell'>, found: Found) {
  found.attempts.forEach((a, i) => {
    run.coverage.searches.push(a); run.tell({ type: 'search', ...a })
    const next = found.attempts[i + 1]
    if (!a.ok && next) { run.coverage.switches.push(`${a.provider} to ${next.provider}: ${a.reason}`); run.tell({ type: 'switch', from: a.provider, to: next.provider, reason: a.reason ?? 'error' }) }
  })
}

/** A model that was overloaded nine times is one line in the record. The visitor hears nothing of it, because the next one answers. */
export function tally(list: string[], text: string) {
  const i = list.findIndex(line => line === text || line.startsWith(`${text} (`))
  if (i < 0) list.push(text); else list[i] = `${text} (${Number(/\((\d+) times\)$/.exec(list[i])?.[1] ?? 1) + 1} times)`
}
/** Asks a model and hands back plain data, or null with the reason noted. Callers check every item themselves. */
export const ask = async (run: Run, request: Omit<Ask, 'signal'>): Promise<unknown | null> => (await askWhy(run, request)).value
/** The same with the reason, for a caller that can do something about it. */
export async function askWhy(run: Run, request: Omit<Ask, 'signal'>): Promise<{ value: unknown | null; reason: LlmFailure | null; model?: string }> {
  const answer = await askModel(run.models, { ...request, signal: run.signal, note: hop => tally(run.coverage.switches, hop) }, (from, to, reason) => { run.coverage.switches.push(`${from} to ${to}: ${reason}`); run.tell({ type: 'switch', from, to, reason }) })
  if (answer.ok) { run.usedModels.add(answer.model); return { value: answer.value, reason: null, model: answer.model } }
  if (answer.reason !== 'no_key') run.coverage.skipped.push(`${request.stage}: ${answer.reason}`)
  return { value: null, reason: answer.reason }
}

export async function stage<T>(run: Pick<Run, 'tell'>, name: StageName, job: () => Promise<T>): Promise<T> {
  run.tell({ type: 'stage', stage: name, state: 'start' })
  try { const result = await job(); run.tell({ type: 'stage', stage: name, state: 'done' }); return result }
  catch (error) { run.tell({ type: 'stage', stage: name, state: 'failed' }); throw error }
}
export const canThink = (run: Pick<Run, 'models'>) => run.models.some(m => m.name !== 'None')
