import { createHash } from 'node:crypto'
import { checkClaim, findQuote, listHeading, withoutHeading } from '../check.ts'
import { comparable } from '../normalize.ts'
import { kindOf, siteOf, sourceOf, type OfficialSites } from '../official.ts'
import { leftAloneSince } from '../pages.ts'
import { extractPrompt, judgePrompt, markedPrompt } from '../prompts.ts'
import { repair, repairList } from '../repair.ts'
import { Extraction, JUDGED, RawClaim, Verdicts, type Claim, type Guide, type Question } from '../schema.ts'
import { BANS, AT_HOME, conditions, LIABILITY, saysNotNeeded, sentencesFor, worthShowing } from '../words.ts'
import type { LlmFailure } from '../llm.ts'
import { ask, askWhy, canThink, type ReadPage, type Run } from './context.ts'

/** From pages to facts. A model proposes, code compares every quote with the page, a second model attacks what is left. */

export type Rejected = Guide['rejected'][number]
/** `heard`: a model answered about at least one page. */
export type Facts = { claims: Claim[]; rejected: Rejected[]; heard?: boolean }

/** A model returns about twenty facts a call, however much it is given. Two pages at a time leave room for what matters on each. */
const BATCH_PAGES = 2, BATCH_CHARS = 60_000, JUDGE_AT_ONCE = 25
/** Small models return a handful a call. They get one page, with its rules pointed out. */
const small = (run: Run) => !!run.models[0]?.small

export function batches(pages: ReadPage[], most = BATCH_PAGES): ReadPage[][] {
  const out: ReadPage[][] = []
  for (const page of pages) {
    const last = out.at(-1), size = last?.reduce((n, p) => n + p.forModel.length, 0) ?? 0
    if (last && last.length < most && size + page.forModel.length <= BATCH_CHARS) last.push(page); else out.push([page])
  }
  return out
}

const STAFF = /\b(staff|employee|team member|admin(istrator)?|moderator|developer (advocate|relations|support)|community manager)\b/i
/** "Staff" is kept only when the page itself marks the writer that way, just before the quote. */
function speakerOf(raw: RawClaim, page: ReadPage, provider: string): Claim['speaker'] {
  if (kindOf(page.finalUrl) !== 'forum') return null
  if (raw.speaker !== 'staff') return raw.speaker ?? 'unknown'
  const text = comparable(page.text), at = text.indexOf(comparable(raw.quote)), before = text.slice(Math.max(0, at - 300), Math.max(0, at))
  return STAFF.test(before) || before.includes(`${provider.toLowerCase()} team`) ? 'staff' : 'unknown'
}

/** People leave their own address on forums. It proves nothing, and a guide is public. A provider's own address, on its own pages, is part of the instructions. */
export const withoutAddresses = (text: string) => text.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[address left out]')

function toClaim(run: Run, raw: RawClaim, page: ReadPage, id: string): Claim {
  const { pageId: _, ...said } = raw, sourceKind = sourceOf(page.finalUrl, run.subject.sites), hide = sourceKind === 'official_forum' || sourceKind === 'reported' ? withoutAddresses : (text: string) => text
  const rest = { ...said, statement: hide(said.statement), quote: hide(said.quote) }
  // The day a docs page was first published says little, because docs are kept up to date. A copyright line from 2017 says a lot.
  const sourceDate = sourceKind === 'official' || sourceKind === 'official_unconfirmed' ? leftAloneSince(page.text) : page.published
  return { ...rest, id, url: page.url, finalUrl: page.finalUrl, pageTitle: page.title, sourceKind, sourceDate, speaker: speakerOf(raw, page, run.subject.name),
    via: page.via as Claim['via'], fetchedAt: page.fetchedAt, pageHash: createHash('sha256').update(comparable(page.text)).digest('hex').slice(0, 16),
    context: hide((findQuote(raw.quote, page.text)?.near ?? raw.quote).slice(0, 800)), support: 'not_checked', supportNote: null, check: null }
}

