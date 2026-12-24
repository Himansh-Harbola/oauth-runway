import numbers from '../data/counts.json' with { type: 'json' }
import { registersItself } from './catalog.ts'
import { closingFacts, closingWords } from './closing.ts'
import { composioSteps, takesOauth, type ExtraStep } from './composio.ts'
import { isReading } from './console.ts'
import { pickFrom, routeFor, splits, stepsFor } from './pick.ts'
import { comparable } from './normalize.ts'
import { makerOf, ofOtherProducts } from './products.ts'
import { pageName, quoteLink, readable } from './quote.ts'
import { ANY_COMPANY, CLOSED, capWords, doorOf, firm, gateWords, kindsOfWork, leftAlone, liftWords, limitWords, loosely, PERSONAL, personalOnly, REGISTERED, stageWords, waitWords, workWords } from './levels.ts'
import { AUDIENCE_WORDS, AUDIENCES, LEVEL_WORDS, QUESTIONS, STEP_OWNER, STEP_REASON, WORK_MINUTES, WORK_WORDS, type Audience, type Claim, type DraftRoute, type Gate, type Guide, type Level, type Observation, type Owner, type Question, type StepKind, type WorkItem } from './schema.ts'
import { comesClose, reachesUnlisted, SALE, worthShowing } from './words.ts'

/**
 * One guide record in, everything a reader sees out. The page, the Markdown copy, the hand-off prompt and the home board
 * all read this, so they can never say different things. Plain data only, so the server can hand it to the browser.
 */

export type Proof = {
  id: string; label: string; kind: 'says' | 'blog' | 'forum' | 'composio' | 'tested' | 'seen'
  statement: string; quote: string; page: string; host: string; link: string | null; read: string
  question: Question | null; note: string | null; /** What the page speaks of there, when that is not what this guide is about and the sentence does not say so. */ about?: string
}
export type Line = { text: string; proof: string[] }
export type For<T> = T & { who: Audience | 'all' }
export type Segment = { kind: 'work' | 'wait' | 'open'; title: string; note: string; proof: string[]; days: number }
export type RouteView = {
  who: Audience; variant: string | null; name: string; level: Level; levelWords: string
  big: string; small: string; line: string; summary: Line; notTested: string | null; because: string[]
  gates: { kind: Gate | 'personal' | 'ai' | 'installs' | 'unlisted'; words: string; proof: string[] }[]; cap: { words: string; proof: string[] } | null; /** What "works with limits" means, when no number says it. */ limits: Line[]
  work: { words: string; basis: 'estimate' | 'part_timed'; /** The rows of our table that make up the sum. */ parts: string[] }; wait: { needed: string; words: string; sum: boolean; /** The provider guarantees none of its figures. */ rough: boolean; /** A page of the provider that speaks of months. */ longer: string | null; unpublished: number; stages: { words: string; proof: string; most: number | null; unit: string }[] }
  /** No review, but the provider has to let the testers in by hand. */ letIn: string | null
  bar: Segment[]; stopped: boolean; /** Closed to everybody new, whoever they are. */ closed: boolean; /** An OAuth app with a redirect address is created on this route. */ usesRedirect: boolean
}
export type StepView = {
  key: string; who: Audience; /** Wider audiences do this step too. */ carries: boolean; variant: string | null; kind: StepKind; title: string; detail: string; doneWhen: string; proof: string[]
  owner: Owner; reason: string | null; copy: { label: string; value: string; code?: boolean }[]; links: { label: string; href: string }[]; ours: boolean
  /** What Composio already does of this step. */ relief: string | null
  /** The hand-over step only: to say in front when the chosen list has no step that copies the keys. */ copyFirst?: string
  /** On the step that hands in the app: what the provider also asks for and no step covers. */ also: Line[]
}
export type Shortcut = { title: string; text: string; link: { label: string; href: string } | null }
export type GuideView = {
  id: string; name: string; site: string | null; status: Guide['status']; mark: string; markDetail: string; date: string
  /** Only for the agent's own runs that stand on this site. */ graded: { grade: number; fault: string } | null
  outcome: Guide['outcome']; outcomeWords: { title: string; text: string } | null; outcomeProof: string[]
  /** The provider's own words about closing the way in. Shown before everything else. */ closing: Line[]
  fork: { question: string; options: { key: string; label: string }[] } | null
  routes: RouteView[]; /** As written. Use stepsFor to get the list for one audience, with the Composio steps in place. */ steps: StepView[]; composio: [StepView, StepView] | null
  startEarly: For<Line>[]; clock: For<Line>[]; otherRoutes: Line[]; cannotUndo: Line[]; timing: Line[]
  /** Rules that name AI, and rules about data that bind an agent as much as anyone. */ aiRules: Line[]; dataRules: Line[]
  /** What it costs, or that it is free. `variant`: only one option of the split asks for it. */ costs: (For<Line> & { variant: string | null })[]
  blockers: { symptom: string; errorText: string | null; cause: string; fix: string; cost: 'dead_end' | 'weeks' | 'hours' | 'minutes'; costWords: string; proof: string[] }[]
  conflicts: { topic: string; proof: string[] }[]
  /** Conditions the provider states that no step, note or list above uses. */
  alsoAsked: Line[]; /** What was left out there, because it is about another product. */ alsoElsewhere: string | null
  unknown: { question: Question; words: string; seenOn: { url: string; sentence: string }[] }[]
  /** Pages nobody got to read. A page we read from the search service's copy is not one of them; `copied` counts those. */
  /** Pages that exist and could not be read. One that answered 404 is gone for a reader too. */ unread: { url: string; title: string; reason: string }[]
  /** Library guides: open points in our own words, and advice still found online that is no longer true. */
  unconfirmed: Line[]; outdated: { old: string; now: string; proof: string[] }[]
  /** No page that we read shows an OAuth app. Why the steps assume one all the same. */ assumed: string | null
  tried: For<Line>[]; notTried: string[]
  shortcuts: Shortcut[]; consoleGuide: string | null; /** Where the app is made. */ madeAt: { url: string; words: string } | null
  setup: { authorizeUrl: string | null; scopes: string }
  proofs: Record<string, Proof>; searches: { asked: number; failed: number; pages: number; copied: number; rejected: number; seconds: number }
  rejected: { statement: string; reason: string; url: string }[]; removed: number
}

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const day = (iso: string) => { const t = Date.parse(iso); return Number.isNaN(t) ? iso : DATE.format(t) }
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const KIND: Record<Claim['sourceKind'], Proof['kind']> = { official: 'says', official_unconfirmed: 'says', official_blog: 'blog', official_forum: 'forum', composio: 'composio', reported: 'forum' }
function claimProof(c: Claim, name: string): Proof {
  const kind = KIND[c.sourceKind], host = new URL(c.url).hostname.replace(/^www\./, '')
  const label = c.sourceKind === 'official_unconfirmed' ? `On ${host}` : kind === 'says' ? `${name} says` : kind === 'blog' ? `${name}'s blog` : kind === 'composio' ? 'Composio says' : c.speaker === 'staff' ? `${name} staff, forum` : c.sourceKind === 'official_forum' ? `On ${name}'s forum` : 'Reported by others'
  const under = /^([^\n]{3,160}:)\W*\n- /.exec(c.context)?.[1]
  const notes = [under ? `Stands in a list under "${upper(under)}".` : null, c.via === 'search_copy' ? 'Read from a search service\'s copy of the page.' : null, c.support === 'not_checked' ? 'Relevance not checked by a second model.' : null, c.sourceKind === 'official_unconfirmed' ? 'We could not confirm that this site belongs to the provider.' : null, leftAlone(c) ? `The copyright line on this page ends in ${c.sourceDate!.slice(0, 4)}, so it may be out of date.` : null, kind === 'blog' && c.sourceDate ? `Posted ${day(c.sourceDate)}.` : null]
  return { id: c.id, label, kind, statement: c.support === 'not_checked' ? readable(finished(c)) : finished(c), quote: readable(c.quote), page: pageName(c.pageTitle, c.url), host, link: quoteLink(c.url, c.quote), read: day(c.fetchedAt), question: c.question, note: notes.filter(Boolean).join(' ') || null }
}
const triedProof = (o: Observation): Proof => ({ id: o.id, label: o.kind === 'attempt' ? 'We tested this' : o.kind === 'probe' ? 'Checked by our software' : 'Seen in the console', kind: o.kind === 'attempt' ? 'tested' : 'seen', statement: o.statement, quote: o.detail, page: 'Our setup log', host: '', link: null, read: day(o.observedAt), question: null, note: o.notTested })

