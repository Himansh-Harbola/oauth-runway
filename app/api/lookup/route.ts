import { answer } from '../../../lib/answer.ts'
import { lookup, matching } from '../../../lib/catalog.ts'
import { libraryGuideFor } from '../../../lib/library.ts'
import { earlierGuide } from '../../../lib/runs.ts'
import { store } from '../../../lib/store.ts'
import { reply } from '../request.ts'

/** The instant answer while someone types: the library, Composio's catalog, and what earlier live runs found. No model and no provider is asked. */
export async function GET(request: Request) {
  const typed = new URL(request.url).searchParams.get('q') ?? '', found = lookup(typed)
  // If the store is down, the rest of the answer still stands.
  const earlier = libraryGuideFor(found) ? null : await earlierGuide(store(), found).catch(() => null)
  // Apps with a finished guide come first among the names that fit.
  const names = matching(typed).slice(0, 40).map(app => ({ name: app.name, logo: app.page, ready: !!libraryGuideFor(lookup(app.name)) })).sort((a, b) => Number(b.ready) - Number(a.ready)).slice(0, 6)
  return reply({ ...answer(found, typed, earlier), names })
}
