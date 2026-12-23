import type { Answer } from '@/lib/answer.ts'
import type { Run, RunEvent } from '@/lib/events.ts'
import { modelsFrom } from '@/lib/llm.ts'
import { canThink } from '@/lib/pipeline/context.ts'
import { hardStop } from '@/lib/runs.ts'
import { Live } from './Live.tsx'

/** The browser part gets three things only the server knows: its clock, whether it has a model, and when a run has to end. */
export function LivePage({ run, events, first, joined }: { run: Run; events: RunEvent[]; first: Answer; joined: boolean }) {
  return <Live key={run.id} run={run} events={events} first={first} now={Date.now()} thinks={canThink({ models: modelsFrom(process.env) })} hardStop={hardStop(process.env)} joined={joined} />
}
