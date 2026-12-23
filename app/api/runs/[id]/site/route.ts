import { after } from 'next/server'
import { answer } from '../../../../../lib/answer.ts'
import { lookup } from '../../../../../lib/catalog.ts'
import type { Run } from '../../../../../lib/events.ts'
import { giveSite, work } from '../../../../../lib/runs.ts'
import { store } from '../../../../../lib/store.ts'
import { bodyOf, fromAnotherSite, isId, reply } from '../../../request.ts'

export const maxDuration = 300

/** Someone told a waiting run which website is meant. It carries on at the same address. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (fromAnotherSite(request)) return reply({ reason: 'another_site' }, 403)
  if (process.env.LIVE_RUNS === 'off') return reply({ reason: 'paused' }, 503)
  const { id } = await params, run = isId(id) ? await store().get<Run>(`run:${id}`) : null
  if (!run) return reply({ reason: 'unknown_run' }, 404)
  const typed = (await bodyOf(request))?.site, site = typeof typed === 'string' ? typed : '', started = await giveSite(store(), process.env, id, site)
  if (!started.ok) {
    const found = lookup(site), why = run.status === 'running' ? 'This run is still working. Wait until it ends.' : run.status === 'done' ? 'This run already has its guide. Look the app up again to start a new one.' : run.jobs >= 3 ? 'This address has used its three tries. Look the app up again to start a new run.'
      : found.kind === 'refused' ? answer(found, site).title : 'Paste the address of its website, such as acme.com.'
    return reply({ kind: 'message', title: why }, 400)
  }
  after(() => work(store(), process.env, id))
  return reply({ id, url: `/g/${id}`, joined: false })
}
