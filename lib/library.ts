import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import known from '../data/families.json' with { type: 'json' }
import type { Lookup } from './catalog.ts'
import type { Guide } from './schema.ts'
import { boardOrder, boardRows, viewOf, type BoardRow, type GuideView } from './view.ts'

/** The guides that ship with the site: one JSON file each in guides/. */

const FOLDER = join(process.cwd(), 'guides')
let kept: Map<string, Guide> | null = null
export function library(): Map<string, Guide> {
  if (kept && process.env.NODE_ENV === 'production') return kept
  return kept = new Map(readdirSync(FOLDER).filter(f => f.endsWith('.json')).sort().map(f => { const guide = JSON.parse(readFileSync(join(FOLDER, f), 'utf8')) as Guide; return [guide.id, guide] }))
}

/** `narrow`: sibling products with a permission so small that the guide's own two answers do not apply. The fact stands in the guide. */
type Entry = { id: string; title?: string; about?: string; covers: string[]; narrow?: { apps: string[]; claimId: string; who: string; big: string; small: string; note: string } }
const ENTRIES = known.library as Entry[]
export const entryOf = (id: string): Entry | undefined => ENTRIES.find(e => e.id === id)
/** "Google (Gmail)": the heading. Sentences use the plain name. */
export const titleOf = (guide: { id: string; app?: { name: string }; name?: string }) => entryOf(guide.id)?.title ?? guide.app?.name ?? guide.name ?? guide.id

const same = (pattern: string, name: string) => pattern.endsWith(' *') ? name.toLowerCase().startsWith(pattern.slice(0, -1).toLowerCase()) : pattern.toLowerCase() === name.toLowerCase()
/** The library guide that answers this app, if there is one. `about` is set when the guide was written for a sibling product of the same provider. */
export function libraryGuideFor(found: Lookup): { guide: Guide; about: string | null } | null {
  const name = found.kind === 'app' ? found.app.name : found.kind === 'choose' ? found.family : found.kind === 'suggest' ? found.typed : found.kind === 'unknown' ? found.name : null
  if (!name || / mcp$/i.test(name)) return null
  for (const guide of library().values()) {
    // Two companies can share a name. Their websites tell them apart.
    if (found.kind === 'unknown' && found.site && found.site !== guide.app.site) continue
    const entry = entryOf(guide.id), exact = same(guide.app.name, name) || (found.kind === 'app' && guide.app.composio?.page === found.app.page)
    if (exact || entry?.covers.some(p => same(p, name))) return { guide, about: exact || !entry?.about || entry.about === name ? null : entry.about }
  }
  return null
}

/** The name of the app's picture in Composio's public collection. */
export const logoOf = (guide: Pick<Guide, 'id' | 'app'>) => guide.app.composio?.page ?? (library().has(guide.id) ? guide.id : null)
/** `grade`: what another model gave a run of the live agent. Library guides have none. */
export type BoardEntry = BoardRow & { logo: string | null; grade: number | null }
export const board = (): BoardEntry[] => [...library().values()].flatMap(g => { const view = viewOf(g); return boardRows(view).map(row => ({ ...row, name: titleOf(g), logo: logoOf(g), grade: view.graded?.grade ?? null })) }).sort(boardOrder)
export const signOf = (view: GuideView) => boardRows(view)[0]
