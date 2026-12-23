import { unsupportedNumbers } from './numbers.ts'
import type { Claim, DraftRoutes, DraftSteps, Observation } from './schema.ts'

/** Deletes what the writer could not back up: no source, a source that failed, or a number none of its quotes contain. */

export type Removed = { where: string; text: string; reason: string }
export const NO_STEPS: DraftSteps = { steps: [], blockers: [], cannotUndo: [], aiRules: [] }

/** "Claim" is our word for a checked fact, and it slips into sentences. A reader knows pages. The claims inside a token are left alone. */
const SAYS = '(?=(?: we (?:have|read|found))? (?:says?|shows?|gives?|names?|states?|mentions?|covers?|explains?|confirms?|settles?|tells?|answers?|disagree|differ|do|does|did|is|are|leaves?|makes?)\\b)'
const same = (first: string, words: string) => first === first.toUpperCase() ? words.charAt(0).toUpperCase() + words.slice(1) : words
/** What is missing is worded as what we found, never as what the page lacks: a reader who opens it may well see it there. */
export const forReaders = (text: string) => text
  .replace(/\b(t)he(?:se)? (?:claims|pages we read) (?:do not|don't)\b/gi, (_, t: string) => same(t, 'what we found does not'))
  .replace(/\b(t)h(?:e|is) claim (?:does not|doesn't)\b/gi, (_, t: string) => same(t, 'what we found does not'))
  .replace(new RegExp(`\\b(n)o (?:other )?claims\\b${SAYS}`, 'gi'), (_, n: string) => same(n, 'we found no pages that'))
  .replace(new RegExp(`\\b(n)o (?:other )?claim\\b${SAYS}`, 'gi'), (_, n: string) => same(n, 'we found no page that'))
  .replace(new RegExp(`\\b(t)he claims\\b${SAYS}`, 'gi'), (_, t: string) => `${t}he pages we read`)
  .replace(new RegExp(`\\b(t)h(e|is) claim\\b${SAYS}`, 'gi'), (_, t: string, e: string) => `${t}h${e} page`)
  .replace(new RegExp(`\\b(one|another|a) claim\\b${SAYS}`, 'gi'), (_, a: string) => `${a} page`)
/** "Set the controls on the page. The claim does not name them." The second sentence is a note to us, so it goes, unless it is all there is. */
const NOTE = /^(?:but |however,? )?(?:the|this|these) claims? (?:do(?:es)? not|do(?:es)?n't)\b/i
const withoutNotes = (text: string) => { const all = text.split(/(?<=[.!?])\s+(?=[A-Z])/), kept = all.filter(s => !NOTE.test(s)); return kept.length && kept.length < all.length ? kept.join(' ') : text }
/** The same for every sentence of a draft. IDs and codes have no spaces, so they stay as they are. */
const plain = <T>(value: T): T => typeof value === 'string' ? (value.includes(' ') ? forReaders(withoutNotes(value)) as T : value) : Array.isArray(value) ? value.map(plain) as T : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === 'errorText' ? v : plain(v)])) as T : value

export function guard(draftedRoutes: DraftRoutes, draftedSteps: DraftSteps, claims: Map<string, Claim>, observations: Observation[]) {
  const routes = plain(draftedRoutes), steps = plain(draftedSteps)
  const removed: Removed[] = []
  const seen = new Map(observations.map(o => [o.id, `${o.statement} ${o.detail}`]))
  const known = (id: string) => claims.get(id)?.check === null || seen.has(id)
  const quotes = (ids: string[]) => ids.flatMap(id => { const c = claims.get(id); return c ? [c.quote, c.statement, c.pageDate ?? ''] : seen.has(id) ? [seen.get(id)!] : [] })

  const holds = (where: string, text: string, ids: string[], instruction = false): boolean => {
    const good = ids.filter(known)
    const extra = good.length ? unsupportedNumbers(text, quotes(good), instruction) : []
    const reason = !good.length ? (ids.length ? 'its source did not pass' : 'no source given') : extra.length ? `number ${extra[0]} is in none of its sources` : null
    if (reason) removed.push({ where, text, reason })
    return !reason
  }
  const keep = <T extends { claimIds: string[] }>(where: string, items: T[], text: (item: T) => string, instruction = false): T[] =>
    items.filter((item, i) => holds(`${where} ${i + 1}`, text(item), item.claimIds, instruction)).map(item => ({ ...item, claimIds: item.claimIds.filter(known) }))
  const only = (ids: string[]) => ids.filter(known)

  return {
    removed,
    routes: {
      ...routes, outcomeClaimIds: only(routes.outcomeClaimIds),
      fork: routes.fork && routes.fork.options.length >= 2 && only(routes.fork.claimIds).length ? { ...routes.fork, claimIds: only(routes.fork.claimIds) } : null,
      routes: routes.routes.map(r => ({ ...r, gates: r.gates.map(x => ({ ...x, claimIds: only(x.claimIds) })).filter(x => x.claimIds.length),
        summary: holds(`summary (${r.audience})`, r.summary, r.summaryClaimIds) ? r.summary : '', summaryClaimIds: only(r.summaryClaimIds), accessClaimIds: only(r.accessClaimIds),
        eligibilityClaimIds: only(r.eligibilityClaimIds), limitClaimIds: only(r.limitClaimIds), reviewClaimIds: only(r.reviewClaimIds), costClaimIds: only(r.costClaimIds), waitStageClaimIds: only(r.waitStageClaimIds) })),
      otherRoutes: keep('other route', routes.otherRoutes, x => x.text), startEarly: keep('start early', routes.startEarly, x => x.text), clockNotes: keep('clock note', routes.clockNotes, x => x.text),
      conflicts: routes.conflicts.map(c => ({ ...c, claimIds: only(c.claimIds) })).filter(c => c.claimIds.length >= 2),
    } satisfies DraftRoutes,
    steps: {
      steps: keep('step', steps.steps, s => `${s.title}. ${s.detail} ${s.doneWhen}`, true),
      blockers: keep('blocker', steps.blockers, b => `${b.symptom}. ${b.cause} ${b.fix}`, true)
        .map(b => b.errorText && !quotes(b.claimIds).some(q => q.toLowerCase().includes(b.errorText!.toLowerCase())) ? { ...b, errorText: null } : b),
      cannotUndo: keep('cannot undo', steps.cannotUndo, x => x.text), aiRules: keep('AI rule', steps.aiRules, x => x.text),
    } satisfies DraftSteps,
  }
}
