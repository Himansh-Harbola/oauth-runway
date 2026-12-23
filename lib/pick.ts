import type { Audience, Owner, Question } from './schema.ts'
import type { GuideView, RouteView, StepView } from './view.ts'

/** The small choices a page makes in the browser. Types only from the big files, so none of their code travels with it. */

const ORDER: Audience[] = ['me', 'pilot', 'everyone']
/** How many leftover conditions stand open on the page, and how many the Markdown copy lists. */
export const ALSO = 6
export const WHO: [Audience, string][] = [['me', 'Just me'], ['pilot', 'First customers'], ['everyone', 'Anyone']]

/** The route for one audience. A guide that splits in two has some routes for both options and some for one. */
export const routeFor = (view: Pick<GuideView, 'routes'>, who: Audience, variant: string | null): RouteView | null =>
  view.routes.find(r => r.who === who && r.variant === variant) ?? view.routes.find(r => r.who === who && r.variant === null) ?? (variant === null ? view.routes.find(r => r.who === who) ?? null : null)

/** Does the split change anything for this audience? */
export const splits = (view: Pick<GuideView, 'fork' | 'routes'>, who: Audience) => !!view.fork && view.routes.some(r => r.who === who && r.variant !== null)
/** Where only a narrower audience has the choice, the wider route goes on from the option whose steps carry over: an app for everyone builds on the public one, never on the private one. */
function trackOf(view: Pick<GuideView, 'steps' | 'routes' | 'fork'>, who: Audience, variant: string | null): string | null {
  if (!view.fork || splits(view, who)) return variant
  const carried = (key: string | null) => view.steps.filter(s => s.variant === key && s.carries && ORDER.indexOf(s.who) < ORDER.indexOf(who)).length
  if (variant !== null && carried(variant)) return variant
  const best = view.fork.options.map(o => o.key).sort((a, b) => carried(b) - carried(a))[0]
  return carried(best) ? best : variant
}
const CREATES = /\b(create|register|set up|make|add)\b.*\b(app|client|connection|integration|project)\b/i, CLIENT = /\b(create|register|set up|make|add)\b.*\b(oauth|client)\b/i
/** The keys that go to Composio. A token for one workspace, or for setting things up, is a secret too, and it is not one of them. */
const copiesKeys = (s: StepView) => s.kind === 'copy_secret' && (!/\btokens?\b/i.test(s.title) || /\b(?:secrets?|client|consumer|credentials?)\b/i.test(s.title))
/**
 * The steps for one audience: its own, and the earlier ones that carry over. Where an OAuth app is created, the two Composio
 * steps go where they are needed: the address before the app exists, the keys right before the first connection, or once the app is set up when a review comes first.
 */
export function stepsFor(view: Pick<GuideView, 'steps' | 'routes' | 'composio' | 'fork'>, who: Audience, picked: string | null): StepView[] {
  const variant = trackOf(view, who, picked)
  const steps = view.steps.filter(s => (s.who === who || (s.carries && ORDER.indexOf(s.who) < ORDER.indexOf(who))) && (s.variant === null || s.variant === variant))
  if (!view.composio || !steps.length || !makesApp(view, who, variant)) return steps
  const first = (test: (s: StepView) => boolean, from = 0) => { const i = steps.findIndex((s, n) => n >= from && test(s)); return i < 0 ? null : i }
  const made = first(s => s.kind !== 'copy_secret' && CLIENT.test(s.title)) ?? first(s => (s.kind !== 'copy_secret' && CREATES.test(s.title)) || s.kind === 'api_create' || s.kind === 'prefilled_link') ?? first(s => s.kind === 'console_form' || s.kind === 'write_code') ?? 0
  const secrets = steps.map((s, n) => copiesKeys(s) ? n + 1 : 0), setUp = steps[made].who === who ? made + 1 : steps.filter(s => ORDER.indexOf(s.who) <= ORDER.indexOf(steps[made].who)).length
  const connect = first(s => s.kind === 'test_connection' || s.kind === 'customer_admin', made + 1), review = first(s => s.kind === 'submit_review' || s.kind === 'provider_review', made + 1), ready = Math.max(made + 1, ...(secrets.some(Boolean) ? secrets : [setUp]))
  // Reviewers and the first users need a working connection, so the keys never wait for the approval, unless the keys themselves do.
  // Whatever stands first, nobody can connect before Composio has the keys.
  const keys = connect !== null ? Math.min(connect, review === null || connect < review ? connect : ready) : ready
  const [address, handOver] = view.composio
  // Keys copied for a wider audience are not the ones the developer tested with.
  const newer = steps.slice(0, keys).findLast(copiesKeys), tested = !!newer && newer.who !== 'me' && view.steps.some(s => s.who === 'me' && s.kind === 'test_connection' && (s.variant === null || s.variant === variant))
  // One audience may have a step that copies the keys while another has none: the sentence belongs to the list on the screen, not to the whole guide.
  const told = steps.slice(0, keys).some(copiesKeys), detail = `${told ? '' : handOver.copyFirst ?? ''}${handOver.detail}`
  const give = { ...handOver, detail: tested ? `If you connected your own account before, put these keys in place of the ones you used then. ${detail}` : detail }
  // Some providers hand out test keys first and the real ones after the review. The second pair has to follow the first.
  const again = steps.findLastIndex((s, n) => n >= keys && copiesKeys(s)) + 1, rest = steps.slice(keys)
  if (again) rest.splice(again - keys, 0, { ...give, key: `${give.key}-new`, who: steps[again - 1].who, title: give.title.replace('Give the', 'Give the new'), detail: `These replace the keys you tested with. ${handOver.detail}` })
  return [...steps.slice(0, made), { ...address, who: steps[made].who }, ...steps.slice(made, keys), { ...give, who: steps[keys - 1].who }, ...rest]
}
/** Some providers want no OAuth app for your own account, only a key or a private app. */
function makesApp(view: Pick<GuideView, 'routes'>, who: Audience, variant: string | null): boolean {
  const upTo = view.routes.filter(r => ORDER.indexOf(r.who) <= ORDER.indexOf(who) && (r.variant === null || r.variant === variant))
  return upTo.some(r => r.usesRedirect) || !view.routes.some(r => r.usesRedirect)
}

