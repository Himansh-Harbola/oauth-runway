import { capOf, firm, gatesOf, leftAlone, levelOf, signLine, waitOf, workOf, type Facts, type Searched, type Timed } from './levels.ts'
import { comparable } from './normalize.ts'
import { AUDIENCES, type Claim, type Computed, type DraftRoute, type DraftRoutes, type DraftSteps, type Guide, type Observation, type Outcome, type Question } from './schema.ts'
import type { Removed } from './guard.ts'
import { ofOtherProducts } from './products.ts'

/** From checked facts and a checked draft to the numbers and words on the page. */

export type Hint = { outcome: Outcome; basis: 'catalog' | 'families' | 'probe' }

/** How this provider lets other accounts connect. The model proposes; a checked fact or the catalog settles it. */
export function outcomeOf(draft: Pick<DraftRoutes, 'outcome' | 'outcomeClaimIds'> | null, claims: Claim[], hint: Hint | null): Pick<Guide, 'outcome' | 'outcomeBasis' | 'outcomeClaimIds'> {
  const proven = claims.filter(firm), cited = proven.filter(c => draft?.outcomeClaimIds.includes(c.id) && c.question === 'auth_type')
  const makesApp = proven.filter(c => c.question === 'create_app' || (c.question === 'auth_type' && draft?.outcome === 'own_app' && draft.outcomeClaimIds.includes(c.id)))
    .filter(c => /oauth/i.test(`${c.statement} ${c.quote} ${c.appliesTo}`))
  const result = (outcome: Outcome, outcomeBasis: Guide['outcomeBasis'], from: Claim[] = []) => ({ outcome, outcomeBasis, outcomeClaimIds: from.map(c => c.id).slice(0, 6) })
  if (makesApp.length) return result('own_app', 'claims', makesApp)
  // A page that mentions API keys does not cancel the OAuth that Composio's catalog already uses. Only a denial does.
  const contradicts = hint?.outcome === 'own_app' && (draft?.outcome === 'api_key_only' || draft?.outcome === 'server_to_server') && !cited.some(c => c.polarity === 'denies')
  if (draft && draft.outcome !== 'own_app' && draft.outcome !== 'not_found' && cited.length && !contradicts) return result(draft.outcome, 'claims', cited)
  if (hint) return result(hint.outcome, hint.basis)
  return result('own_app', 'default')
}

const FAMILY: Record<string, number> = { minute: 1 / 1440, hour: 1 / 24, day: 1, business_day: 7 / 5, week: 7, month: 30.4, year: 365 }
const sameThing = (a: string, b: string) => { const x = comparable(a), y = comparable(b); return x === y || x.includes(y) || y.includes(x) }

/** Two facts about the same thing that cannot both be the whole story. The writer has to say which it is: a conflict, or two stages. */
export function conflictPairs(claims: Claim[]): { topic: string; claimIds: [string, string] }[] {
  const out: { topic: string; claimIds: [string, string] }[] = []
  for (const [i, a] of claims.entries()) for (const b of claims.slice(i + 1)) {
    if (a.question !== b.question || leftAlone(a) !== leftAlone(b) || !(a.audience === b.audience || a.audience === 'all' || b.audience === 'all') || !sameThing(a.appliesTo, b.appliesTo) || (a.product && b.product && !sameThing(a.product, b.product))) continue
    const p = a.quantity, q = b.quantity
    const measured = p && q && (p.per ?? '') === (q.per ?? '') && (p.unit in FAMILY ? q.unit in FAMILY : p.unit === q.unit)
    const size = (n: number | null, unit: string) => n === null ? null : Math.round(n * (FAMILY[unit] ?? 1) * 100)
    const differ = measured && (size(p.max, p.unit) !== size(q.max, q.unit) || size(p.min, p.unit) !== size(q.min, q.unit))
    const opposed = a.polarity !== b.polarity && ['review_trigger', 'pre_review_access', 'eligibility', 'cost'].includes(a.question)
    if (differ || opposed) out.push({ topic: a.question, claimIds: [a.id, b.id] })
  }
  return out.slice(0, 12)
}

export function compute({ routes, steps }: { routes: DraftRoutes; steps: DraftSteps | null }, claims: Claim[], observations: Observation[], searched: Searched, removed: Removed[], timed?: Timed, /** What the provider is called, which tells none of its products from another. */ maker = ''): Computed {
  const all = new Map(claims.map(c => [c.id, c])), aside = new Set(routes.otherRoutes.flatMap(o => o.claimIds)), order = AUDIENCES as readonly string[]
  const citedBy = (r: DraftRoute) => [...r.accessClaimIds, ...r.reviewClaimIds, ...r.limitClaimIds, ...r.eligibilityClaimIds, ...r.waitStageClaimIds, ...r.summaryClaimIds]
  const handled = [...routes.conflicts.map(c => c.claimIds), ...routes.routes.map(r => r.waitStageClaimIds)]
  const missed = conflictPairs(claims).filter(p => !handled.some(ids => p.claimIds.every(id => ids.includes(id))))
  const about = (question: Question) => claims.filter(c => c.question === question && c.check === null).map(c => c.id)
  const made = routes.routes.map(drafted => {
    // "This audience has no route of its own" is a claim like any other: without a source it is not believed.
    const route = drafted.exists === 'no' && !drafted.summaryClaimIds.length ? { ...drafted, exists: 'unclear' as const } : drafted
    const isWider = (other: { audience: DraftRoute['audience']; variant: string | null }) => order.indexOf(other.audience) > order.indexOf(route.audience) || (other.audience === route.audience && other.variant !== route.variant)
    const facts: Facts = { claims: all, observations, aside, other: ofOtherProducts(maker, claims, citedBy(route)), sameRoute: routes.routes.filter(r => r.providerName === route.providerName && r.variant === route.variant && isWider(r)).map(r => r.audience), elsewhere: new Set([...routes.routes.filter(isWider).flatMap(citedBy), ...(steps?.steps ?? []).filter(isWider).flatMap(s => s.claimIds)]) }
    const { level, because, notTested } = levelOf(route, facts, searched), work = workOf(route, routes.routes, timed)
    const waiting = (steps?.steps ?? []).filter(s => s.kind === 'provider_review' && (s.audience === route.audience || (s.carriesOver && order.indexOf(s.audience) < order.indexOf(route.audience))) && (s.variant === null || s.variant === route.variant))
    const wait = waitOf(route, level, facts, waiting.length, waiting.flatMap(s => s.claimIds))
    return { audience: route.audience, variant: route.variant, level, because, notTested, cap: capOf(route, facts), gates: gatesOf(route, facts), work, wait, signLine: signLine(route, level, work, wait, facts) }
  })
  return {
    routes: made, ...(timed && { timed }),
    conflicts: [...routes.conflicts.map(c => ({ ...c, by: 'writer' as const })), ...missed.map(c => ({ ...c, by: 'code' as const }))],
    alwaysShown: { aiRules: about('ai_rules'), cannotUndo: about('irreversible'), timing: about('review_time').filter(id => !made.some(r => r.wait.stages.some(s => s.claimId === id))) },
    removed,
  }
}
