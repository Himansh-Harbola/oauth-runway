import { conflictPairs } from '../compute.ts'
import { guard, NO_STEPS, type Removed } from '../guard.ts'
import { MORE_CARE, routeCare, routesPrompt, stepsPrompt, type Facts } from '../prompts.ts'
import { repair, withoutIds } from '../repair.ts'
import { AUDIENCES, DraftRoutes, DraftSteps, type Outcome } from '../schema.ts'
import { ask, canThink, type Run } from './context.ts'

/** Writes the guide in two calls: which route applies to whom, then the steps for exactly those routes. */
export type Written = { routes: DraftRoutes; steps: DraftSteps | null; removed: Removed[] }

const known = (facts: Facts) => new Map(facts.claims.map(c => [c.id, c]))

/** `more`: what is added to the question when it is asked a second time. */
export async function writeRoutes(run: Run, facts: Facts, more = ''): Promise<DraftRoutes | null> {
  if (!canThink(run) || !facts.claims.length) return null
  const answer = repair(DraftRoutes, withoutIds(await ask(run, { stage: 'routes', prompt: routesPrompt(run.subject.name, facts, conflictPairs(facts.claims)) + (run.models[0]?.small ? routeCare(facts.claims) : '') + more, schema: DraftRoutes, timeoutMs: 75_000 })))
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
/** "Start building your private app" is no step for a customer whose list makes an app of its own. */
const PRIVATE = /\b(?:private|internal|personal)\b[^.]{0,30}\b(?:apps?|applications?|integrations?|tokens?|keys?)\b/i
export function mineAlone(routes: DraftRoutes, steps: DraftSteps['steps']): Set<DraftSteps['steps'][number]> {
  const wider = routes.routes.filter(r => r.audience !== 'me' && r.exists !== 'no'), apart = wider.length > 0 && !wider.some(r => /\bprivate\b/i.test(r.providerName)) && steps.some(s => s.audience !== 'me' && MAKING.includes(s.kind))
  return new Set(apart ? steps.filter(s => s.audience === 'me' && (MAKING.includes(s.kind) || s.kind === 'copy_secret') && PRIVATE.test(`${s.title}. ${s.detail}`)) : [])
}
export function fromTheStart(routes: DraftRoutes, steps: DraftSteps['steps']): DraftSteps['steps'] {
  const mine = mineAlone(routes, steps)
  let list = steps.map(s => mine.has(s) ? { ...s, carriesOver: false } : s)
  const kept = new Set(list.filter((_, i) => mine.has(steps[i])))
  for (const audience of ['pilot', 'everyone'] as const) {
    if (!routes.routes.some(r => r.audience === audience && r.exists !== 'no')) continue
    const seen = (s: DraftSteps['steps'][number]) => s.audience === audience || (AUDIENCES.indexOf(s.audience) < AUDIENCES.indexOf(audience) && s.carriesOver), own = list.filter(seen), end = own.findIndex(s => s.kind === 'submit_review' || s.kind === 'provider_review')
    if (own.length && (end < 0 ? own : own.slice(0, end)).some(s => MAKING.includes(s.kind))) continue
    list = list.map(s => s.audience === 'me' && START.includes(s.kind) && !kept.has(s) ? { ...s, carriesOver: true } : s)
  }
  return list
}
/** The wait carries over to a wider audience and the submission before it does not: that list would wait first and hand in afterwards. The wider list gets a wait of its own, after its own submission. */
export function waitAfterSubmit(steps: DraftSteps['steps']): DraftSteps['steps'] {
  let list = steps
  for (const wait of steps.filter(s => s.kind === 'provider_review' && s.carriesOver)) {
    const same = (s: typeof wait) => s.variant === null || wait.variant === null || s.variant === wait.variant, own = steps.filter(s => s.audience === wait.audience && same(s)), sent = own.slice(0, own.indexOf(wait)).findLast(s => s.kind === 'submit_review')
    if (!sent || sent.carriesOver) continue
    const wider = AUDIENCES.slice(AUDIENCES.indexOf(wait.audience) + 1).filter(a => list.some(s => s.audience === a && s.kind === 'submit_review' && same(s)))
    for (const audience of wider) {
      const at = list.findLastIndex(s => s.audience === audience && s.kind === 'submit_review' && same(s))
      if (list.slice(at).some(s => s.audience === audience && s.kind === 'provider_review' && same(s))) continue
      list = [...list.slice(0, at + 1), { ...wait, audience, carriesOver: false }, ...list.slice(at + 1)]
    }
    if (wider.length) list = list.map(s => s === wait ? { ...s, carriesOver: false } : s)
  }
  return list
}
/** "Apps that act for others must use OAuth" is no rule for AI. The reader who asks what an AI product may do gets only what the pages say about that. */
const aboutAi = (rules: DraftSteps['aiRules'], facts: Facts) => { const claims = known(facts); return rules.filter(r => r.claimIds.some(id => claims.get(id)?.question === 'ai_rules')) }

export async function writeSteps(run: Run, facts: Facts, routes: DraftRoutes, outcome: Outcome): Promise<Written> {
  const small = !!run.models[0]?.small
  const answer = outcome === 'own_app' && routes.routes.length ? repair(DraftSteps, withoutIds(await ask(run, { stage: 'steps', prompt: stepsPrompt(run.subject.name, facts, routes) + (small ? MORE_CARE : ''), schema: DraftSteps, timeoutMs: 120_000 }))) : null
  const written = answer?.data?.steps.length ? answer.data : null
  const checked = guard(routes, written ?? NO_STEPS, known(facts), facts.observations), keys = new Set(checked.routes.fork?.options.map(o => o.key))
  return { routes: checked.routes, removed: checked.removed, steps: written ? { ...checked.steps, aiRules: aboutAi(checked.steps.aiRules, facts), steps: (small ? waitAfterSubmit(fromTheStart(checked.routes, forPilots(checked.routes, checked.steps.steps))) : checked.steps.steps).map(s => ({ ...s, variant: s.variant && keys.has(s.variant) ? s.variant : null })) } : null }
}
