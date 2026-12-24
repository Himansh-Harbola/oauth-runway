import { closingFacts } from '../closing.ts'
import { decides } from '../levels.ts'
import { aboutBuilding } from '../official.ts'
import { comparable } from '../normalize.ts'
import { gapPrompt } from '../prompts.ts'
import { repair } from '../repair.ts'
import { GAP_ORDER, GapPlan, type Claim, type Guide, type Question } from '../schema.ts'
import { comesClose, promise, sentencesFor } from '../words.ts'
import { ask, canThink, search, type ReadPage, type Run } from './context.ts'
import { rank, type Candidate } from './discover.ts'
import { samePage } from '../pages.ts'
import { fewOutsiders } from './select.ts'

/** One more look for the questions that decide a verdict and have no answer yet. */

export function openQuestions(claims: Claim[]): Question[] {
  // How to invite a tester is filed here too, and does not say that testers can connect.
  const answered = (q: Question) => claims.some(c => c.question === q && decides(c) && (q !== 'pre_review_access' || c.access !== null))
  return [...(answered('auth_type') || answered('create_app') ? [] : ['auth_type' as const]), ...GAP_ORDER.filter(q => !answered(q))]
}

const has = (claims: Claim[], q: Question, test: (c: Claim) => boolean = () => true) => claims.some(c => c.question === q && decides(c) && test(c))
const INVITED = /\b(?:test(?:er| user| account)s?|beta|invit\w+|collaborators?|allow-?list\w*|added by hand)\b/i, HEADS: string[] = ['user', 'workspace', 'install', 'connection']
const TIMED = /\b(?:minutes?|hours?|days?|weeks?|months?|immediate\w*|instant\w*|automatic\w*)\b/i
/** What to look for next. "Review times vary" is an answer for the reader, but the figure may stand one page further. A review that nobody explained is open too. */
export function worthAsking(claims: Claim[]): Question[] {
  const open = openQuestions(claims)
  // Knowing how the developer's own account connects says nothing about the first customer's.
  if (!open.includes('pre_review_access') && !has(claims, 'limits_before_review', c => c.audience !== 'me') && !has(claims, 'pre_review_access', c => c.audience !== 'me')) open.unshift('pre_review_access')
  // One door is shut for customers. Which door is open for them is still the question.
  const others = (access: Claim['access'][]) => has(claims, 'pre_review_access', c => c.audience !== 'me' && access.includes(c.access))
  if (!open.includes('pre_review_access') && others(['closed']) && !others(['before_review', 'after_review'])) open.unshift('pre_review_access')
  if (!open.includes('review_time') && !has(claims, 'review_time', c => c.quantity !== null || TIMED.test(c.quote))) open.push('review_time')
  if (has(claims, 'review_trigger', c => c.polarity === 'asserts') && !has(claims, 'review_steps')) open.push('review_steps')
  // "You can invite test users" is half an answer. How many is the other half, and it often stands one page further.
  if (!open.includes('limits_before_review') && has(claims, 'pre_review_access', c => INVITED.test(c.statement)) && !claims.some(c => decides(c) && !!c.quantity && HEADS.includes(c.quantity.unit))) open.push('limits_before_review')
  return open
}

/** "Connected apps creation is restricted as of Spring '26": the provider itself says that the way we found is closing, so there is a newer one to find. */
const CLOSING = /\b(?:no longer|retir\w*|deprecat\w*|legacy|sunset\w*|discontinu\w*|restricted|replaced|superseded|phas(?:ed|ing) out)\b/i
/** "New requests will no longer be accepted" is filed under who may apply. */
const NO_ENTRY = /\b(?:no longer|not|stopp?ed|closed)\b[^.]{0,60}\b(?:accept\w*|new (?:apps?|applications?|requests?|registrations?|developers?|sign-?ups?))\b|\bnew (?:apps?|applications?|requests?|registrations?|developers?|sign-?ups?)\b[^.]{0,80}\b(?:no longer|closed|ended|paused|suspended)\b/i
export const closingWays = (claims: Claim[]) => { const news = closingFacts(claims); return claims.filter(c => news.includes(c) || (decides(c) && ((c.question === 'create_app' && CLOSING.test(c.quote)) || (c.question === 'eligibility' && NO_ENTRY.test(c.quote))))) }
/** While one of these is open there is no verdict at all, so it is worth asking twice. */
const VERDICT: Question[] = ['auth_type', 'pre_review_access', 'review_trigger']
export const verdictOpen = (claims: Claim[]) => openQuestions(claims).some(q => VERDICT.includes(q))

/** Pages that say what to hand in, prove or choose. The page about the review links to them, and they hold the hard limits. */
const DEEPER = /submi(?:t|ssion)|(?<!p)review|approv|verif|checklist|requirement|before[- ]you|prerequisite|go(?:ing)?[- ]?live|production|publish|distribut|launch|reject|\bfaqs?\b|eligib|test[- ]?(?:users?|mode)|testers|sandbox|credentials|shar(?:e|ing)[- ](?:your[- ]|an?[- ])?(?:apps?|integrations?)|(?:private|unlisted|custom)[- ](?:apps?|integrations?)/i
/** One page for each call of the API. "Submit parallel requests" is not about handing in an app. */
const ONE_CALL = /\/(?:api[-_])?references?\/(?!.*(?:oauth|auth))/i
const DOORS = 4

