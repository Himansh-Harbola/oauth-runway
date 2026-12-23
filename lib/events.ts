import type { Claim, Guide } from './schema.ts'

/** What a run tells the page while it works. Stored in order, so a page opened late or reloaded sees the same story. */
export type RunEvent = { seq: number; at: string } & RunNews
export type RunNews =
  | { type: 'identity'; name: string; site: string; how: string }
  | { type: 'needs_site'; reason: 'ambiguous' | 'one_hint' | 'search_failed'; options: string[] }
  | { type: 'search'; provider: string; query: string; ok: boolean; results: number; reason: string | null }
  | { type: 'switch'; from: string; to: string; reason: string }
  | { type: 'pause'; seconds: number }
  | { type: 'probe'; what: string; found: boolean; note: string }
  | { type: 'page'; url: string; title: string; ok: boolean; words: number; reason: string | null }
  | { type: 'claim'; claim: Pick<Claim, 'id' | 'question' | 'statement' | 'quote' | 'url' | 'sourceKind'> }
  | { type: 'checked'; passed: number; rejected: number; /** What was thrown out, and why. */ out?: { statement: string; reason: string; url: string }[] }
  | { type: 'open'; questions: string[] }
  | { type: 'stage'; stage: StageName; state: 'start' | 'done' | 'skipped' | 'failed'; note?: string }
  | { type: 'done'; guideId: string; status: Guide['status'] }
  | { type: 'failed'; message: string }

export const STAGES = { identify: 'Find the right company', discover: 'Find its developer pages', read: 'Read them', extract: 'Pull out facts and check each quote', gap: 'Look again for what is missing', judge: 'Challenge the facts that matter', write: 'Write the guide', compute: 'Work out effort, waits and limits' } as const
export type StageName = keyof typeof STAGES

/** A run and the guide it makes share one id, so the address works from the first second. */
export type Run = { id: string; slug: string; query: string; name: string; site: string | null; status: 'running' | 'needs_site' | 'done' | 'failed'; jobs: number; startedAt: string }