/** "Not required" in a table is easily filed as a requirement. When the page's words and the model's own sentence both say it, the label was the slip. */
export const labelled = <T extends Pick<RawClaim, 'question' | 'polarity' | 'quote' | 'statement'>>(raw: T): T => raw.question === 'review_trigger' && raw.polarity === 'asserts' && saysNotNeeded(raw.statement) && /\bnot (?:required|requiring|needed|necessary)\b|n[’']t (?:need|require)|\bnot (?:need|require)/i.test(raw.quote) ? { ...raw, polarity: 'denies' } : raw

/** "You should receive a decision within a week" states a figure, though a model that looks for digits leaves it out. */
const WITHIN_A = /\bwithin (?:about |around )?an? (business day|hour|day|week|month)\b/i
/** "At most 32 characters" counts no people. Small models give such a figure the nearest unit they know, and two of them look like a disagreement. */
const HEADS = ['user', 'workspace', 'install', 'connection'], THINGS = '(?:characters?|letters?|words?|pixels?|px|[KMG]B|scopes?|permissions?|(?:active )?(?:client )?secrets?|keys?|screenshots?|images?)'
const countsThings = ({ quantity: q, quote }: Pick<RawClaim, 'quantity' | 'quote'>) => !!q && HEADS.includes(q.unit) && [q.min, q.max].some(n => n !== null && new RegExp(`\\b${n.toLocaleString('en').replace(',', ',?')}\\s?${THINGS}\\b`, 'i').test(quote))
export function figured<T extends Pick<RawClaim, 'question' | 'quote' | 'quantity'>>(raw: T): T {
  if (countsThings(raw)) return { ...raw, quantity: null }
  const unit = raw.question === 'review_time' && !raw.quantity ? WITHIN_A.exec(raw.quote)?.[1].toLowerCase().replace(' ', '_') : undefined
  return unit ? { ...raw, quantity: { min: null, max: 1, unit: unit as NonNullable<RawClaim['quantity']>['unit'], per: null } } : raw
}

/** "Only needed to share the app beyond your own organization" speaks of the very first customer. Small models file it under everyone. */
const BEYOND = /\b(?:beyond|outside)\s(?:of\s)?(?:\p{L}+\s){0,3}?(?:organi[sz]ation|workspace|company|account|team|tenant)\b/iu
export const reaching = <T extends Pick<RawClaim, 'question' | 'polarity' | 'quote' | 'audience'>>(raw: T): T => raw.question === 'review_trigger' && raw.audience === 'everyone' && raw.polarity === 'asserts' && BEYOND.test(raw.quote) ? { ...raw, audience: 'pilot' } : raw

/** "Only works for the account it was created in" shuts out customers, and never the developer's own account. */
export const outside = <T extends Pick<RawClaim, 'question' | 'access' | 'quote' | 'audience'>>(raw: T): T => raw.question === 'pre_review_access' && (raw.access === 'closed' || raw.access === 'after_review') && raw.audience !== 'everyone' && AT_HOME.test(raw.quote) ? { ...raw, audience: 'pilot' } : raw

/** "Up to 60 tickets per minute" is a limit, and says nothing about an app before its approval. */
const BEFORE = /\b(?:review|approv|verif|publish|unpublish|draft|test|sandbox|develop|trial|unlisted|private|install|user|people|account|workspace|compan|organi[sz]ation|customer|connect|authori|distribut|until|before)/i
export const filed = <T extends Pick<RawClaim, 'question' | 'quote' | 'statement'>>(raw: T): T => raw.question === 'limits_before_review' && (/\bper (?:second|minute|hour)\b/i.test(raw.quote) || !BEFORE.test(raw.quote)) ? { ...raw, question: 'rate_limits' } : raw
/** "Approval is required to use our logo" and "tell customers 30 days before you change your privacy policy" are duties, not a review of the app. */
const A_REVIEW = /\b(?:review|approv|verif|certif|vett|audit|assess|submi|permission|authori|allow-?list|partner)/i, OUR_LOGO = /\buse of\b[^.]{0,60}\b(?:(?:trade)?marks?|logos?|brand(?:ing)?)\b/i, LISTING = /\b(?:marketplace|app store|(?:app )?directory|app gallery|public(?:ly)? (?:app|listed|available)|publish(?:ed)?|listing)\b/i
export const triggers = <T extends Pick<RawClaim, 'question' | 'audience' | 'quote' | 'statement'>>(raw: T): T => raw.question !== 'review_trigger' ? raw : !A_REVIEW.test(`${raw.quote} ${raw.statement}`) || OUR_LOGO.test(raw.quote) ? { ...raw, question: 'prerequisites' }
  // A review for the public listing is not one for the developer's own account.
  : raw.audience === 'all' && LISTING.test(raw.quote) ? { ...raw, audience: 'everyone' } : raw
/** "Use it with your customers immediately, without waiting for review" says who gets in before one. Small models leave that field empty. The second look still judges it. */
const AT_ONCE = /\bwithout\b[^.]{0,60}\b(?:review|approv|submi|verif)\w*|\bimmediately\b|\bcan\b[^.]{0,80}\bbefore\b[^.]{0,40}\b(?:review|approv\w*|submi\w+)|\bno (?:review|approval)\b/i, NOT_YET = /\b(?:cannot|can[’']t|not|never|no app|prohibit\w*|forbid\w*|block\w*|only (?:after|once)|until)\b|\b(?:once|after|when|upon)\b[^.]{0,60}\b(?:approv|review|verif|publish|live)/i
export const entering = <T extends Pick<RawClaim, 'question' | 'polarity' | 'access' | 'quote'>>(raw: T): T => raw.question === 'pre_review_access' && raw.access === null && raw.polarity === 'asserts' && AT_ONCE.test(raw.quote) && !NOT_YET.test(raw.quote) ? { ...raw, access: 'before_review' } : raw
/** "To connect to 3rd party accounts, your app needs to be verified" lets others in only afterwards. With that field empty the sentence proved nothing, and the answer for customers was "not enough evidence". */
const VETTED = '(?:verified|approved|reviewed|certified|vetted)', OTHERS = /\b(?:3rd|third)[- ]part(?:y|ies)\b|\b(?:other|outside|external|additional|more)\s(?:\p{L}+\s){0,2}?(?:users?|people|accounts?|customers?|workspaces?|organi[sz]ations?|companies|teams?|merchants?|stores?|athletes?|members?)\b|\bcustomers?\b|\banyone else\b/iu
const ONLY_THEN = new RegExp(`\\b(?:apps?|applications?|integrations?)\\s(?:\\p{L}+\\s){0,2}?(?:needs?|must|ha(?:s|ve)|requires?)\\s(?:\\p{L}+\\s){0,3}?${VETTED}\\b|\\b(?:until|unless|only (?:after|once|when|if))\\b[^.]{0,60}\\b${VETTED}\\b`, 'iu')
/** "Until it is approved, only 25 other users can connect" lets 25 in today. */
const CAPPED = /\b(?:up to|only|at most|max(?:imum)?|limit(?:ed)? (?:to|of))\b[^.]{0,30}?\d/i
const saysAfterwards = (raw: Pick<RawClaim, 'question' | 'quote'>) => raw.question === 'pre_review_access' && OTHERS.test(raw.quote) && ONLY_THEN.test(raw.quote) && !CAPPED.test(raw.quote)
/** The first customer is somebody else too, so the rule begins there. Only a sentence about a public listing speaks of everyone. */
export const verifiedFirst = <T extends Pick<RawClaim, 'question' | 'access' | 'quote' | 'audience'>>(raw: T): T => raw.access !== 'before_review' && raw.access !== 'closed' && saysAfterwards(raw) ? { ...raw, access: 'after_review', audience: raw.audience === 'everyone' && LISTING.test(raw.quote) ? 'everyone' : 'pilot' } : raw
/** Stars and comments of customers are called reviews too. "After 5 reviews your rating is shown" is not about getting an app approved. */
const RATINGS = /\bratings?\b|\b(?:leave|write|positive|negative|customer|user|poor|good|\d+)\s(?:an?\s)?(?:app\s)?reviews?\b/i, ABOUT_REVIEW: Question[] = ['review_trigger', 'review_steps', 'review_time', 'limits_before_review', 'pre_review_access']
export const aboutRatings = (raw: Pick<RawClaim, 'question' | 'quote'>) => ABOUT_REVIEW.includes(raw.question) && RATINGS.test(raw.quote) && !/\b(?:approv|submi|reject)/i.test(raw.quote)

/** "The Usage API gives access to usage data of our AI" mentions AI and rules nothing. */
const A_RULE = /\b(?:must|shall|should|not|never|only|cannot|prohibit\w*|forbid\w*|restrict\w*|requir\w*|permission|permitted|consent|without|agree\w*|responsib\w*|disclos\w*|allowed|compl(?:y|iance)|need)\b|n[’']t\b/i
const noRule = (raw: Pick<RawClaim, 'question' | 'quote'>) => raw.question === 'ai_rules' && !A_RULE.test(raw.quote)

/** "Enter the Redirect URI as https://api.other-platform.com/callbacks" is right for that platform's customers. Whoever enters it here gets a sign-in that Composio cannot finish, and an app that trusts a stranger's address. */
const BACK_TO = /https?:\/\/[^\s"'`<>()[\]\\]+/g, MADE_UP = /your|example|sample|demo|acme|ngrok|tunnel|domain|company|website|(?:^|[.-])(?:my|our|some|app|site|test|client|partner)(?:[.-]|app|site)|\.(?:test|invalid)$/i
export const goesElsewhere = (raw: Pick<RawClaim, 'quote' | 'statement'>, sites: OfficialSites) => /callback|redirect/i.test(`${raw.quote} ${raw.statement}`) && (`${raw.quote} ${raw.statement}`.match(BACK_TO) ?? []).some(url => {
  if (!siteOf(url) || sourceOf(url, sites) !== 'reported') return false
  const { hostname, pathname } = new URL(url)
  return /callback|redirect|oauth|auth/i.test(pathname) && !MADE_UP.test(hostname)
})

/** A cap on damages is no price, and "please complete the reCAPTCHA" is the text of a form. Both stood in a real guide as things to know. */
export const beside = (raw: Pick<RawClaim, 'question' | 'quote'>) => ((raw.question === 'cost' || raw.question === 'common_errors') && LIABILITY.test(raw.quote)) || /\b(?:complete|solve|pass) (?:the|this|a) (?:re)?captcha\b/i.test(raw.quote)

/** A line of a list keeps to its own words, and below "You shall not:" it is a rule that holds, not the denial of one. */
function fromList(raw: RawClaim, page: ReadPage | undefined): RawClaim {
  if (!page) return raw
  const quote = withoutHeading(raw.quote, page.text), top = raw.polarity === 'denies' ? listHeading(quote, page.text) : null
  return { ...raw, quote, ...(top && BANS.test(top) && { polarity: 'asserts' as const }) }
}

/** Keeps what the pages really say. A quote found on another page of the batch moves there. `had`: facts from an earlier reading of the same pages. */
export function check(run: Run, raws: RawClaim[], pages: ReadPage[], had: Claim[] = []): Facts {
  const claims: Claim[] = [], rejected: Rejected[] = [], count = new Map<string, number>(), seen = new Set(had.map(c => `${c.question}|${comparable(c.quote)}`))
  for (const c of had) { const [page, n] = c.id.split('.'); count.set(page, Math.max(count.get(page) ?? 0, Number(n))) }
  for (const raw of raws.map(r => fromList(r, pages.find(p => p.id === r.pageId))).filter(r => !aboutRatings(r) && !noRule(r) && !beside(r) && !goesElsewhere(r, run.subject.sites)).map(r => outside(verifiedFirst(entering(triggers(filed(reaching(figured(labelled(r)))))))))) {
    const named = pages.find(p => p.id === raw.pageId)
    let reason = named ? checkClaim(raw, named.text) : 'quote_not_on_page', page = named
    if (reason === 'quote_not_on_page') { const other = pages.find(p => p !== named && checkClaim(raw, p.text) === null); if (other) { page = other; reason = null } }
    if (reason || !page) { rejected.push({ statement: raw.statement, reason: reason ?? 'quote_not_on_page', url: (page ?? pages[0]).finalUrl }); continue }
    const same = `${raw.question}|${comparable(raw.quote)}`
    // "For AI agents: the docs index is at /llms.txt" stands on every page of some docs. It is a signpost, not a rule.
    if (seen.has(same) || /\bllms(?:-full)?\.txt\b/i.test(raw.quote)) continue
    seen.add(same)
    const n = (count.get(page.id) ?? 0) + 1; count.set(page.id, n)
    claims.push(toClaim(run, raw, page, `${page.id}.${n}`))
  }
  return { claims, rejected }
}

/** The second look. "No" removes a fact; "narrowed" replaces its wording, if the new wording also passes the number check. How to invite a tester stays a fact when only the claim that testers can connect today falls. */
async function challenge(run: Run, facts: Facts, wrote: Map<string, string>): Promise<Facts> {
  const items = facts.claims.filter(c => JUDGED.includes(c.question) || c.polarity === 'denies').sort((a, b) => JUDGED.indexOf(a.question) - JUDGED.indexOf(b.question))
  // Small models share the reading. Each gets the facts of the other one to argue against.
  const writers = small(run) ? [...new Set(items.map(c => wrote.get(c.id)))] : [undefined], whole = (writer?: string) => writers.length > 1 ? items.filter(c => wrote.get(c.id) === writer) : items
  const groups = writers.flatMap(writer => { const own = whole(writer); return Array.from({ length: Math.ceil(own.length / JUDGE_AT_ONCE) }, (_, i) => ({ group: own.slice(i * JUDGE_AT_ONCE, (i + 1) * JUDGE_AT_ONCE), writer })) })
  const answers = await Promise.all(groups.map(async ({ group, writer }) => repair(Verdicts, await ask(run, { stage: 'judge', prompt: judgePrompt(group), schema: Verdicts, timeoutMs: 65_000, ...(writer && { avoid: writer }) }))))
  const verdicts = new Map(answers.flatMap(a => a.data ? a.data.verdicts.map(v => [v.id, v] as const) : []))
  if (verdicts.size) run.coverage.judged = true
  const claims: Claim[] = [], rejected = [...facts.rejected]
  for (const found of facts.claims) {
    const verdict = items.includes(found) ? verdicts.get(found.id) : undefined, claim = verdict?.accessHolds === false && !(found.access === 'after_review' && saysAfterwards(found)) ? { ...found, access: null } : found
    if (!verdict) { claims.push(claim); continue }
    if (verdict.verdict === 'yes') { claims.push({ ...claim, support: 'yes' }); continue }
    const narrower = verdict.verdict === 'narrowed' && verdict.fixed ? { ...claim, statement: verdict.fixed.slice(0, 300), support: 'narrowed' as const, supportNote: `First written as: ${claim.statement}` } : null
    if (narrower && checkClaim(narrower, claim.context) === null) claims.push(narrower)
    else rejected.push({ statement: claim.statement, reason: 'second_look_said_no', url: claim.finalUrl })
  }
  return { claims, rejected }
}

const RULE_QUESTIONS: Question[] = ['pre_review_access', 'review_trigger', 'review_time', 'limits_before_review', 'eligibility', 'review_steps', 'create_app', 'redirect_rules', 'cost', 'irreversible', 'ai_rules', 'token_lifetime']
/** With no model, sentences are found by word rules and shown as they stand. Nothing is concluded from them. */
export function byRules(run: Run, pages: ReadPage[]): Facts {
  const raws = RULE_QUESTIONS.flatMap(question => pages.filter(p => sourceOf(p.finalUrl, run.subject.sites).startsWith('official'))
    .flatMap(p => sentencesFor(question, p.text, 4).filter(s => worthShowing(question, s)).slice(0, 2).map(s => ({ question, audience: 'all' as const, appliesTo: 'as written on the page', product: null, statement: s.slice(0, 300), quote: s.slice(0, 300), pageId: p.id, quantity: null, polarity: 'asserts' as const, access: null, pageDate: null, speaker: null }))).slice(0, 5))
  const facts = check(run, raws, pages)
  return { claims: facts.claims.map(c => ({ ...c, supportNote: 'Found by word rules. No model has read it.' })), rejected: [] }
}

export async function findFacts(run: Run, pages: ReadPage[]): Promise<Facts> {
  if (!pages.length) return { claims: [], rejected: [] }
  if (!canThink(run)) return byRules(run, pages)
  const wrote = new Map<string, string>()
  const parts = await Promise.all(batches(pages, small(run) ? 1 : BATCH_PAGES).map(async batch => {
    let { raws, reason, model } = await askAbout(run, batch)
    if (!raws && reason && SMALLER_HELPS.includes(reason) && batch.length > 1 && !run.signal.aborted) { const singles = (await Promise.all(batch.map(p => askAbout(run, [p])))).map(s => s.raws); raws = singles.some(Boolean) ? singles.flatMap(s => s ?? []) : null }
    if (!raws) { run.coverage.skipped.push(`facts from ${batch.map(p => p.finalUrl).join(', ')}`); return { claims: [], rejected: [], heard: false } }
    return { ...announce(run, signed(check(run, raws, batch), wrote, model)), heard: true }
  }))
  return { ...await challenge(run, { claims: parts.flatMap(p => p.claims), rejected: parts.flatMap(p => p.rejected) }, wrote), heard: parts.some(p => p.heard) }
}
/** Remembers which model wrote each fact, so that another one can doubt it. */
function signed(facts: Facts, wrote: Map<string, string>, model?: string): Facts { if (model) for (const c of facts.claims) wrote.set(c.id, model); return facts }

/** One page alone may still work where two did not. A model that is over its limit or too slow would only get more to do. */
const SMALLER_HELPS: LlmFailure[] = ['too_long', 'schema', 'refusal']
async function askAbout(run: Run, batch: ReadPage[], again = false): Promise<{ raws: RawClaim[] | null; reason: LlmFailure | null; model?: string }> {
  const { name, site, sites } = run.subject
  const parts = batch.map(p => ({ id: p.id, url: p.finalUrl, kind: sourceOf(p.finalUrl, sites).replace('_', ' '), text: p.forModel }))
  const marked = small(run) && !again && batch.length === 1 ? conditions(batch[0].forModel) : null, prompt = marked ? markedPrompt(name, site, parts[0], marked, run.boundary) : extractPrompt(name, site, parts, run.boundary, again)
  // One of the small models sometimes returns nothing for a page full of rules.
  const enough = marked && ((value: unknown) => ((value as { claims?: unknown[] }).claims?.length ?? 0) >= Math.min(4, Math.floor(marked.length / 3)))
  const { value, reason, model } = await askWhy(run, { stage: 'extract', prompt, schema: Extraction, timeoutMs: again || small(run) ? 45_000 : 75_000, ...(enough && { enough }) })
  return { raws: value ? repairList(RawClaim, (value as { claims?: unknown }).claims).good : null, reason, model }
}
function announce(run: Run, facts: Facts): Facts {
  for (const c of facts.claims) run.tell({ type: 'claim', claim: { id: c.id, question: c.question, statement: c.statement, quote: c.quote, url: c.finalUrl, sourceKind: c.sourceKind } })
  run.tell({ type: 'checked', passed: facts.claims.length, rejected: facts.rejected.length, out: facts.rejected.slice(0, 12) })
  return facts
}

/** Conditions on the provider's own pages that no fact covers yet. */
export function unused(page: ReadPage, claims: Claim[], most?: number): string[] {
  const used = claims.filter(c => c.finalUrl === page.finalUrl).map(c => comparable(c.quote))
  return conditions(page.forModel, most).filter(passage => { const p = comparable(passage); return !used.some(q => q.includes(p)) && used.filter(q => p.includes(q)).reduce((n, q) => n + q.length, 0) < p.length / 2 })
}

const AGAIN_PASSAGES = 40, AGAIN_SMALL = 14
/** The second reading. In our tests most of what a guide missed stood on a page the agent had read: the model had passed over it. So code points at each such passage and asks again. */
export async function readAgain(run: Run, pages: ReadPage[], claims: Claim[]): Promise<Facts> {
  if (!canThink(run)) return { claims: [], rejected: [] }
  const seen = new Set<string>(), left = pages.filter(p => sourceOf(p.finalUrl, run.subject.sites).startsWith('official'))
    .map(p => ({ ...p, passages: unused(p, claims).filter(s => { const key = comparable(s); return !seen.has(key) && !!seen.add(key) }) })).filter(p => p.passages.length)
  const groups: (typeof left)[] = [], most = small(run) ? AGAIN_SMALL : AGAIN_PASSAGES
  for (const page of left) { const last = groups.at(-1); if (last && last.reduce((n, p) => n + p.passages.length, 0) + page.passages.length <= most) last.push(page); else groups.push([page]) }
  const wrote = new Map<string, string>(), parts = await Promise.all(groups.map(async group => {
    const { raws, model } = await askAbout(run, group.map(p => ({ ...p, forModel: p.passages.join('\n[...]\n') })), true)
    return { ...announce(run, signed(check(run, raws ?? [], group, claims), wrote, model)), heard: !!raws }
  }))
  return { ...await challenge(run, { claims: parts.flatMap(p => p.claims), rejected: parts.flatMap(p => p.rejected) }, wrote), heard: parts.some(p => p.heard) }
}