const DAYS: Partial<Record<string, number>> = { minute: 1 / 1440, hour: 1 / 24, day: 1, business_day: 7 / 5, week: 7, month: 30.4, year: 365 }
/** Hands-on time as calendar time: a few hours are the same day; beyond two long days, eight hours a day on weekdays. */
export const workDays = (minutes: number) => minutes <= 960 ? minutes / 1440 : (minutes / 480) * 1.4

/** Ten workspaces that use the app before you may even submit it: weeks of work that no wait of the provider shows. */
const installsFirst = (guide: Guide, who: Audience): Claim | null => {
  const used = new Set((guide.draft?.steps?.steps ?? []).filter(s => s.audience === who).flatMap(s => s.claimIds))
  return guide.claims.find(c => firm(c) && c.question === 'prerequisites' && c.polarity === 'asserts' && used.has(c.id) && (c.audience === who || c.audience === 'all') && (c.quantity?.min ?? 0) >= 2 && ['user', 'workspace', 'install', 'connection'].includes(c.quantity!.unit) && /\bactive\b/i.test(c.statement)) ?? null
}
/** A small model takes the listing in the provider's store for the only way to customers. The provider's sentence that says otherwise belongs beside that answer, unless it caps such apps. */
const A_LISTING = /marketplace|app store|directory|\blist(?:ed|ing)\b|\bpublic\b/i, COUNTED = ['user', 'install', 'connection', 'workspace']
const withoutListing = (guide: Guide, drafted: DraftRoute): string[] => {
  if (guide.status !== 'live' || !(drafted.workItems.includes('listing_text_and_images') || A_LISTING.test(drafted.providerName))) return []
  const said = guide.claims.filter(c => firm(c) && c.polarity === 'asserts'), capped = said.some(c => c.audience !== 'me' && (c.question === 'limits_before_review' || c.question === 'pre_review_access') && !!c.quantity?.max && COUNTED.includes(c.quantity.unit) && !/\b(?:sandbox|test\w*|demo|trial)\b/i.test(c.quote))
  return capped ? [] : said.filter(c => reachesUnlisted(c.quote)).map(c => c.id).slice(0, 2)
}
/** "We're updating our app review" on the provider's own forum: the writer speaks for the provider, badge or not. */
const forTheProvider = (c: Claim) => c.speaker !== 'user' && /\bwe(?:['’]re| are| have|['’]ve) (?:updat|chang|extend|reduc|introduc)\w+ our\b|\bour (?:app )?review (?:team|process|time)\b/i.test(c.quote)
function routeView(guide: Guide, r: NonNullable<Guide['computed']>['routes'][number]): RouteView {
  const drafted = guide.draft!.routes.routes.find(d => d.audience === r.audience && d.variant === r.variant)!, name = guide.app.name
  const hands = workWords(r.work), waiting = r.wait.published ? waitWords(r.wait) : null, noFirm = /no firm time/.test(r.signLine), door = doorOf(drafted, guide.claims), stopped = (r.level === 'gated' && (door === ANY_COMPANY || drafted.creation === 'closed')) || drafted.exists === 'no'
  const byId = new Map(guide.claims.map(c => [c.id, c])), personal = personalOnly(drafted, { claims: byId }), installs = r.level === 'review_first' ? installsFirst(guide, r.audience) : null
  // A rule that ends an AI product altogether belongs beside the first answer, not under the last heading.
  const ai = guide.draft!.steps?.blockers.find(b => b.cost === 'dead_end' && b.claimIds.length > 0 && b.claimIds.every(id => byId.get(id)?.question === 'ai_rules'))
  // A ban on automated posts ends an agent that posts by itself, on every route it covers.
  const posting = guide.claims.find(c => firm(c) && c.question === 'ai_rules' && c.polarity === 'asserts' && /\bautomat\w+ (?:posting|posts|messag\w+)\b/i.test(c.statement) && (c.audience === 'all' || AUDIENCES.indexOf(c.audience) <= AUDIENCES.indexOf(r.audience)))
  // Where a provider lets AI agents in only through its own MCP server, an agent cannot use the plain API that the rest of the guide is about.
  const server = guide.claims.find(c => firm(c) && c.question === 'ai_rules' && c.polarity === 'asserts' && c.audience === 'all' && /\bagents?\b[^.]*\bmust use\b[^.]*\bMCP\b/i.test(c.statement)), since = /\bfrom ([A-Z][a-z]+ \d{1,2}, \d{4})/i.exec(server?.statement ?? '')?.[1]
  const unlisted = r.level === 'review_first' ? withoutListing(guide, drafted) : []
  const own: RouteView['gates'] = [...(unlisted.length ? [{ kind: 'unlisted' as const, words: 'you may not need the listing', proof: unlisted }] : []), ...(server ? [{ kind: 'ai' as const, words: `external AI agents must use its MCP server${since ? ` from ${since}` : ''}`, proof: [server.id] }] : []), ...(posting ? [{ kind: 'ai' as const, words: 'its terms restrict automated posting', proof: [posting.id] }] : []), ...(installs ? [{ kind: 'installs' as const, words: `needs ${installs.quantity!.min} active ${installs.quantity!.unit}s first`, proof: [installs.id] }] : []), ...(ai ? [{ kind: 'ai' as const, words: 'its AI rule can stop you', proof: ai.claimIds }] : [])]
  const gates: RouteView['gates'] = [...(personal ? [{ kind: 'personal' as const, words: PERSONAL, proof: [personal.id] }] : []), ...own, ...r.gates.map(g => ({ kind: g.kind, words: gateWords(g.kind, r.audience), proof: g.claimIds }))], extra = gates.filter(g => !(r.level === 'gated' && g.kind === 'eligibility') && !(g.kind === 'personal' && (r.level === 'limited' || r.level === 'self_serve'))).map(g => g.words)
  const cap = r.cap ? { words: capWords(r.cap), proof: [r.cap.claimId] } : null
  // The provider says that nobody new gets in, and the writer could not tell whether this route is still open.
  const closing = r.level !== 'gated' && drafted.exists !== 'no' && drafted.creation !== 'open' && closingFacts(guide.claims).length > 0, shut = closing ? closingWords(guide.claims, name) : ''
  // Webflow's support adds the testers by hand: no review, and still nobody connects on the same day.
  const asked = r.level === 'limited' ? guide.draft!.steps?.steps.find(s => s.kind === 'sales_contact' && s.audience === r.audience && (s.variant === null || s.variant === r.variant) && s.claimIds.some(id => byId.get(id)?.question === 'pre_review_access')) : undefined
  const letIn = asked ? `${name} has to let your testers in, no time published` : null
  // Composio connects some apps with keys only. Then an open question about OAuth apps does not stop a customer.
  const keyed = r.level === 'unclear' && r.audience !== 'me' && !takesOauth(guide.app.composio) && guide.app.composio!.auth.includes('API_KEY') ? 'for an OAuth app; on Composio each customer can connect with a key of their own' : null
  const [big, first] = drafted.exists === 'no' ? ['No separate route', 'use the route above']
    : closing ? ['May be closed', `${shut}${r.level === 'unclear' ? '' : `; if you get in, ${hands} of work${r.wait.needed === 'yes' ? `, then a review${waiting ? `, ${waiting}` : ''}` : ''}`}`]
    : r.level === 'gated' && door === CLOSED ? [upper(CLOSED), 'no new developer gets access this way']
    : r.level === 'gated' ? [door === ANY_COMPANY ? 'Not open to all' : upper(door), `${door === ANY_COMPANY ? `${door}; ` : ''}if you qualify, ${hands} of work, then ${waiting ? `a review, ${waiting}` : 'a review'}`]
    : r.level === 'unclear' ? ['Not known', keyed ?? 'not enough evidence to say']
    : r.level === 'review_first' && r.wait.unpublished ? ['No full date', `${hands} of work, then reviews; only part of the wait is published`]
    // Five minutes of review after a day of work is a day, not five minutes.
    : r.level === 'review_first' && waiting && r.wait.totalMaxDays !== null && r.wait.totalMaxDays < workDays(r.work.max) ? [upper(hands), `of work, then a review, ${waiting}`]
    // The same condition gets the same words, whoever connects.
    : r.level === 'review_first' && !waiting && door === REGISTERED ? [upper(door), `${hands} of work, then a review, ${noFirm ? 'no firm time published' : 'wait not published'}`]
    : r.level === 'review_first' ? [waiting ? upper(waiting) : noFirm ? 'No firm date' : 'No date given', `${hands} of work, then ${waiting ? 'their review' : 'a review'}${r.wait.longer ? ', which can take months' : ''}`]
    // The first customers of a product are business. Minutes of work in bold would hide that this route does not allow it.
    : personal && (r.level === 'limited' || r.level === 'self_serve') ? ['Personal use only', `${hands}, ${r.level === 'limited' ? limitWords(drafted, cap?.words) : 'no review'}`]
    : letIn ? [upper(hands), `of work, then ${letIn}; ${limitWords(drafted, cap?.words)}`]
    : r.level === 'limited' ? [upper(hands), `${limitWords(drafted, cap?.words)}${waiting ? `; ${liftWords(drafted, !!cap)}: ${waiting}` : ''}`]
    : [upper(hands), r.level === 'no_review_found' ? 'no review found' : drafted.limitKind === 'environment' ? 'no review, test environment only' : 'no review']
  const codes = guide.draft!.steps?.steps.some(s => s.kind === 'write_code' && s.audience === r.audience && (s.variant === null || s.variant === r.variant) && !TOKENS.test(s.title))
  const bar: Segment[] = stopped || r.level === 'unclear' ? [] : [{ kind: 'work', title: `You, ${hands}`, note: drafted.workItems.some(w => w === 'technical_documents' || w === 'security_assessment') ? 'Our estimate, if the documents and test reports they ask for already exist' : (r.work.basis === 'part_timed' ? 'Partly timed by us, partly our estimate' : 'Our estimate') + (codes ? ', without the time to write code' : ''), proof: [], days: workDays(r.work.max) }]
  if (letIn) bar.push({ kind: 'open', title: letIn, note: byId.get(asked!.claimIds.find(id => byId.get(id)?.question === 'pre_review_access')!)!.statement, proof: asked!.claimIds.filter(id => byId.get(id)?.question === 'pre_review_access').slice(0, 3), days: 0 })
  // Not a wait before the first connection, but one that this audience meets sooner or later. A stage without a figure ("in minutes") adds nothing here.
  if (r.level === 'limited' && !stopped) for (const s of r.wait.stages.filter(s => s.min !== null || s.max !== null)) bar.push({ kind: 'wait', title: upper(stageWords(s)), note: `Only ${liftWords(drafted, !!cap).replace('their check ', '').replace(/them$/, 'the limits')}. ${guide.claims.find(c => c.id === s.claimId)?.statement ?? ''}`, proof: [s.claimId], days: (s.max ?? s.min ?? 1) * (DAYS[s.unit] ?? 1) })
  if (r.level === 'review_first' || (r.level === 'gated' && !stopped)) {
    if (r.wait.stages.length) for (const s of r.wait.stages) bar.push({ kind: 'wait', title: upper(stageWords(s)), note: guide.claims.find(c => c.id === s.claimId)?.statement ?? '', proof: [s.claimId], days: (s.max ?? s.min ?? 1) * (DAYS[s.unit] ?? 1) })
    if (r.wait.unpublished) bar.push({ kind: 'open', title: `${r.wait.unpublished === 1 ? 'Another wait' : `${r.wait.unpublished} more waits`}, ${r.wait.vague ? `${r.wait.unpublished === 1 ? '' : 'one of '}${r.wait.vague}` : 'not published'}`,
      // Words such as "several weeks" belong to one decision, not to all that are left.
      note: r.wait.unpublished === 1 ? `The steps wait for one more decision by ${name}, ${r.wait.vague ? `and that can take ${r.wait.vague}` : 'and it gives no time for that'}` : `The steps wait for ${r.wait.unpublished} more decisions by ${name}. ${r.wait.vague ? `For one it says ${r.wait.vague}, for the ${r.wait.unpublished === 2 ? 'other' : 'others'} it gives no time` : 'It gives no time for them'}`, proof: [], days: 0 })
    // What the provider does say comes first, with its own words: "a few business days" is worth more than "not published".
    const other = ofOtherProducts(makerOf(guide.app), guide.claims, citedIn(drafted)), said = loosely(r.audience, guide.claims).filter(c => !other.has(c.id)).filter(c => c.sourceKind !== 'official_forum' || forTheProvider(c)).sort((a, b) => Number(firm(b)) - Number(firm(a)))[0]
    // An open question about the same fact says what the figure is really for.
    const doubt = said && guide.notes?.unconfirmed.find(n => n.claimIds.includes(said.id))?.text.replace(/^[^.?]*[.?]\s+/, '')
    if (!r.wait.stages.length) bar.push({ kind: 'open', title: noFirm ? 'Review, no firm time published' : 'Review, wait not published', note: doubt || (said?.statement ?? `${name} gives no figure we could rely on`), proof: said && !doubt ? [said.id] : [], days: 0 })
  }
  return {
    who: r.audience, variant: r.variant, name: drafted.providerName, level: r.level, levelWords: r.level === 'gated' && door !== ANY_COMPANY ? upper(door) : LEVEL_WORDS[r.level],
    big, small: [first, ...extra].join('; '), line: [...(closing ? [`may be closed: ${shut}`] : []), ...(big === 'Personal use only' || (r.level === 'review_first' && big === upper(door)) ? [big.charAt(0).toLowerCase() + big.slice(1)] : []), letIn ? r.signLine.replace(`${hands}, `, `${hands} of work, then ${letIn}; `) : keyed ? `not known ${keyed}` : r.signLine, ...own.map(g => g.words)].join('; '), summary: r.level === 'unclear' && r.audience !== 'me' && drafted.exists === 'yes' && !drafted.accessClaimIds.length ? { text: `We found no page that says how an outside customer's ${name} account connects.`, proof: [] } : { text: drafted.summary, proof: drafted.summaryClaimIds }, notTested: r.notTested, because: r.because,
    gates, cap, limits: r.level === 'limited' && !cap ? drafted.limitClaimIds.map(id => byId.get(id)).filter((c): c is Claim => !!c && firm(c)).slice(0, 3).map(c => ({ text: finished(c).replace(/^Under that default,/, `Under ${name}'s default,`), proof: [c.id] })) : [], work: { words: hands, basis: r.work.basis, parts: partsOf(guide, drafted) },
    wait: { needed: r.wait.needed, rough: r.wait.stages.some(s => s.rough), longer: r.wait.longer ?? null, unpublished: r.wait.unpublished, words: waiting ?? (r.level === 'review_first' || r.level === 'gated' ? (noFirm ? 'no firm time published' : 'wait not published') : 'none'), sum: !r.wait.unpublished && r.wait.stages.length > 1 && r.wait.totalMaxDays !== null, stages: r.wait.stages.map(s => ({ words: stageWords(s), proof: s.claimId, most: s.max, unit: s.unit })) },
    letIn, bar, stopped, closed: r.level === 'gated' && door === CLOSED, usesRedirect: drafted.workItems.includes('redirect_and_scopes') && !(r.audience === 'me' && guide.draft!.steps?.steps.some(s => s.audience === 'me' && (s.variant === null || s.variant === r.variant) && NO_OAUTH.test(s.detail))),
  }
}

