import { namesItsProduct } from './products.ts'
import { AUDIENCES, WORK_MINUTES, type Audience, type Claim, type Coverage, type DraftRoute, type Gate, type Level, type Observation, type Question, type SourceKind, type WorkItem } from './schema.ts'

/** Difficulty, waits and work. Computed here from checked facts, never by a model. */

/** Only the provider speaking about its own rules can decide a level, a wait or a limit. */
const DECIDING: SourceKind[] = ['official', 'official_unconfirmed']
const YEAR = 366 * 86_400_000

/** A docs page whose own copyright line stopped years ago. It can still be right, but it is no match for a page that is kept up. */
export const leftAlone = (claim: Claim) => DECIDING.includes(claim.sourceKind) && claim.sourceDate !== null && Date.parse(claim.fetchedAt) - Date.parse(claim.sourceDate) > 2 * YEAR

/** Docs and policy pages. Nothing less can set a wait or say how a provider works. */
export const firm = (claim: Claim) => claim.check === null && DECIDING.includes(claim.sourceKind)

/** A provider's own blog counts while it is news. After a year it may describe rules that are gone. */
export function decides(claim: Claim): boolean {
  if (firm(claim)) return true
  const written = claim.check === null && claim.sourceKind === 'official_blog' && claim.sourceDate ? Date.parse(claim.sourceDate) : NaN
  return Date.parse(claim.fetchedAt) - written < YEAR
}

/**
 * `aside`: facts the writer filed under other routes. They describe something else, so they never prove that a route is open.
 * `elsewhere`: facts used in the route or steps of a wider audience, or by another option for the same one. They have found their place.
 * `sameRoute`: wider audiences that go through the very same route, so its entry conditions hold here too, whomever the page had in mind.
 */
export type Facts = { claims: Map<string, Claim>; observations: Observation[]; aside?: Set<string>; elsewhere?: Set<string>; sameRoute?: Audience[]; /** Facts about another product of the same provider. */ other?: Set<string> }

const rank = (a: Audience) => AUDIENCES.indexOf(a)
/** If outsiders can connect without a review, so can you. If the first customers need a review, everyone does. */
export function covers(claim: Audience | 'all', route: Audience, direction: 'access' | 'demand' | 'exact'): boolean {
  if (claim === 'all' || claim === route) return true
  if (direction === 'exact') return false
  return direction === 'access' ? rank(claim) > rank(route) : rank(claim) < rank(route)
}

export type Cap = { max: number; unit: string; claimId: string }
const PAST = /\b(?:past|over|above|beyond|more than|greater than|exceed(?:s|ed|ing)?|surpass(?:es|ed|ing)?)\s+(?:\p{L}+\s+){0,2}?(\d[\d,]*)\b/iu, CROWD = /\b(user|account|install|connection|workspace|server|customer|store|merchant|member)s?\b/i
/** "Verification is required to scale past 100 servers": up to that number nobody asks for one. */
function threshold(c: Claim): Cap | null {
  const n = c.question === 'review_trigger' && c.polarity === 'asserts' ? c.statement.match(PAST) : null, unit = n && c.statement.match(CROWD)
  return n && unit ? { max: Number(n[1].replace(/,/g, '')), unit: unit[1].toLowerCase(), claimId: c.id } : null
}
/** What an approved app has to do after a change says nothing about who needs the first approval. */
const LATER = /\b(?:edit|chang|updat|modif)\w*[^.]*\bagain\b|\bagain\b[^.]*\b(?:edit|chang|updat|modif)\w*|\b(?:edit|chang|updat|modif)\w*\b[^.]{0,40}\b(?:published|approved|live|listed|existing)\b/i
const AGAIN = /\bre-?(?:authori[sz]|approv|enabl|review|submi|verif)\w+/gi
const afterwards = (c: Claim) => c.question === 'review_trigger' && (/\b(?:already (?:approved|reviewed|listed|published|verified|installed)|new versions?|updates?|updated|changes? to|re-?review|re-?submi\w+|re-?verif\w+)\b/i.test(c.appliesTo)
  // "Editing critical fields means going through the approval again." Filed under everyone, it stands in nobody else's way.
  || (c.audience !== 'everyone' && LATER.test(c.statement))
  // "When its scopes change, the app must be re-authorized", and not a word about a first time.
  || (c.statement.search(AGAIN) >= 0 && !/\b(?:approv|review|verif|certif)\w*/i.test(c.statement.replace(AGAIN, ''))))