export async function planGap(run: Run, claims: Claim[], pages: ReadPage[], candidates: Candidate[], most = 8): Promise<Candidate[]> {
  const open = worthAsking(claims), closing = closingWays(claims)
  if (!canThink(run)) return []
  const read = new Set([...run.opened.keys()].map(samePage)), links = pages.flatMap(p => p.links.map(l => ({ url: l.href, title: l.text, excerpt: '' })))
  const left = candidates.filter(c => !read.has(samePage(c.url))).sort((a, b) => b.score - a.score).slice(0, 24)
  const linked = rank(run, links).filter(c => c.source.startsWith('official') && aboutBuilding(c.url) && promise(c).topics.length && !read.has(samePage(c.url)) && !left.some(x => samePage(x.url) === samePage(c.url))).slice(0, 24)
  const unread = [...left, ...linked].map((c, i) => ({ ...c, id: `n${i + 1}` }))
  const doors = unread.filter(c => c.source === 'official' && aboutBuilding(c.url) && !ONE_CALL.test(c.url) && DEEPER.test(`${c.title} ${new URL(c.url).pathname}`)).sort((a, b) => b.score - a.score).slice(0, DOORS)
  // Nothing decisive is open: no search and no model call, just the pages behind the ones we read.
  if (!open.length && !closing.length) return doors
  const known = claims.filter(c => c.question === 'create_app' || c.question === 'review_trigger').slice(0, 8).map(c => c.statement)
  const price = !pages.some(p => promise({ url: p.finalUrl, title: p.title, excerpt: '' }).topics.includes('cost'))
  const prompt = gapPrompt(run.subject.name, { open, price, closing: closing.map(c => c.quote).slice(0, 2), known, searches: run.coverage.searches.filter(s => s.ok), read: pages.map(p => p.finalUrl), unreadable: run.coverage.pages.filter(p => p.via === 'unreadable').map(p => ({ url: p.url, reason: p.reason ?? 'failed' })), unread }, run.boundary)
  const plan = repair(GapPlan, await ask(run, { stage: 'gap', prompt, schema: GapPlan, timeoutMs: 15_000 }))
  if (!plan.data) return doors
  const found = await Promise.all(plan.data.queries.slice(0, 3).map(q => search(run, { objective: q.text, queries: [q.text], max: 6, ...(q.officialOnly ? { site: run.subject.docs } : {}) })))
  const chosen = plan.data.readIds.map(id => unread.find(c => c.id === id)).filter((c): c is Candidate => !!c)
  const fresh = rank(run, found.flatMap(f => f.hits)).filter(c => c.source !== 'composio' && (!c.source.startsWith('official') || aboutBuilding(c.url)) && !read.has(samePage(c.url)) && !chosen.some(x => samePage(x.url) === samePage(c.url))).map(c => ({ ...c, id: '' }))
  // The model's picks and the best new find take turns, so neither a weak pick nor a weak search fills every place.
  const picks = chosen.slice(0, 5), inTurn = [...picks, ...fresh].flatMap((_, i) => [picks[i], fresh[i]].filter(Boolean))
  const wanted = fewOutsiders(inTurn, 1), behind = doors.filter(d => !wanted.slice(0, most - DOORS).some(w => samePage(w.url) === samePage(d.url)))
  return [...wanted.slice(0, most - behind.length), ...behind]
}

/** "Unverified information about a user account" has the words of a review and is not about an app. */
const AN_APP = /\b(?:apps?|applications?|integrations?|clients?|connectors?|bots?|plug-?ins?|extensions?)\b/i
/** Before a question is shown as "not found", the provider's pages that gave us facts are searched for its usual words. */
export function whatIsLeft(claims: Claim[], pages: ReadPage[]): Guide['openQuestions'] {
  const useful = pages.filter(p => claims.some(c => c.finalUrl === p.finalUrl && c.sourceKind.startsWith('official'))), used = claims.map(c => comparable(c.quote))
  const isUsed = (sentence: string) => { const s = comparable(sentence); return used.some(q => q.includes(s) || s.includes(q)) }
  // Where nobody outside can connect before the approval, there is no limit to look for.
  const shut = has(claims, 'pre_review_access', c => c.access !== null && c.access !== 'before_review' && c.audience !== 'me')
  // Money and rules for AI decide nothing about the route, but a reader has to know that we found nothing on them.
  const silent = (['cost', 'ai_rules'] as const).filter(q => !claims.some(c => c.question === q))
  return [...openQuestions(claims).filter(q => !(q === 'limits_before_review' && shut)), ...silent].map(question => ({ question, seenOn: useful.flatMap(p => sentencesFor(question, p.text, 6).filter(s => !isUsed(s) && comesClose(question, s) && (question !== 'pre_review_access' || AN_APP.test(s))).slice(0, 1).map(sentence => ({ url: p.finalUrl, sentence }))).slice(0, 2) }))
}