/** "You do not need to set up OAuth for this app type": then there is no client ID to hand over on this list. */
const NO_OAUTH = /\b(?:(?:do(?:es)?|need) not|don['’]t|doesn['’]t) (?:need (?:to )?)?(?:set up |use |configure |have )?OAuth\b|\bwithout (?:setting up |using )?OAuth\b/i
const REASON: Partial<Record<StepKind, string>> = STEP_REASON
const extraStep = (s: ExtraStep, i: number): StepView => ({ key: `composio-${i}`, who: 'me', carries: true, variant: null, proof: [], owner: STEP_OWNER[s.kind], reason: REASON[s.kind] ?? null, ours: true, relief: null, also: [], ...s })

/** Building the sign-in and keeping tokens alive is what Composio sells. Asking users to come back is still the developer's part. */
const TOKENS = /\b(?:handle|implement|build|renew|refresh|store|manage|set up|add)\b.*\b(?:oauth|tokens?)\b/i
/** How many conditions stand on the step that hands in the app. The rest are further down the page. */
const ALSO_MOST = 6
/** "Wait for the customer admin's approval" is nothing that the provider decides, whatever kind the writer gave it. */
const THEIR_ADMIN = /\bcustomer\S*\b.*\badmin/i
const kindOfStep = (s: { kind: StepKind; title: string }): StepKind => s.kind === 'provider_review' && THEIR_ADMIN.test(s.title) ? 'customer_admin' : s.kind
function stepViews(guide: Guide): StepView[] {
  const drafted = guide.draft?.steps?.steps ?? [], order = (who: Audience) => AUDIENCES.indexOf(who), left = leftOver(guide).ours
  // Found out from a rejection, a missing document costs weeks. So it stands where the app is handed in, not only at the end of the page.
  const reasons = (guide.draft?.routes?.routes ?? []).map(r => ({ who: r.audience, ids: new Set(citedIn(r)) }))
  // A fact that one route gives as its reason belongs to that route: Zoom wants more documents from a beta app than from a published one.
  const fits = (c: Claim, who: Audience) => { const at = reasons.filter(r => r.ids.has(c.id)); return at.length ? at.some(r => r.who === who) : c.audience === 'all' || order(c.audience) <= order(who) }
  const also = (s: (typeof drafted)[number]): Line[] => s.kind !== 'submit_review' ? [] : merged(left.filter(c => (c.question === 'review_steps' || c.question === 'prerequisites') && fits(c, s.audience) && !/\b(?:optional(?:ly)?|warrant\w*|guarantees?)\b/i.test(c.statement)).map(c => ({ text: finished(c), proof: [c.id] }))).slice(0, ALSO_MOST)
  const written = drafted.map((s, i): StepView => ({ key: `${i}-${s.kind}`, who: s.audience, carries: s.carriesOver, variant: s.variant, kind: kindOfStep(s), title: s.title, detail: s.detail, doneWhen: s.doneWhen, proof: s.claimIds, owner: STEP_OWNER[kindOfStep(s)], reason: REASON[kindOfStep(s)] ?? null, copy: [], links: [], ours: false,
    relief: guide.app.composio && s.kind === 'write_code' && TOKENS.test(s.title) ? 'With Composio this part is done for you. It runs the sign-in, stores the tokens and refreshes them.' : null, also: also(s) }))
    .sort((a, b) => order(a.who) - order(b.who))
  return written.length && closingFacts(guide.claims).length ? [askFirst(guide), ...written] : written
}
/** The steps were written for a way in that the provider may have closed. One question can save all of them. */
const askFirst = (guide: Guide): StepView => ({ key: 'closing', who: 'me', carries: true, variant: null, kind: 'sales_contact', title: `Ask ${guide.app.name} which way in is still open`, proof: closingFacts(guide.claims).map(c => c.id),
  detail: `${upper(closingWords(guide.claims, guide.app.name))}, and the steps below may lead to a closed door. Tell its developer support what you build and for whom, and ask which way is open to you, and from when.`,
  doneWhen: `${guide.app.name} has named a way that is open to you. If it names none, stop here.`, owner: STEP_OWNER.sales_contact, reason: REASON.sales_contact ?? null, copy: [], links: [], ours: true, relief: null, also: [] })

