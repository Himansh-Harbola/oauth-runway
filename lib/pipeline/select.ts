import { selectPrompt } from '../prompts.ts'
import { repair } from '../repair.ts'
import { Picks } from '../schema.ts'
import { promise, type Topic } from '../words.ts'
import { ask, canThink, type Run } from './context.ts'
import type { Candidate } from './discover.ts'

/** Chooses what to read. A model picks by meaning; word scores stand in when there is no model. */

export const MOST_PAGES = 14
/** Many sites that explain approvals only retell the provider's docs, and old forum threads crowd out the pages that hold today's rules. Two of each are enough to hear what happened to others. */
export const fewOutsiders = (list: Candidate[], most = 2): Candidate[] => { const n = { reported: 0, official_forum: 0 }; return list.filter(c => !(c.source in n) || ++n[c.source as keyof typeof n] <= most) }
export async function select(run: Run, candidates: Candidate[]): Promise<Candidate[]> {
  let picked: Candidate[] = []
  if (canThink(run) && candidates.length > MOST_PAGES) {
    const prompt = selectPrompt(run.subject.name, run.subject.site, MOST_PAGES, candidates.map((c, i) => ({ n: i + 1, url: c.url, title: c.title, source: c.source.replace('_', ' '), developerHost: !!c.developerHost, excerpt: c.excerpt })), run.boundary)
    const answer = repair(Picks, await ask(run, { stage: 'select', prompt, schema: Picks, timeoutMs: 15_000 }))
    if (answer.data) picked = [...new Set(answer.data.picks.map(p => candidates[p.n - 1]).filter(Boolean))].slice(0, MOST_PAGES)
    picked = fewOutsiders(picked)
    // Small models leave out pages that matter. Reading costs them seconds, so the best pages by words are read as well.
    if (picked.length && run.models[0].small) picked = [...picked, ...byWords(candidates, 8).filter(c => c.source === 'official' && !picked.includes(c)).slice(0, 3)]
  }
  if (picked.length < 3) picked = byWords(candidates)
  // The provider's own developer site is always read, even when search and the model both missed it.
  for (const host of new Set(candidates.map(c => c.developerHost).filter(Boolean))) {
    if (picked.some(c => c.developerHost === host)) continue
    const best = candidates.filter(c => c.developerHost === host).sort((a, b) => b.score - a.score)[0]
    // A bare "api." address often answers with a line or two. That is not a site worth a place.
    if (picked.length < MOST_PAGES + 2 && best.excerpt.length >= 400) picked.push(best)
  }
  return picked
}

/** Best score first, but a page about something not covered yet is worth more than a third page about the same thing. */
export function byWords(candidates: Candidate[], most = MOST_PAGES): Candidate[] {
  const left = fewOutsiders([...candidates].sort((a, b) => b.score - a.score)), picked: Candidate[] = [], covered = new Map<Topic, number>(), topics = new Map(left.map(c => [c, promise(c).topics]))
  while (left.length && picked.length < most) {
    const value = (c: Candidate) => c.score + topics.get(c)!.reduce((sum, t) => sum + 1.5 / (1 + (covered.get(t) ?? 0)), 0)
    left.sort((a, b) => value(b) - value(a))
    const best = left.shift()!
    picked.push(best); for (const t of topics.get(best)!) covered.set(t, (covered.get(t) ?? 0) + 1)
  }
  return picked
}
