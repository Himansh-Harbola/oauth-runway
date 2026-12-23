import { conflictPairs } from '../compute.ts'
import { guard, NO_STEPS, type Removed } from '../guard.ts'
import { MORE_CARE, routesPrompt, stepsPrompt, type Facts } from '../prompts.ts'
import { repair } from '../repair.ts'
import { AUDIENCES, DraftRoutes, DraftSteps, type Outcome } from '../schema.ts'
import { ask, canThink, type Run } from './context.ts'

/** Writes the guide in two calls: which route applies to whom, then the steps for exactly those routes. */
export type Written = { routes: DraftRoutes; steps: DraftSteps | null; removed: Removed[] }

const known = (facts: Facts) => new Map(facts.claims.map(c => [c.id, c]))

export async function writeRoutes(run: Run, facts: Facts): Promise<DraftRoutes | null> {
  if (!canThink(run) || !facts.claims.length) return null
  const answer = repair(DraftRoutes, await ask(run, { stage: 'routes', prompt: routesPrompt(run.subject.name, facts, conflictPairs(facts.claims)), schema: DraftRoutes, timeoutMs: 75_000 }))
  if (!answer.data) return null
  for (const d of answer.dropped) run.coverage.skipped.push(`dropped from the draft: ${d}`)
  const { routes } = guard(answer.data, NO_STEPS, known(facts), facts.observations)
  const keys = new Set(routes.fork?.options.map(o => o.key)), seen = new Set<string>()
  // One route per audience and option; an option the fork does not offer is dropped.
  return { ...routes, routes: routes.routes.map(r => ({ ...r, variant: r.variant && keys.has(r.variant) ? r.variant : null })).filter(r => { const k = `${r.audience}/${r.variant}`; return !seen.has(k) && !!seen.add(k) }) }
}

/** Where the first customers already need the review, handing in the app is their step too. Small models write it once, for everyone, and leave the pilot's list without it. */
export function forPilots(routes: DraftRoutes, steps: DraftSteps['steps']): DraftSteps['steps'] {
  const first = routes.routes.filter(r => r.audience === 'pilot'), same = first.length > 0 && first.every(r => r.exists !== 'no' && r.review === 'needed_before_outside_users') && routes.routes.some(r => r.audience === 'everyone' && r.review === 'needed_before_outside_users')
  return same && !steps.some(s => s.kind === 'submit_review' && s.audience !== 'everyone') ? steps.map(s => s.audience === 'everyone' ? { ...s, audience: 'pilot' as const, carriesOver: true } : s) : steps
}
/** A list that hands in an app has to say how the app is made. If a small model kept those steps for the developer alone, the others get them too. */
const MAKING = ['api_create', 'console_form', 'prefilled_link'], START = ['account_signup', ...MAKING, 'copy_secret']
export function fromTheStart(routes: DraftRoutes, steps: DraftSteps['steps']): DraftSteps['steps'] {
  let list = steps
  for (const audience of ['pilot', 'everyone'] as const) {
    if (!routes.routes.some(r => r.audience === audience && r.exists !== 'no')) continue
    const seen = (s: DraftSteps['steps'][number]) => s.audience === audience || (AUDIENCES.indexOf(s.audience) < AUDIENCES.indexOf(audience) && s.carriesOver), own = list.filter(seen), end = own.findIndex(s => s.kind === 'submit_review' || s.kind === 'provider_review')
    if (own.length && (end < 0 ? own : own.slice(0, end)).some(s => MAKING.includes(s.kind))) continue
    list = list.map(s => s.audience === 'me' && START.includes(s.kind) ? { ...s, carriesOver: true } : s)
  }
  return list
}
/** "Apps that act for others must use OAuth" is no rule for AI. The reader who asks what an AI product may do gets only what the pages say about that. */
const aboutAi = (rules: DraftSteps['aiRules'], facts: Facts) => { const claims = known(facts); return rules.filter(r => r.claimIds.some(id => claims.get(id)?.question === 'ai_rules')) }

export async function writeSteps(run: Run, facts: Facts, routes: DraftRoutes, outcome: Outcome): Promise<Written> {
  const small = !!run.models[0]?.small
  const answer = outcome === 'own_app' && routes.routes.length ? repair(DraftSteps, await ask(run, { stage: 'steps', prompt: stepsPrompt(run.subject.name, facts, routes) + (small ? MORE_CARE : ''), schema: DraftSteps, timeoutMs: 120_000 })) : null
  const written = answer?.data?.steps.length ? answer.data : null
  const checked = guard(routes, written ?? NO_STEPS, known(facts), facts.observations), keys = new Set(checked.routes.fork?.options.map(o => o.key))
  return { routes: checked.routes, removed: checked.removed, steps: written ? { ...checked.steps, aiRules: aboutAi(checked.steps.aiRules, facts), steps: (small ? fromTheStart(checked.routes, forPilots(checked.routes, checked.steps.steps)) : checked.steps.steps).map(s => ({ ...s, variant: s.variant && keys.has(s.variant) ? s.variant : null })) } : null }
}