const OUTCOMES: Record<Exclude<Guide['outcome'], 'own_app'>, (name: string) => { title: string; text: string }> = {
  self_registering: n => ({ title: 'No app to register', text: `${n} registers each client automatically when it first connects, so there is nothing to create or get approved for this route.` }),
  api_key_only: n => ({ title: 'No OAuth app found', text: `Everything we could confirm says ${n} connects with an API key. Each user, or you, creates a key and pastes it. There is no app to submit for approval.` }),
  server_to_server: n => ({ title: 'Your server connects, not your users', text: `${n} gives your server its own credentials. No user sees a consent screen, so there is no approval of the kind this guide is about.` }),
  per_customer: n => ({ title: 'Each customer creates their own', text: `With ${n}, an administrator at each customer creates the OAuth client inside their own account. There is no single app for you to register and get approved. Send them the instructions below.` }),
  not_found: n => ({ title: `We found no product called "${n}"`, text: 'Check the spelling, or paste its website and we will try again.' }),
}

const OWN_KEYS = [['API_KEY', 'an API key'], ['BASIC', 'a user name and password or key'], ['BEARER_TOKEN', 'a token'], ['S2S_OAUTH2', 'the client ID and secret of a server-to-server app']] as const
function shortcuts(guide: Guide): Shortcut[] {
  const { name, composio } = guide.app, out: Shortcut[] = []
  if (!composio) return out
  const page = { label: `${name} on Composio`, href: `https://docs.composio.dev/toolkits/${composio.page}` }
  // Beside the news that nobody new gets in, "submit yours in parallel" would send a reader to a closed door.
  const shut = closingFacts(guide.claims).length > 0, shared = `Composio already runs a shared ${name} app, so users can usually connect today. They see Composio's name on the consent screen and share its limits.`
  if (composio.managed) out.push(shut ? { title: 'Launch on Composio\'s shared app', text: `${shared} Ask Composio whether its app keeps working after the news above.`, link: page } : { title: 'Launch on Composio\'s app, submit yours in parallel', text: `${shared} When your own app is ready you switch, and each connected user reconnects once.`, link: { label: 'How the switch works', href: 'https://docs.composio.dev/docs/migration-guide/managed-to-own-app' } })
  if (composio.mcpTwin && registersItself(composio.mcpTwin)) out.push({ title: `Use ${composio.mcpTwin}`, text: 'Its server registers your client by itself, so there is no app to create. It covers what that server offers, which may be less than the full API.', link: page })
  const own = OWN_KEYS.filter(([type]) => composio.auth.includes(type)).map(([, words]) => words)
  if (!takesOauth(composio) && own.length) out.push({ title: `Composio takes no OAuth app for ${name}`, text: `Its list shows ${name} with ${own.join(', or ')}. Each customer makes these in their own ${name} account and enters them once on the page that Composio opens.`, link: page })
  else if (composio.auth.includes('API_KEY')) out.push({ title: 'Connect with an API key', text: `Composio also connects ${name} with an API key. No OAuth app is needed, but each user has to create a key and paste it.`, link: page })
  else if (composio.auth.includes('BASIC')) out.push({ title: 'Your own account, without an OAuth app', text: `Composio also connects ${name} with a user name or ID and a password or key. For your own account that is quicker than an OAuth app. Your customers should not have to hand theirs over.`, link: page })
  return out
}

