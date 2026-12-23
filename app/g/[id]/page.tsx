import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { answer, siblingNote } from '@/lib/answer.ts'
import { lookup } from '@/lib/catalog.ts'
import { library, logoOf, titleOf } from '@/lib/library.ts'
import { follow } from '@/lib/runs.ts'
import type { Guide } from '@/lib/schema.ts'
import { store } from '@/lib/store.ts'
import { AUDIENCE_WORDS, boardRows, pickFrom, routeFor, viewOf } from '@/lib/view.ts'
import { GuidePage } from '@/components/guide/GuidePage.tsx'
import { LivePage } from '@/components/live/LivePage.tsx'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ who?: string; path?: string; for?: string; joined?: string }> }

/** One address for a guide's whole life: a run while it is being made, then the guide. */
async function find(id: string) {
  const guide = library().get(id)
  if (guide) return { guide, run: null }
  if (!/^[a-z0-9-]{3,80}$/.test(id)) return null
  const saved = await store().get<Guide>(`guide:${id}`)
  if (saved) return { guide: saved, run: null }
  const now = await follow(store(), process.env, id, 0)
  return now && { guide: now.guide, run: now }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const found = await find((await params).id)
  if (!found) return { title: 'No guide here' }
  if (!found.guide) return { title: `Investigating ${found.run!.run.name}`, robots: { index: false } }
  const view = viewOf(found.guide), { who, variant } = pickFrom(view, await searchParams), route = routeFor(view, who, variant), name = titleOf(found.guide)
  return { title: `${name}: set up an OAuth app and get it approved`, description: route ? `${AUDIENCE_WORDS[who]}: ${route.big}, ${route.small}. ${route.summary.text}` : view.markDetail, alternates: { types: { 'text/markdown': `/g/${found.guide.id}.md` } } }
}

export default async function Page({ params, searchParams }: Props) {
  const found = await find((await params).id)
  if (!found) notFound()
  if (found.guide) { const view = viewOf(found.guide), asked = await searchParams, name = typeof asked.for === 'string' ? asked.for : undefined, note = siblingNote(found.guide, name); return <GuidePage view={view} title={titleOf(found.guide)} logo={logoOf(found.guide)} rows={boardRows(view)} start={pickFrom(view, asked)} sibling={name && note ? { name, note } : null} /> }
  const { run, events } = found.run!
  return <LivePage run={run} events={events} first={answer(lookup(run.query, { asTyped: true }), run.query)} joined={(await searchParams).joined === '1'} />
}