/** Which of the three choices, and which option of a split, a shared address asks for. */
export function pickFrom(view: Pick<GuideView, 'fork' | 'routes'>, query: { who?: string; path?: string }): { who: Audience; variant: string | null } {
  const variant = view.fork ? view.fork.options.find(o => o.key === query.path)?.key ?? view.fork.options[0].key : null
  return { who: ORDER.find(a => a === query.who) ?? 'everyone', variant }
}
export const reaches = (line: Audience | 'all', who: Audience) => line === 'all' || ORDER.indexOf(line) <= ORDER.indexOf(who)

/** Short headings for the questions we ask of every provider, in reading order. */
/** For the middle of a line. Only plain opening words lose their capital, so "API access" and "TikTok's app" keep theirs. */
export const lowerStart = (text: string) => text.replace(/^(?:The|An?|You|Your|Each|Every|All|Its?|This|These|Both|Any|There|They|At|One|No|When|Whether|Who|How|What|If|In|On|For)\b/, w => w.toLowerCase())

export const HEADINGS: Record<Question, string> = {
  auth_type: 'How users connect', create_app: 'Creating the app', prerequisites: 'What you need first', agent_access: 'What an agent can create by itself', redirect_rules: 'Redirect addresses', scopes: 'Permissions',
  pre_review_access: 'Who can connect before a review', limits_before_review: 'Limits before a review', review_trigger: 'What makes a review necessary', eligibility: 'Who may apply', review_steps: 'What the review asks for', review_time: 'How long it takes',
  rejection_reasons: 'Why apps are turned away', cost: 'What it costs', irreversible: 'Choices that cannot be undone', ai_rules: 'Rules for AI products', common_errors: 'Errors', token_lifetime: 'How long a connection lasts', rate_limits: 'Request limits', renewal: 'Repeat checks',
}

/** "20 steps. Your agent does 3 alone and prepares 10 for you to finish. 5 need you and 2 need Slack." The first thing a reader wants to know after the time. */
export function whoActs(steps: { owner: Owner }[], name: string): string {
  const n = (o: Owner) => steps.filter(s => s.owner === o).length, needs = (k: number, whom: string) => k ? [`${k} ${k === 1 ? 'needs' : 'need'} ${whom}`] : []
  const agent = [n('agent') ? `does ${n('agent')} alone` : '', n('agent_prepares') ? `prepares ${n('agent_prepares')} for you to finish` : ''].filter(Boolean).join(' and ')
  const rest = [...needs(n('you'), 'you'), ...needs(n('customer'), 'your customer'), ...needs(n('provider'), name)], last = rest.pop()
  return [`${steps.length} ${steps.length === 1 ? 'step' : 'steps'}.`, agent && `Your agent ${agent}.`, last && `${rest.length ? `${rest.join(', ')} and ` : ''}${last}.`].filter(Boolean).join(' ')
}