/** What another model thought of this very guide after it had opened the provider's own pages. */
function gradeOf(guide: Guide): GuideView['graded'] {
  const row = guide.status === 'recorded' ? numbers.trials.graded.rows.find(r => r.app === guide.app.name && r.kept === guide.claims.length) : null
  return row ? { grade: row.grade, fault: row.fault } : null
}

function mark(guide: Guide): { mark: string; markDetail: string } {
  // A run made in India before half past five belongs to the day before in UTC, and the server does not know where the reader is.
  const on = day(guide.quotesMatchedAt ?? guide.createdAt) + (guide.status === 'library' ? '' : ' (UTC)')
  if (guide.status === 'library') return { mark: guide.personReadAt ? 'Checked guide' : 'Library guide', markDetail: `Every quote was matched to its live page by code on ${on}, and a second model tried to disprove most of the facts. ${guide.personReadAt ? `A person read the facts behind each verdict on ${day(guide.personReadAt)}.` : 'No person has read it yet.'}` }
  if (guide.status === 'live') return { mark: 'Generated live', markDetail: `An agent researched this on ${on}. Code matched every quote to its page. Not reviewed by a person.` }
  if (guide.status === 'recorded') return { mark: `Recorded run${gradeOf(guide) ? `, graded ${gradeOf(guide)!.grade} of 10` : ''}`, markDetail: `Our agent made this guide from real searches and real pages on ${on}. The model answers were recorded, because no model key was set. Not reviewed by a person.${gradeOf(guide) ? ` Another model compared it with ${guide.app.name}'s own pages: ${gradeOf(guide)!.grade} out of 10.` : ''}` }
  if (guide.status === 'partial') return { mark: 'Partial guide', markDetail: `The run on ${on} stopped before it finished. What is below was checked; what is missing is listed.` }
  // A run with a key notes each question that no model answered. Without a key there is nobody to ask, so nothing is noted.
  const why = guide.coverage.skipped.some(s => s.startsWith('extract: ')) ? 'No model answered about these pages. Each one was over its limit, overloaded or too slow. Try again later, or tomorrow.' : 'Analysis is off: no model key is configured on this server.'
  return { mark: 'Raw findings', markDetail: `${why} On ${on}, live search, page reading and endpoint checks still ran. Below are sentences found by fixed rules, with their sources. They are raw findings, not a guide.` }
}

/** Two pages often say one thing in the same words. The reader gets the sentence once, with every source. */
function merged(lines: Line[]): Line[] {
  const byText = new Map<string, Line>()
  for (const l of lines) { const key = comparable(l.text), had = byText.get(key); byText.set(key, had ? { ...had, proof: [...new Set([...had.proof, ...l.proof])] } : l) }
  return [...byText.values()]
}

/** "Up to 10 users" on one page and "more than 10 users need approval" on another are one answer, not two. "$150 a year" and "the $150 fee is gone" are two. */
const GONE = /\b(?:no longer|eliminat\w+|remov\w+|waiv\w+|dropped|discontinued|replaced|free of charge)\b/i
function sameFigure(claims: Claim[]): boolean {
  const figure = (c: Claim) => c.quantity && [...new Set([c.quantity.min, c.quantity.max].filter(n => n !== null))].join('-') + ` ${c.quantity.unit} ${c.quantity.per ?? ''} ${c.polarity} ${GONE.test(c.statement)}`
  return claims.length > 1 && !!figure(claims[0]) && claims.every(c => figure(c) === figure(claims[0]))
}

/** The two sides of each disagreement, each side once and from the best source. The same disagreement found twice is one. */
/** "The default is 30 minutes" and "it must be more than 300 seconds and less than 172,800" are one setting and its range. */
const USUAL = /\bdefaults?\b/i, RANGE = /\b(?:must be|between|more than|less than|at least|at most|minimum|maximum|up to)\b/i
const settingAndRange = (both: Claim[]) => both.length === 2 && both.filter(c => USUAL.test(c.statement)).length === 1 && RANGE.test(both.find(c => !USUAL.test(c.statement))!.statement)
const NO_CONFLICT = /\bseparate (?:\w+ )?(?:rules|limits)\b|\bno(?:t a)? (?:real |true |actual )?(?:conflict|disagreement|contradiction)\b/i
function disagreements(guide: Guide, proofs: Record<string, Proof>): GuideView['conflicts'] {
  const out = new Map<string, GuideView['conflicts'][number]>()
  const news = new Set(closingFacts(guide.claims).map(c => c.id))
  for (const c of guide.computed?.conflicts ?? []) {
    const both = guide.claims.filter(x => c.claimIds.includes(x.id))
    // Two sentences on one page are two rules, unless one says that a review or a limit exists and the other that it does not: a new notice above an old text.
    const yesAndNo = new Set(both.map(x => x.polarity)).size > 1 && both.every(x => x.question === 'review_trigger' || x.question === 'limits_before_review')
    if (sameFigure(both) || (new Set(both.map(x => x.finalUrl)).size < 2 && !yesAndNo)) continue
    // 250 posts and 1,000 replies a day are two limits, and a closing in stages is one plan. A writer who says that there is no conflict is taken at its word.
    if ((c.by === 'code' && c.topic === 'rate_limits') || c.claimIds.every(id => news.has(id)) || NO_CONFLICT.test(c.topic) || settingAndRange(both)) continue
    const sides = new Map<string, string>()
    for (const id of c.claimIds) if (proofs[id]) { const key = comparable(proofs[id].statement), had = sides.get(key); if (!had || (proofs[had].kind !== 'says' && proofs[id].kind === 'says')) sides.set(key, id) }
    const key = [...sides.keys()].sort().join('|')
    if (sides.size >= 2 && !out.has(key)) out.set(key, { topic: c.topic in QUESTIONS ? upper(QUESTIONS[c.topic as Question]) : c.topic.replaceAll('_', ' '), proof: [...sides.values()] })
  }
  return [...out.values()]
}

/** "You may not earn money with the API" can end a plan, so it stands before every other condition. */
const noSale = (l: Line) => Number(/\b(?:not|never|prohibited|forbidden|cannot)\b/i.test(l.text) && SALE.test(l.text)), saleFirst = (lines: Line[]) => lines.sort((a, b) => noSale(b) - noSale(a))
const ASKS: Question[] = ['review_steps', 'prerequisites', 'review_trigger', 'redirect_rules', 'eligibility', 'limits_before_review', 'cost', 'renewal']
/** Every ID the written guide uses, wherever it stands. */
const citedIn = (value: unknown): string[] => Array.isArray(value) ? value.flatMap(citedIn) : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => /claimIds$/i.test(k) && Array.isArray(v) ? v as string[] : citedIn(v)) : []
const PRICE = /(?:\$|€|£|\bUSD ?|\bEUR ?)\d|\b\d[\d,.]* ?(?:USD|EUR|dollars|euros)\b|\b(?:free|metered|no (?:additional |extra |separate |further )?(?:costs?|fees?|charges?)|not (?:currently |yet )?charge|charges? (?:nothing|no)|without (?:a )?charge|fee is waived)\b/i
/** A price that two pages disagree about stands with the other open questions, not here. */
const long = (min: number, max: number) => max > 120 ? `${Math.round(min / 60)} to ${Math.round(max / 60)} hours` : `${min} to ${max} min`
/** What the hours consist of: the rows of the table behind the sum, so that a reader can argue with each. */
function partsOf(guide: Guide, route: DraftRoute): string[] {
  const items = kindsOfWork(route, guide.draft!.routes!.routes), timed = guide.computed?.timed, measured = timed?.covers.some(i => items.has(i as WorkItem)) ? timed : undefined
  return [...(measured ? [`Creating the app and its sign-in: ${measured.minutes} min, timed by us`] : []), ...[...items].filter(i => !measured?.covers.includes(i) && WORK_MINUTES[i][1] > 0).map(i => `${upper(WORK_WORDS[i])}: ${long(WORK_MINUTES[i][0], WORK_MINUTES[i][1])}`)]
}
/** A price that only one option of a split asks for is told only there. */
const optionOf = (guide: Guide, id: string): string | null => {
  const told = [...guide.draft?.routes?.routes ?? [], ...guide.draft?.steps?.steps ?? []].filter(x => citedIn(x).includes(id)).map(x => x.variant)
  return told.length && told.every(v => v === told[0]) ? told[0] : null
}
/** With no price that the writer used, only what an app, an account or the API costs. "Deep Review costs 1 credit per pull request" is the price of a product. */
const PAYS_FOR = /\b(?:apps?|applications?|APIs?|developers?|partners?|plans?|licen[cs]es?|subscriptions?|accounts?|listings?|marketplace|OAuth|integrations?|sandbox|billed|(?:per |\/ ?|an? )(?:user|seat|month|year))\b/i
function costsOf(guide: Guide): GuideView['costs'] {
  // What Aircall takes for registering text messages says nothing about the app.
  const others = ofOtherProducts(makerOf(guide.app), guide.claims, citedIn(guide.draft))
  const disputed = new Set(guide.computed?.conflicts.flatMap(c => c.claimIds)), used = new Set(citedIn(guide.draft)), lines = new Map<string, For<Line>>()
  for (const c of guide.claims.filter(c => c.question === 'cost' && firm(c) && !leftAlone(c) && !disputed.has(c.id) && !others.has(c.id) && PRICE.test(c.statement)).sort((a, b) => Number(used.has(b.id)) - Number(used.has(a.id)))) if (!lines.has(comparable(c.statement))) lines.set(comparable(c.statement), { text: c.statement, proof: [c.id], who: c.audience })
  // A price that the writer used nowhere is often the price of something else, so it counts only when there is no better one.
  const all = [...lines.values()], cited = all.filter(l => l.proof.some(id => used.has(id)))
  return (cited.length ? cited : all.filter(l => PAYS_FOR.test(l.text))).slice(0, 4).map(l => ({ ...l, variant: optionOf(guide, l.proof[0]) }))
}
const AI = /\b(?:AI|LLMs?|MCP|[Aa]utomat(?:e|ed|ing|ion)|[Aa]rtificial [Ii]ntelligence|[Mm]achine[- ][Ll]earning|[Mm]odels?|[Tt]rain(?:s|ed|ing)?|[Aa]gents?|[Aa]gentic|[Gg]enerative|[Cc]hatbots?|[Pp]rompts?)\b/, DATA = /\b(?:data|content|information|metadata|scrap\w*|cach\w*|stor(?:e|es|ing|age)|export|index|compete)\b/i
const ownsCallback = (c: Claim) => firm(c) && /\b(?:callback|redirect|oauth client)/i.test(c.statement) && /\b(?:verif|prov|own)\w*\b[^.]{0,80}\bdomains?\b|\bdomains?\b[^.]{0,80}\b(?:verif|own)\w*/i.test(c.statement) && !/\b(?:not|never)\b[^.]{0,20}\bverify redirect/i.test(c.statement)
/** A choice about the app itself. "New personal views cannot be created in a sandbox" is true, final, and about something else. */
const ABOUT_APP = /\b(?:apps?|applications?|clients?|integrations?|connectors?|redirect|callback|scopes?|permissions?|listing|listed|secrets?|tokens?|keys?|credentials?|domains?|names?|slugs?|handles?|publish\w*|distribut\w*|submi\w*|review\w*|approv\w*|verif\w*|install\w*|projects?|consent|partners?)\b/i
/** "The name can be changed later" is good news. It does not belong under choices that cannot be undone. */
const CHANGEABLE = /^(?!.*\b(?:not|never|only|cannot|can't|unless|except|once|no longer)\b).*\bcan (?:still |always |both )?be (?:changed|edited|updated|renamed|modified)\b/i
/** Lines from the terms that cannot be undone and have nothing to do with the app. */
/** What an OAuth app leaves in a text: its name, its ID and secret, the address that users come back to. */
const AN_OAUTH_APP = /\boauth(?: ?2(?:\.0)?)? (?:apps?|applications?|clients?|integrations?|credentials|flows?|scopes?|(?:access )?tokens?)\b|\bclient[ _](?:id|key|secret)\b|\b(?:redirect|callback)[ _]ur[il]s?\b|\bauthori[sz]ation code\b/i
/** Composio's list can name OAuth where no page of the provider shows an OAuth app. The answer then rests on that list, and the guide has to say so. The sign-in inside a kit for phones is no app of the reader's own. */
function assumedApp(guide: Guide): string | null {
  if (guide.outcome !== 'own_app' || !guide.draft?.steps?.steps.length || (guide.outcomeBasis !== 'catalog' && guide.outcomeBasis !== 'default') || guide.claims.some(c => c.sourceKind !== 'composio' && !/\bSDK\b/i.test(c.product ?? '') && AN_OAUTH_APP.test(c.quote))) return null
  return `The steps assume one, because ${guide.outcomeBasis === 'catalog' ? `Composio's list names OAuth for ${guide.app.name}` : 'nothing we read rules it out'}.`
}
const LEGAL = /\b(?:arbitrat|class action|indemnif|governing law|jurisdiction|liabilit)\w*/i
/** "Any three of the following five" says nothing without the five. Where the page wrote them with dashes, its own words finish the sentence. */
export function finished(c: Pick<Claim, 'statement' | 'quote' | 'context'>): string {
  const quote = comparable(c.quote).replace(/[:.]+$/, ''), at = /\b(?:following|listed)\b/i.test(c.statement) ? c.context.indexOf(quote) : -1, after = at < 0 ? '' : c.context.slice(at + quote.length)
  if (!/^[:.]*\s*- /.test(after)) return c.statement
  const parts = after.split(/(?:^|\s)- /).slice(1), ends = /[.;](?:\s|$)/, whole = ends.test(parts.at(-1)!), items = (whole ? parts : parts.slice(0, -1)).map(p => p.split(ends)[0].trim())
  return items.length < 2 || items.some(i => i.length < 3 || i.length > 120) ? c.statement : `${c.statement.replace(/[.:]+$/, '')}: ${items.slice(0, 8).join('; ')}${whole && items.length <= 8 ? '' : '; and more'}.`
}
const COST = { dead_end: 'Dead end', weeks: 'Costs weeks', hours: 'Costs hours', minutes: 'Costs minutes' }
/** "Costs weeks" sounds like the provider's word. Where it has published no time, the weeks are the writer's, and the label says so. */
function costWords(guide: Guide, blocker: { cost: keyof typeof COST; claimIds: string[] }): string {
  const long = (c: Claim) => firm(c) && !!c.quantity && (DAYS[c.quantity.unit] ?? 0) * (c.quantity.max ?? c.quantity.min ?? 0) >= 5
  return blocker.cost !== 'weeks' || guide.claims.some(c => long(c) && (c.question === 'review_time' || blocker.claimIds.includes(c.id))) ? COST[blocker.cost] : 'Can cost weeks, our estimate'
}
/** A condition found out by rejection costs weeks, so one line too many is the cheaper mistake. What a review asks for is told only where a step or a sentence says it: a place among the reasons for the verdict is not enough. */
function leftOver(guide: Guide): { ours: Claim[]; elsewhere: Claim[] } {
  if (!guide.draft?.steps) return { ours: [], elsewhere: [] }
  const written = guide.draft.routes, said = new Set([...citedIn([guide.draft.steps, written?.otherRoutes, written?.startEarly, written?.clockNotes]), ...(written?.routes.flatMap(r => r.summaryClaimIds) ?? []), ...(guide.computed?.routes.flatMap(r => r.gates.flatMap(g => g.claimIds)) ?? []), ...costsOf(guide).flatMap(l => l.proof)])
  const used = new Set([...said, ...citedIn(guide.draft), ...citedIn(guide.computed), ...guide.computed?.alwaysShown.timing ?? []])
  // A step of a tutorial and the price of a plan are no conditions.
  const left = ASKS.flatMap(q => guide.claims.filter(c => c.question === q && c.polarity === 'asserts' && firm(c) && !leftAlone(c) && !(q === 'review_steps' || q === 'prerequisites' ? said : used).has(c.id) && !/\/tutorials?\//i.test(c.url) && !(q === 'cost' && PRICE.test(c.statement))))
  const other = ofOtherProducts(makerOf(guide.app), guide.claims, citedIn(written?.routes))
  return { ours: left.filter(c => !other.has(c.id)), elsewhere: left.filter(c => other.has(c.id)) }
}
/** What was left out is said, with the names of the products, so nobody takes the list for complete. */
function elsewhereWords({ elsewhere }: { elsewhere: Claim[] }): string | null {
  const names = [...new Map(elsewhere.map(c => [comparable(c.product!), c.product!])).values()], n = elsewhere.length
  return n ? `${n === 1 ? 'One more condition is' : `${n} more conditions are`} about other products: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ' and others' : ''}. ${n === 1 ? 'It stands' : 'They stand'} with the other facts further down.` : null
}

/** "OAuth app" or "Aircall Dashboard" beside a fact says nothing new. "A2P 10DLC" does. */
const PLAIN = /^(?:o?auth\d?|\d+|rest|apis?|apps?|applications?|webhooks?|dashboards?|consoles?|portals?|flows?|developers?|public|private|integrations?|types?|and|or|the|for|with)$/i
const tellsApart = (product: string, name: string) => product.split(/[^\p{L}\p{N}]+/u).some(w => w && !PLAIN.test(w) && !name.toLowerCase().includes(w.toLowerCase()))

export function viewOf(stored: Guide): GuideView {
  const guide = stored.status === 'rules_only' ? { ...stored, claims: stored.claims.filter(c => worthShowing(c.question, c.quote)) } : stored
  const name = guide.app.name, plan = guide.draft?.routes ?? null, made = guide.draft?.steps ?? null, computed = guide.computed
  const proofs = Object.fromEntries([...guide.claims.map(c => claimProof(c, name)), ...guide.observations.map(triedProof)].map(p => [p.id, p]))
  const line = (l: { text: string; claimIds: string[] }): Line => ({ text: l.text, proof: l.claimIds }), known = (ids: string[]) => ids.filter(id => proofs[id])
  /** The writer's sentences first, then every checked fact of that kind the writer left out. */
  const others = ofOtherProducts(makerOf(guide.app), guide.claims, citedIn(plan?.routes)), product = new Map(guide.claims.map(c => [c.id, c.product]))
  for (const id of others) if (tellsApart(product.get(id)!, name) && !comparable(proofs[id].statement).toLowerCase().includes(comparable(product.get(id)!).toLowerCase())) proofs[id].about = product.get(id)!
  const complete = (lines: { text: string; claimIds: string[] }[], ids: string[]): Line[] => { const told = new Set(lines.flatMap(l => l.claimIds)); return merged([...lines.map(line), ...known(ids).filter(id => !told.has(id)).map(id => ({ text: `${proofs[id].statement}${others.has(id) ? ` (Written about another product: ${product.get(id)}.)` : ''}`, proof: [id] }))]) }
  const rules = complete(made?.aiRules ?? [], computed?.alwaysShown.aiRules ?? []), steps = stepViews(guide), assumed = assumedApp(guide), told = new Set(steps.flatMap(s => s.also.flatMap(l => l.proof))), left = leftOver(guide)
  return {
    id: guide.id, name, site: guide.app.site, status: guide.status, ...mark(guide), graded: gradeOf(guide), date: day(guide.quotesMatchedAt ?? guide.createdAt),
    outcome: guide.outcome, outcomeWords: guide.outcome === 'own_app' ? null : OUTCOMES[guide.outcome](name), outcomeProof: known(guide.outcomeClaimIds),
    fork: plan?.fork ? { question: plan.fork.question, options: plan.fork.options.map(o => ({ key: o.key, label: o.label })) } : null,
    routes: computed && plan ? computed.routes.map(r => routeView(guide, r)) : [], steps, composio: guide.outcome === 'own_app' && takesOauth(guide.app.composio) ? composioSteps(guide, guide.claims.some(ownsCallback)).map(extraStep).map((s, i) => i ? s : { ...s, proof: guide.claims.filter(c => c.question === 'redirect_rules' && firm(c)).slice(0, 4).map(c => c.id) }) as [StepView, StepView] : null,
    startEarly: (plan?.startEarly ?? []).map(l => ({ ...line(l), who: l.audience })), clock: (plan?.clockNotes ?? []).map(l => ({ ...line(l), who: l.audience })),
    otherRoutes: (plan?.otherRoutes ?? []).map(line), cannotUndo: complete(made?.cannotUndo ?? [], (computed?.alwaysShown.cannotUndo ?? []).filter(id => !others.has(id))).filter(l => ABOUT_APP.test(l.text) && !LEGAL.test(l.text) && !CHANGEABLE.test(l.text)), costs: costsOf(guide), aiRules: rules.filter(l => AI.test(l.text)), dataRules: rules.filter(l => !AI.test(l.text) && DATA.test(l.text)),
    timing: merged(known(computed?.alwaysShown.timing ?? []).filter(id => !others.has(id)).map(id => ({ text: proofs[id].statement, proof: [id] }))),
    blockers: (made?.blockers ?? []).map(b => ({ symptom: b.symptom, errorText: b.errorText, cause: b.cause, fix: b.fix, cost: b.cost, costWords: costWords(guide, b), proof: b.claimIds })),
    closing: closingFacts(guide.claims).map(c => ({ text: finished(c), proof: [c.id] })), conflicts: disagreements(guide, proofs), alsoElsewhere: elsewhereWords(left), alsoAsked: saleFirst(merged([...left.ours.filter(c => !told.has(c.id)).map(c => ({ text: finished(c), proof: [c.id] })), ...rules.filter(l => !AI.test(l.text) && !DATA.test(l.text))])),
    unknown: guide.openQuestions.map(q => ({ question: q.question, words: upper(QUESTIONS[q.question]), seenOn: q.seenOn.map(s => ({ ...s, sentence: s.sentence.replace(/^[-*•] /, '') })).filter(s => comesClose(q.question, s.sentence)) })),
    unread: guide.coverage.pages.filter(p => p.via === 'unreadable' && p.status !== 404 && p.status !== 410).map(p => { const title = pageName(p.title, p.url), u = new URL(p.url); return { url: p.url, title: title.toLowerCase() === name.toLowerCase() ? (u.hostname + u.pathname).replace(/\/$/, '') : title, reason: p.reason ?? 'no answer' } }),
    assumed, unconfirmed: [...(assumed ? [{ text: `How to create an OAuth app at ${name}, and whether it offers one at all. We found none on the pages we read. ${assumed} Look for OAuth in the developer portal before you build on them.`, proof: [] }] : []), ...(guide.notes?.unconfirmed ?? []).map(line)], outdated: (guide.notes?.outdated ?? []).map(n => ({ old: n.old, now: n.now, proof: known(n.claimIds) })),
    tried: guide.observations.filter(o => o.kind === 'attempt').map(o => ({ text: o.statement, proof: [o.id], who: o.audience })), notTried: [...new Set(guide.observations.flatMap(o => o.kind === 'attempt' && o.notTested ? [o.notTested] : []))],
    shortcuts: shortcuts(guide), consoleGuide: guide.app.composio?.guideUrl ?? null, madeAt: guide.outcome === 'own_app' && guide.app.console && (guide.status === 'library' || !isReading(guide.app.console.url)) ? { url: guide.app.console.url, words: guide.app.console.url.replace(/^https:\/\/(?:www\.)?/, '') } : null,
    setup: { authorizeUrl: guide.app.oauth.authorizeUrl, scopes: '' }, proofs,
    searches: { asked: guide.coverage.searches.length, failed: guide.coverage.searches.filter(s => !s.ok).length, pages: guide.coverage.pages.filter(p => p.via !== 'unreadable').length, copied: guide.coverage.pages.filter(p => p.via === 'search_copy').length, rejected: guide.rejected.length, seconds: Math.round(guide.coverage.seconds) },
    rejected: guide.rejected, removed: computed?.removed.length ?? 0,
  }
}

export type BoardCell = { big: string; small: string; hands: string; waits: string; work: number; wait: number | null; state: 'bar' | 'open' | 'stop' | 'unknown'; proof: { quote: string; host: string } | null }
export type BoardRow = { id: string; name: string; path: string | null; option: string | null; /** A library guide. The rest were made by the live agent and graded by another model. */ checked: boolean; /** For whom the choice changes the answer. For the others one row is enough. */ split: Audience[]; first: boolean; cells: Record<Audience, BoardCell> }
/** An app on the home board. An app whose answer depends on what you ask for gets one row for each option. */
export function boardRows(view: GuideView): BoardRow[] {
  const options = view.fork?.options ?? [null]
  return options.map((option, n) => ({ id: view.id, split: AUDIENCES.filter(who => splits(view, who)), first: n === 0, name: view.name, path: option?.key ?? null, option: option?.label.replace(/\s*\([^)]*\)$/, '') ?? null, checked: view.status === 'library', cells: { me: cellOf(view, 'me', option?.key ?? null), pilot: cellOf(view, 'pilot', option?.key ?? null), everyone: cellOf(view, 'everyone', option?.key ?? null) } }))
}
const NO_APP: Record<Exclude<Guide['outcome'], 'own_app'>, [string, string]> = { self_registering: ['No app to create', 'clients register themselves'], api_key_only: ['API key', 'no OAuth app found'], server_to_server: ['Server keys', 'no user signs in'], per_customer: ['Each customer', 'their administrator creates the app'], not_found: ['Not found', 'no such product'] }
function cellOf(view: GuideView, who: Audience, variant: string | null): BoardCell {
  const r = routeFor(view, who, variant)
  if (view.outcome !== 'own_app') { const [big, small] = NO_APP[view.outcome]; return { big, small, hands: '', waits: '', work: 0, wait: null, state: 'unknown', proof: null } }
  if (!r) return { big: 'Not known', small: 'not enough evidence to say', hands: '', waits: '', work: 0, wait: null, state: 'unknown', proof: null }
  const waits = r.bar.filter(s => s.kind === 'wait'), more = /, and (?:a wait|\d+ more waits)\b.*$/.exec(r.wait.words)?.[0] ?? '', first = view.proofs[waits[0]?.proof[0] ?? r.because[0]]
  const gates = r.gates.filter(g => !(g.kind === 'eligibility' && (r.closed || /only$/.test(r.big))) && !(g.kind === 'personal' && r.big === 'Personal use only')).map(g => g.words), lead = r.small.split('; '), small = [r.level === 'review_first' && r.big !== upper(r.work.words) ? `after ${r.work.words} of work${r.wait.longer ? ', can take months' : ''}` : r.level === 'gated' && !r.closed && r.big !== 'No separate route' ? `${lead[0].startsWith('if you qualify') ? '' : `${lead[0]}; `}if you qualify, ${r.work.words} of work, then a review${/can take|one of/.test(more) ? more : ''}` : lead[1]?.startsWith('their check') ? `${lead[0]}; ${lead[1]}` : lead[0], ...gates].join('; ')
  return { big: r.big, small, hands: r.stopped ? '' : r.work.words, waits: r.level === 'review_first' || (r.level === 'gated' && !r.stopped) ? r.wait.stages.map(s => s.words).join(', then ') + more || r.wait.words : r.level === 'limited' && waits.length ? lead[1].replace('their check ', '').replace(': ', ', ') : '', work: r.bar[0]?.days ?? 0, wait: waits.length ? waits.reduce((sum, s) => sum + s.days, 0) : null,
    state: r.stopped ? 'stop' : r.level === 'unclear' ? 'unknown' : r.bar.some(s => s.kind === 'open') ? 'open' : 'bar', proof: first ? { quote: first.quote, host: first.host } : null }
}
/** Shortest wait for "Anyone" first, then unpublished waits, then closed doors. The order never changes with the switch, so the eye can follow one app. */
export const boardOrder = (a: BoardRow, b: BoardRow) => { if (a.checked !== b.checked) return a.checked ? -1 : 1; const at = (r: BoardRow) => { const c = r.cells.everyone; return c.state === 'stop' ? 1e6 : c.state === 'unknown' ? 1e5 : c.state === 'open' ? 1e4 + c.work : c.work + (c.wait ?? 0) }; return at(a) - at(b) }

export { AUDIENCE_WORDS, AUDIENCES, routeFor, splits, stepsFor, pickFrom, pageName, quoteLink, readable }
