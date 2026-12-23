import { siblingNote } from '../../../../../lib/answer.ts'
import { library, titleOf } from '../../../../../lib/library.ts'
import { addressOf, guideMarkdown } from '../../../../../lib/markdown.ts'
import type { Guide } from '../../../../../lib/schema.ts'
import { store } from '../../../../../lib/store.ts'
import { pickFrom, routeFor, viewOf } from '../../../../../lib/view.ts'

/** One guide as Markdown or as the stored record. The short addresses /g/slack.md and /g/slack.json lead here. With ?who= the Markdown holds the steps for that choice only, like the page. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; format: string }> }) {
  const { id, format } = await params
  const guide = /^[a-z0-9-]{3,80}$/.test(id) && (format === 'md' || format === 'json') ? library().get(id) ?? await store().get<Guide>(`guide:${id}`) : null
  if (!guide) return new Response('There is no guide at this address.\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
  // A library guide changes only with a new release of the site; a live one never changes once it is saved.
  const headers = { 'content-type': format === 'md' ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' }
  if (format === 'json') return new Response(JSON.stringify(guide, null, 1), { headers })
  const view = viewOf(guide), asked = Object.fromEntries(new URL(request.url).searchParams), pick = pickFrom(view, asked)
  return new Response(guideMarkdown(view, titleOf(guide), addressOf(request), 'who' in asked ? routeFor(view, pick.who, pick.variant) : null, siblingNote(guide, asked.for)), { headers })
}
