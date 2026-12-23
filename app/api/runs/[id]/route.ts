import { follow } from '../../../../lib/runs.ts'
import { store } from '../../../../lib/store.ts'
import { isId, reply } from '../../request.ts'

/** Everything that happened in a run after event number `after`. `done` means there is no more to come. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, after = Number(new URL(request.url).searchParams.get('after'))
  const seen = isId(id) ? await follow(store(), process.env, id, Number.isInteger(after) && after > 0 ? after : 0) : null
  if (!seen) return reply({ reason: 'unknown_run' }, 404)
  const { run, events } = seen
  return reply({ run, events, done: run.status === 'done' || run.status === 'failed' })
}
