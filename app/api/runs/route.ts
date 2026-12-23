import { after } from 'next/server'
import { answer } from '../../../lib/answer.ts'
import { lookup } from '../../../lib/catalog.ts'
import { follow, startRun, work } from '../../../lib/runs.ts'
import { store } from '../../../lib/store.ts'
import { bodyOf, fromAnotherSite, reply, visitorOf } from '../request.ts'

/** The work goes on after the answer is sent, for at most this many seconds. */
export const maxDuration = 300

export async function POST(request: Request) {
  if (fromAnotherSite(request)) return reply({ reason: 'another_site' }, 403)
  const typed = (await bodyOf(request))?.query, query = typeof typed === 'string' ? typed : '', input = { query, visitor: visitorOf(request) }
  let started = await startRun(store(), process.env, input)
  // A run whose server died keeps its app reserved for a while. The next person should get a new run, not the dead one.
  if (started.ok && started.joined && (await follow(store(), process.env, started.run.id, 0))?.run.status === 'failed') {
    await store().remove(`active:${started.run.slug}`)
    started = await startRun(store(), process.env, input)
  }
  if (!started.ok) {
    const { reason, retryAt } = started.refusal
    if (reason === 'bad_input') return reply(answer(lookup(query, { asTyped: true }), query), 400)
    return reply({ reason, retryAt }, reason === 'paused' ? 503 : 429)
  }
  const { run, joined } = started
  if (!joined) after(() => work(store(), process.env, run.id))
  return reply({ id: run.id, url: `/g/${run.id}`, joined })
}