/** "We may change the requirements at any time" is in every set of terms and asks for nothing. */
const RESERVES = /\b(?:may|can|reserves? the right to)\b[^.]{0,80}\b(?:modify|amend|change|update|revise)\b[^.]{0,220}\b(?:any ?time|sole discretion|without (?:prior )?notice)\b/i
const reserves = (c: Claim) => c.statement.split(/(?<=[.!?])\s+/).every(s => RESERVES.test(s))
/** "Upon our request, you will give us a demo account to review your integration" is a duty for later. Nobody waits for it. "Access is available upon request" is a gate and stays one. */
const onRequest = (c: Claim) => c.question === 'review_trigger' && /\b(?:up)?on (?:(?:our|their|its|\p{L}+['’]s) )?(?:reasonable |written )?request\b/iu.test(c.statement)
  && /\b(?:you|developers?|partners?) (?:must|will|shall|should|agree to|need to|are required to)\b[^.]{0,30}\b(?:provide|give|supply|send|certify|show|demonstrate|share|grant|allow|let)\b/iu.test(c.statement) && !/\b(?:before|until|unless|prior to)\b/i.test(c.statement)
/** A company's own administrator saying yes is a gate at that company, not a review by the provider. */
const byAdmin = (c: Claim) => c.question !== 'review_steps' && c.question !== 'review_time' && !/\b(?:review|verif)\w*/i.test(c.statement)
  && /\b(?:admin\w*|(?:workspace|organi[sz]ation|account|team|company) owners?)\b[^.]{0,60}\bapprov\w*|\b(?:approv|enabl|authori[sz])\w*\b[^.]{0,30}\b(?:by|from)\b[^.]{0,40}\badmin\w*/i.test(c.statement)

/** "Your app is automatically authorized when you create it" stands under who needs a review, and says that nobody looks. */
const byItself = (c: Claim) => c.question === 'review_trigger' && /\b(?:is|are|gets?) automatically (?:authori[sz]ed|approved|published|enabled|activated)\b/i.test(c.statement) && !/\b(?:not|only|unless|may|might|if|already|new versions?)\b/i.test(c.statement)
/** "Nobody else can authorize it until the privacy policy address is filled in" asks for a field on a form, not for a review. */
const onlyFields = (c: Claim) => c.question === 'pre_review_access' && !/\b(?:approv|review|verif|certif|audit|permission|partner|agreement|pending|reject)/i.test(c.statement)
  && /\b(?:if|until|unless|before|without|once)\b[^.]{0,120}\b(?:urls?|links?|fields?|polic(?:y|ies)|terms|e-?mail|logo|icon|domain)\b/i.test(c.statement)
/** "Access requires approval", which a reader files under what has to exist first. It counts only where the writer cites it for the review. */
const APPROVAL = /\b(?:requires?|needs?|must|subject to|only after|until|without)\b[^.]{0,80}\b(?:approv\w*|review(?:ed)?|certif\w*)\b|\b(?:approval|review|certification)\b[^.]{0,60}\b(?:is|are) (?:required|needed|necessary|mandatory)\b/i
const asksApproval = (c: Claim) => (c.question === 'prerequisites' || c.question === 'create_app') && c.polarity === 'asserts' && !byAdmin(c) && !reserves(c) && APPROVAL.test(c.statement)

/** "Where many different users need to authenticate": the page has other people's accounts in mind. */
const OTHER_PEOPLE = /\b(?:3rd|third)[- ]part(?:y|ies)\b|\b(?:other|outside|external|additional|many|multiple|different|any|your)\s(?:\p{L}+\s){0,2}?(?:users?|people|accounts?|customers?|clients?|workspaces?|organi[sz]ations?|companies|teams?|merchants?|stores?|members?)\b|\bcustomers?\b|\banyone\b/iu
const speaksOfOthers = (c: Claim) => c.polarity === 'asserts' && c.audience !== 'me' && OTHER_PEOPLE.test(c.quote)

const REVIEW: Question[] = ['review_trigger', 'review_steps', 'review_time']
/** Says people can connect with no review. */
const opens = (c: Claim) => (c.question === 'pre_review_access' && c.access === 'before_review') || c.question === 'limits_before_review' || (c.question === 'review_trigger' && c.polarity === 'denies') || byItself(c) || !!threshold(c)
/** Says a review stands in the way of this audience. */
const holdsBack = (c: Claim, audience: Audience) => !afterwards(c) && !reserves(c) && !onRequest(c) && !byAdmin(c) && !byItself(c) && !onlyFields(c) && (audience === 'everyone' || !threshold(c)) && ((REVIEW.includes(c.question) && c.polarity === 'asserts') || (c.question === 'pre_review_access' && (c.access === 'after_review' || c.access === 'closed')))
const demands = (c: Claim, audience: Audience) => holdsBack(c, audience) || (c.question === 'eligibility' && c.polarity === 'asserts')

const PEOPLE = ['user', 'workspace', 'install', 'connection']
const HEADS = /(?<![\d.,]|at least |minimum of |more than )(\d[\d,]*)\+? (?:\p{L}+ ){0,2}?(user|account|install|connection|workspace)s?\b/giu
/** "Once 50 users link, you have two weeks" limits people as much as "up to 500 users" does, though its figure is two weeks. */
function headcounts(c: Claim): Cap[] {
  const past = threshold(c)
  if (past) return [past]
  // "Not reviewed until at least 50 users" is a floor, not a cap.
  if (c.quantity && PEOPLE.includes(c.quantity.unit)) return c.quantity.max ? [{ max: c.quantity.max, unit: c.quantity.unit, claimId: c.id }] : []
  if (c.question !== 'limits_before_review') return []
  return [...c.quote.replace(/[*_`]/g, '').matchAll(HEADS)].map(m => ({ max: Number(m[1].replace(/,/g, '')), unit: m[2].toLowerCase() === 'account' ? 'user' : m[2].toLowerCase(), claimId: c.id })).filter(n => n.max > 0)
}

/** How many outsiders can connect before a review, when the provider gives a number. The smallest cap is the one that bites. */
export function capOf(route: DraftRoute, facts: Facts): Cap | null {
  if (route.limitKind !== 'users') return null
  const cited = [...new Set([...route.limitClaimIds, ...route.accessClaimIds])].map(id => facts.claims.get(id)).filter((c): c is Claim => !!c && decides(c) && c.audience !== 'me' && !facts.aside?.has(c.id))
  return cited.flatMap(headcounts).sort((a, b) => a.max - b.max)[0] ?? null
}
export const capWords = (cap: Cap) => `${cap.max.toLocaleString('en')} ${unitName(cap.unit, cap.max)}`

export type Searched = Pick<Coverage, 'createAppSourced' | 'reviewSearchSucceeded' | 'unreadReviewPage'>
export function levelOf(route: DraftRoute, facts: Facts, coverage: Searched): { level: Level; because: string[]; notTested: string | null } {
  const { level, because } = decide(route, facts, coverage)
  // A verdict that rests only on something we tried says what we did not try.
  const tried = facts.observations.filter(o => because.includes(o.id))
  return { level, because, notTested: tried.length && tried.length === because.length ? tried.map(o => o.notTested).filter(Boolean).join(' ') || null : null }
}

function decide(route: DraftRoute, facts: Facts, coverage: Searched): { level: Level; because: string[] } {
  const aside = facts.aside ?? new Set<string>(), outside = route.audience !== 'me'
  const cited = [...new Set([...route.accessClaimIds, ...route.reviewClaimIds, ...route.limitClaimIds, ...route.eligibilityClaimIds, ...route.waitStageClaimIds])]
    .map(id => facts.claims.get(id)).filter((c): c is Claim => !!c && decides(c))
  // "Review is not required" explains why a listing is optional and still holds for the route itself; who may connect to another product does not.
  const access = cited.filter(c => (!aside.has(c.id) || c.polarity === 'denies') && opens(c) && covers(c.audience, route.audience, 'access')), demand = cited.filter(c => demands(c, route.audience) && covers(c.audience, route.audience, 'demand'))
  const give = (level: Level, from: Claim[], tried: Observation[] = []) => ({ level, because: [...tried.map(o => o.id), ...from.map(c => c.id)] })

  // Facts that say a review stands before this audience and that nobody explained away. One word from the writer must not hide them.
  const gates = new Set(route.gates.flatMap(g => g.claimIds))
  const blocking = [...facts.claims.values()].filter(c => decides(c) && holdsBack(c, route.audience) && covers(c.audience, route.audience, 'demand') && (!aside.has(c.id) || cited.includes(c)) && !gates.has(c.id))
  // How a review works does not say who needs one, so only triggers and access rules can block an open route.
  const unplaced = blocking.filter(c => c.question !== 'review_steps' && c.question !== 'review_time' && (!facts.elsewhere?.has(c.id) || cited.includes(c)))

  if (route.creation === 'company_or_partner_only' || route.creation === 'closed') {
    const shut = cited.filter(c => demands(c, route.audience) && (c.question === 'eligibility' || c.access === 'closed') && [route.audience, ...(facts.sameRoute ?? [])].some(a => covers(c.audience, a, 'demand')))
    if (shut.length) return give('gated', shut)
  }
  if (route.review === 'needed_before_outside_users') {
    const asked = demand.length ? demand : cited.filter(c => route.reviewClaimIds.includes(c.id) && asksApproval(c) && covers(c.audience, route.audience, 'demand'))
    if (asked.length) return give('review_first', asked)
    // "Apps must be reviewed before others use them" is often filed under everyone. The writer says it holds for the first customers too, and no fact lets them in earlier: "no review found" would be wrong.
    const earlier = [...facts.claims.values()].some(c => decides(c) && !aside.has(c.id) && c.audience !== 'me' && opens(c) && covers(c.audience, route.audience, 'access'))
    const rule = outside && !earlier ? cited.filter(c => route.reviewClaimIds.includes(c.id) && c.question === 'review_trigger' && holdsBack(c, route.audience)) : []
    if (rule.length) return give('review_first', rule)
  }
  // The writer wonders whether some other way avoids the review. Every fact cited for this way asks for one, so plan for it.
  const asks = demand.filter(c => c.question === 'review_trigger' && c.polarity === 'asserts' && route.reviewClaimIds.includes(c.id))
  if (route.review === 'unclear' && route.exists === 'yes' && outside && asks.length && !access.length) return give('review_first', demand)
  const lifts = route.review === 'needed_above_cap' || route.review === 'optional_lifts_limit'
  // Past a cap the review comes first, so a cap never carries "anyone". A test environment holds no real accounts at all.
  if (lifts && ((route.audience === 'everyone' && route.limitKind === 'users') || (outside && route.limitKind === 'environment'))) {
    const why = [...new Set([...demand, ...cited.filter(c => c.question === 'limits_before_review' || c.question === 'pre_review_access')])]
    if (why.length) return give('review_first', why)
  }
  if (lifts && route.limitKind !== 'none') { const why = access.filter(c => c.question !== 'review_trigger' || threshold(c)); if (why.length) return give('limited', why) }
  // A machine answers in minutes. With a wait of a day or more in its own sources, "automatic" is a slip of the writer's.
  const slow = cited.some(c => c.question === 'review_time' && !!c.quantity && (DAYS[c.quantity.unit] ?? 0) * (c.quantity.max ?? c.quantity.min ?? 0) >= 1)
  if (route.review === 'automatic' && !slow && unplaced.every(c => cited.includes(c))) { const why = cited.filter(c => (c.question === 'review_trigger' || c.question === 'review_time') && covers(c.audience, route.audience, 'demand')); if (why.length) return give('self_serve', why) }
  if ((route.review === 'not_needed' || route.review === 'unclear') && !unplaced.length) {
    // "Up to 10 outside users before review" also proves that the developer can connect without one, but only if it counts people.
    const open = route.review === 'not_needed' ? access.filter(c => c.question !== 'limits_before_review' || (c.audience !== 'all' && rank(c.audience) > rank(route.audience) && headcounts(c).length > 0)) : []
    const worked = facts.observations.filter(o => o.kind === 'attempt' && o.reached && o.reached !== 'created' && covers(o.audience, route.audience, 'exact'))
    // No review, but only one shop or ten accounts can ever connect: that is a limit, whoever sets it.
    if (outside && route.limitKind === 'users' && cited.some(c => route.limitClaimIds.includes(c.id)) && open.length) return give('limited', open)
    if (open.length || worked.length) return give('self_serve', open, worked)
  }
  // Finding no review means something only for a route we know exists, and only if every review we read about has its place on another route.
  const known = route.exists === 'yes' && route.creation !== 'unclear'
  // One unread page on reviews leaves the door open for outsiders. For your own account it does not, once the provider's rules on reviews were read elsewhere and none of them speaks of it.
  const readEnough = !coverage.unreadReviewPage || (!outside && [...facts.claims.values()].some(c => firm(c) && c.question === 'review_trigger'))
  // "Unless we approve your Reseller Tools implementation": the sentence names another program, and the writer read it and said that this route needs no review. That proves nothing, so it never becomes "no review". But it leaves no question open here either,
  // as long as a page has shown that this route is meant for other people's accounts at all.
  const strange = (c: Claim) => route.review === 'not_needed' && c.question === 'review_trigger' && !!facts.other?.has(c.id) && !cited.includes(c) && namesItsProduct(c) && (!outside || cited.some(speaksOfOthers))
  if (known && unplaced.every(strange) && coverage.createAppSourced && coverage.reviewSearchSucceeded && readEnough) return { level: 'no_review_found', because: [] }
  return { level: 'unclear', because: [] }
}

const DAYS: Partial<Record<string, number>> = { minute: 1 / 1440, hour: 1 / 24, day: 1, business_day: 7 / 5, week: 7, month: 30.4, year: 365 }
export type Stage = { claimId: string; min: number | null; max: number | null; unit: string; /** The provider says "typically", so the figure is no promise. */ usual?: boolean; /** It calls its own figures estimates and guarantees none of them. */ rough?: boolean; /** The time until a status shows up. A question from the reviewer can still follow. */ first?: boolean }
const USUAL = /\b(?:aims? to|our (?:aim|goal|target) is|we (?:aim|strive|try) to|typical(?:ly)?|usual(?:ly)?|generally|normally|on average|(?:in )?most (?:cases|reviews|apps|requests|submissions)|(?:you|it|this|reviews?) should\b[^.]{0,12}\b(?:receive|expect|hear|get|take))\b/i
/** "These estimates are not guaranteed": said once, it holds for every figure the provider gives. */
const NO_PROMISE = /\b(?:not guaranteed|no guarantees?|does not guarantee|cannot guarantee|estimates? (?:only|and not))\b/i, MONTHS = /\b(?:several|many|some|a few|multiple) months\b/i, VAGUE = /\btakes?\b[^.]{0,40}?\b((?:several|many|some|a few|multiple) (?:business days|days|weeks|months))\b/i
export type Wait = { needed: 'no' | 'optional' | 'yes' | 'unknown'; published: boolean; stages: Stage[]; totalMaxDays: number | null; /** A page of the provider that speaks of months while its figures add up to weeks. */ longer?: string; /** Decisions by the provider that the steps wait for and no published figure covers. */ unpublished: number; /** What the provider says about such a wait without a figure: "several weeks". */ vague?: string }
const NEEDED: Record<Level, Wait['needed']> = { self_serve: 'no', limited: 'optional', review_first: 'yes', gated: 'yes', no_review_found: 'unknown', unclear: 'unknown' }

/** Published figures only. No figure means "wait not published", never a guess. First customers who take the same route as everyone wait for the same reviews, also where the page speaks of everyone. */
export function waitOf(route: DraftRoute, level: Level, facts: Facts, decisions = 0, waitingFor: string[] = []): Wait {
  const needed = NEEDED[level], cited = needed === 'no' ? [] : route.waitStageClaimIds.map(id => facts.claims.get(id)).filter((c): c is Claim => !!c && firm(c) && c.question === 'review_time' && [route.audience, ...(facts.sameRoute ?? [])].some(a => covers(c.audience, a, 'demand')))
  const about = [...facts.claims.values()].filter(c => firm(c) && c.question === 'review_time' && !c.quantity && covers(c.audience, route.audience, 'demand')), rough = about.some(c => NO_PROMISE.test(c.statement))
  const figures = cited.filter(c => c.quantity && DAYS[c.quantity.unit] && c.polarity === 'asserts').map(c => ({ claimId: c.id, min: c.quantity!.min, max: c.quantity!.max, unit: c.quantity!.unit, ...(USUAL.test(c.quote) ? { usual: true } : rough && { rough: true }), ...(/\b(?:see|view|shows?|appears?)\b[^.]{0,40}\bstatus\b/i.test(c.quote) && { first: true }) }))
  // The steps wait for one decision, and each figure stands on a page of its own: one review told twice, not two stages. The longest figure counts, the others stay among the facts.
  const days = (s: Stage) => (s.max ?? 0) * DAYS[s.unit]!, once = figures.length > 1 && decisions === 1 && figures.every(s => s.max !== null) && new Set(cited.map(c => c.finalUrl)).size === cited.length
  const stages: Stage[] = once ? [figures.reduce((a, b) => days(b) > days(a) ? b : a)] : figures
  const known = stages.length > 0 && stages.every(s => s.max !== null), totalMaxDays = known ? stages.reduce((sum, s) => sum + s.max! * DAYS[s.unit]!, 0) : null
  const longer = needed === 'yes' && totalMaxDays !== null && totalMaxDays < 60 ? about.find(c => MONTHS.test(c.quote))?.id : undefined
  const unpublished = needed === 'yes' && stages.length ? Math.max(0, decisions - stages.length) : 0
  const vague = unpublished ? waitingFor.map(id => facts.claims.get(id)).filter((c): c is Claim => !!c && firm(c) && c.polarity === 'asserts').map(c => VAGUE.exec(c.quote)?.[1].toLowerCase()).find(Boolean) : undefined
  return { needed, published: stages.length > 0, stages, unpublished, totalMaxDays, ...(longer && { longer }), ...(vague && { vague }) }
}

export type Work = { min: number; max: number; basis: 'estimate' | 'part_timed' }
/** Minutes we measured ourselves in a real attempt, and the kinds of work they replace. */
export type Timed = { minutes: number; covers: WorkItem[] }
export const kindsOfWork = (route: DraftRoute, routes: DraftRoute[]) => new Set(routes.filter(r => rank(r.audience) < rank(route.audience) && (r.variant === null || r.variant === route.variant) && r.exists !== 'no').concat(route).flatMap(r => r.workItems))
/** Hands-on minutes up to and including this audience. Each kind of work counts once. */
export function workOf(route: DraftRoute, routes: DraftRoute[], timed?: Timed): Work {
  const items = kindsOfWork(route, routes)
  const measured = !!timed && timed.covers.some(item => items.has(item))
  let min = measured ? timed.minutes : 0, max = min
  for (const item of items) if (!measured || !timed.covers.includes(item)) { min += WORK_MINUTES[item][0]; max += WORK_MINUTES[item][1] }
  return { min, max, basis: measured ? 'part_timed' : 'estimate' }
}

const UNIT_NAMES: Record<string, string> = { business_day: 'business day' }
const unitName = (unit: string, n: number) => { const name = UNIT_NAMES[unit] ?? unit; return n === 1 ? name : name + 's' }

export function workWords({ min, max }: Pick<Work, 'min' | 'max'>): string {
  const five = (n: number) => Math.max(5, Math.round(n / 5) * 5), hours = (n: number) => Math.max(1, Math.round(n / 60))
  if (max === 0) return 'no hands-on work'
  if (max < 90) return min === max || five(min) === five(max) ? `${five(max)} min` : `${five(min)} to ${five(max)} min`
  // Eight hours to a working day, once hours stop meaning anything.
  if (max > 16 * 60) { const days = (n: number) => Math.max(1, Math.round(n / 480)); return days(min) === days(max) ? `about ${days(max)} working days` : `${days(min)} to ${days(max)} working days` }
  if (min < 45) return `${five(min)} min to ${hours(max)} hours`
  return hours(min) === hours(max) ? `about ${hours(max)} hours` : `${hours(min)} to ${hours(max)} hours`
}

export function stageWords(s: Stage): string {
  if (s.first) return `first result ${stageWords({ ...s, first: false })}`
  if (s.usual && (s.min !== null || s.max !== null)) return `usually ${stageWords({ ...s, usual: false }).replace('up to', 'within')}`
  if (s.rough && s.max !== null) return `about ${stageWords({ ...s, rough: false }).replace('up to ', '')}`
  if (s.min !== null && s.max !== null && s.min !== s.max) return `${s.min} to ${s.max} ${unitName(s.unit, s.max)}`
  if (s.max !== null) return s.min === s.max ? `${s.max} ${unitName(s.unit, s.max)}` : `up to ${s.max} ${unitName(s.unit, s.max)}`
  // "Verified in minutes" gives a unit and no figure.
  return s.min !== null ? `at least ${s.min} ${unitName(s.unit, s.min)}` : unitName(s.unit, 2)
}

export function waitWords(wait: Wait): string {
  if (!wait.published) return 'wait not published'
  // A stage that only says "minutes" does not belong in a headline beside one that takes days.
  const timed = wait.stages.filter(s => s.min !== null || s.max !== null), stages = timed.length ? timed : wait.stages
  if (wait.unpublished) return `${stages.map(stageWords).join(', then ')}, and ${wait.unpublished > 1 ? `${wait.unpublished} more waits${wait.vague ? `, one of ${wait.vague}` : ' with no published time'}` : `a wait ${wait.vague ? `that can take ${wait.vague}` : 'with no published time'}`}`
  if (stages.length === 1) return stageWords(stages[0])
  if (wait.totalMaxDays === null) return stages.map(stageWords).join(', then ')
  // "Up to" is a promise. Figures the provider calls usual or estimated do not add up to one.
  const days = wait.totalMaxDays, sum = days <= 13 ? `about ${Math.round(days)} days` : `about ${Math.round(days / 7)} weeks`
  return stages.some(s => s.usual || s.rough) ? sum : `up to ${sum}`
}

const GATE_WORDS: Record<Gate, string> = { payment: 'a fee to pay', plan: 'a paid plan needed', eligibility: 'entry conditions apply', customer_admin: 'a customer\'s administrator may have to approve' }
export const gateWords = (gate: Gate, audience: Audience) => gate === 'customer_admin' && audience === 'me' ? 'your own administrator may have to approve' : GATE_WORDS[gate]
export const PERSONAL = 'personal, non-commercial use only'
/** A route that works, but not for a business: the first customers of a product would break the terms. */
export function personalOnly(route: DraftRoute, facts: Pick<Facts, 'claims'>): Claim | null {
  if (route.audience === 'me' || route.creation === 'company_or_partner_only' || route.creation === 'closed') return null
  const cited = [...route.accessClaimIds, ...route.limitClaimIds, ...route.eligibilityClaimIds, ...route.summaryClaimIds].map(id => facts.claims.get(id))
  return cited.find((c): c is Claim => !!c && firm(c) && c.polarity === 'asserts' && /\b(?:only|must|may not|cannot)\b[^.]*\bnon-?commercial\b/i.test(c.statement)) ?? null
}
/** An administrator who has to agree, not just a person who opens a link. */
const AGREES = /\b(?:admin\w*|approv\w*|consent\w*|pre-?authori[sz]\w*|owners? (?:must|has to|have to))\b/i
const GATE_PROOF: Record<Gate, Question[]> = { payment: ['cost', 'prerequisites'], plan: ['cost', 'prerequisites', 'eligibility'], eligibility: ['eligibility', 'prerequisites'], customer_admin: ['scopes', 'prerequisites', 'eligibility', 'create_app', 'pre_review_access', 'review_trigger'] }
/** What stands in the way besides a review. Kept only when a deciding fact of the right kind backs it. */
export function gatesOf(route: DraftRoute, facts: Facts): DraftRoute['gates'] {
  const partnerOnly = (route.creation === 'company_or_partner_only' || route.creation === 'closed') && !route.gates.some(g => g.kind === 'eligibility')
  // The writer says this route is for partners, on a rule written for a wider audience. Too little for a verdict, too much to leave out.
  const kept = [...route.gates, ...(partnerOnly ? [{ kind: 'eligibility' as const, claimIds: route.eligibilityClaimIds }] : [])].map(g => ({ kind: g.kind, claimIds: g.claimIds.filter(id => { const c = facts.claims.get(id); return !!c && decides(c) && GATE_PROOF[g.kind].includes(c.question) && (g.kind !== 'customer_admin' || AGREES.test(`${c.statement} ${c.quote}`)) }) })).filter(g => g.claimIds.length)
  // Two conditions of one kind are one line on the sign, with the facts of both behind it.
  return [...new Set(kept.map(g => g.kind))].map(kind => ({ kind, claimIds: [...new Set(kept.filter(g => g.kind === kind).flatMap(g => g.claimIds))] }))
}

export const ANY_COMPANY = 'company or partner only', REGISTERED = 'registered businesses only', CLOSED = 'closed to new apps'
/** "New requests will no longer be accepted": nobody gets in any more, whoever they are. */
const SHUT = /\b(?:no longer|not|stopp?(?:s|ed|ing)?|ceas\w+|clos\w+|end(?:s|ed|ing)?|paus\w+|suspend\w*|sunset\w*|retir\w+)\b[^.]{0,80}\b(?:accept\w*|new|appl(?:y|ications?)|registrations?|sign-?ups?|requests?|available)\b|\b(?:new|applications?|registrations?|sign-?ups?|requests?|access)\b[^.]{0,80}\b(?:no longer|not|closed|ends?|ended|paused|suspended)\b/i
/** Who may use a route that is not open to all: a registered business is a lower bar than a partner contract. */
export function doorOf(route: Pick<DraftRoute, 'eligibilityClaimIds' | 'gates' | 'creation'>, claims: Iterable<Claim>): string {
  const ids = new Set([...route.eligibilityClaimIds, ...route.gates.filter(g => g.kind === 'eligibility').flatMap(g => g.claimIds)]), said = [...claims].filter(c => ids.has(c.id) && firm(c)).map(c => c.statement)
  if (route.creation === 'closed' && said.some(s => SHUT.test(s))) return CLOSED
  if (said.some(s => /\bpartner(?:s|ship)?\b[^.]*\b(?:program|member|contract|agreement|only)/i.test(s))) return 'partners only'
  return said.some(s => /\b(?:registered|incorporated)\b[^.]{0,40}\b(?:business|compan|organi[sz]ation|entit)/i.test(s)) ? REGISTERED : ANY_COMPANY
}
/** What a route that works at once still holds back. */
export const limitWords = (route: Pick<DraftRoute, 'limitKind'>, cap: string | null | undefined) => cap ? `works for up to ${cap}` : route.limitKind === 'environment' ? 'works in a test environment' : 'works with limits'
/** The check that ends it. Not always an app review: at Microsoft it is the check of the partner account. */
export const liftWords = (route: Pick<DraftRoute, 'limitKind'>, capped: boolean) => `their check to ${capped ? 'lift the cap' : route.limitKind === 'environment' ? 'go live' : 'lift them'}`

/** The one line a developer reads first. */
export function signLine(route: DraftRoute, level: Level, work: Work, wait: Wait, facts: Facts): string {
  const gates = route.exists === 'no' || level === 'unclear' ? [] : [...(personalOnly(route, facts) ? [PERSONAL] : []), ...gatesOf(route, facts).filter(g => !(level === 'gated' && g.kind === 'eligibility')).map(g => gateWords(g.kind, route.audience))]
  return [mainLine(route, level, work, wait, facts), ...gates].join('; ')
}

/** The provider did say something about time, only not in a form that can carry a headline: "a few business days", an old blog post, a forum reply. */
export const loosely = (audience: Audience, claims: Iterable<Claim>): Claim[] => [...claims].filter(c => c.check === null && c.question === 'review_time' && c.polarity === 'asserts' && (c.quantity ? !!DAYS[c.quantity.unit] : /\b(?:minute|hour|day|week|month)s?\b/i.test(c.quote)) && c.sourceKind.startsWith('official') && covers(c.audience, audience, 'exact'))

function mainLine(route: DraftRoute, level: Level, work: Work, wait: Wait, facts: Facts): string {
  if (route.exists === 'no') return 'no separate route'
  const hands = workWords(work), review = wait.published ? `review: ${waitWords(wait)}${wait.longer ? ', and it can take months' : ''}` : `a review, ${loosely(route.audience, facts.claims.values()).some(c => !facts.other?.has(c.id)) ? 'no firm time published' : 'wait not published'}`
  // A company that qualifies has the same question as everybody else.
  if (level === 'gated') return doorOf(route, facts.claims.values()) === CLOSED ? CLOSED : `${doorOf(route, facts.claims.values())}; if you qualify, ${hands} of work, then ${review}`
  if (level === 'unclear') return 'not enough evidence to say'
  if (level === 'self_serve') return `${hands}, no review${route.limitKind === 'environment' ? ', in a test environment only' : ''}`
  if (level === 'no_review_found') return `${hands}, no review found (not confirmed)`
  if (level === 'review_first') return `${hands} of work, then ${review}`
  const cap = capOf(route, facts), now = `${hands}, ${limitWords(route, cap && capWords(cap))}`
  // The wait belongs here only if this audience would sit through it.
  if (!route.waitStageClaimIds.length && route.audience !== 'everyone') return now
  return `${now}; ${liftWords(route, !!cap)}: ${waitWords(wait)}`
}
