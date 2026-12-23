import { STAGES, type Run, type RunEvent, type StageName } from '../../lib/events.ts'
import { HEADINGS } from '../../lib/pick.ts'
import type { Guide, Question } from '../../lib/schema.ts'
import { pageName } from '../../lib/quote.ts'

/**
 * From the list of things that happened to what the page shows. No clock and no drawing here, so every case can be tested.
 * Some stages end without a word. What that means is worked out from the stages around them.
 */

type Phase = 'working' | 'ready' | 'which_site' | 'failed' | 'interrupted'
/** One thing that happened. `where` names the site or service. */
export type Detail = { seq: number; kind: 'search' | 'page' | 'probe' | 'pause' | 'switch'; text: string; href: string | null; where: string | null; side: string | null; bad: boolean }
/** One reading by the model: how many of its facts passed the quote check, and the pages they came from. */
export type Reading = { seq: number; kept: number; out: number; pages: string[] }
/** The news one by one, as the page plays it: a search, a page, a fact, a fact that was thrown out. */
export type News = { seq: number; kind: 'site' | 'search' | 'page' | 'fact' | 'out' | 'probe' | 'model'; text: string; about: string; host: string | null; bad: boolean }
/** What did not make it into the guide, and why. `times` when the same thing happened again. */
export type Out = { seq: number; kind: 'fact' | 'page' | 'search'; text: string; why: string; href: string | null; times: number }
export type Stop = {
  stage: StageName; title: string; state: 'done' | 'now' | 'later' | 'skipped' | 'failed'
  /** When it began, if it is still going. Once it has ended, how long it took. */
  since: string | null; seconds: number | null; began: string | null
  sum: string | null; trouble: string | null; details: Detail[]; readings: Reading[]
}
type Of<T extends RunEvent['type']> = Extract<RunEvent, { type: T }>
export type Fact = Of<'claim'>['claim'] & { seq: number }
export type Story = {
  phase: Phase; site: string | null; stops: Stop[]
  facts: number; groups: { question: Question; heading: string; facts: Fact[] }[]; probes: Of<'probe'>[]
  /** Every fact, newest first. */
  stream: Fact[]
  /** What the first reading left open, once it is over. */
  open: string[]
  pages: number; thrown: number; outs: Out[]; factsOn: Map<string, number>
  /** Every page that was opened, and how many results the searches brought. */
  opened: Of<'page'>[]; results: number; news: News[]
  asks: Of<'needs_site'> | null; message: string | null; result: Guide['status'] | 'not_found' | null; lastNews: string
}

/** So many lines of a list are shown before the rest is folded away. */
export const FEW = 3

const only = <T extends RunEvent['type']>(events: RunEvent[], type: T) => events.filter((e): e is Of<T> => e.type === type)
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
export const many = (n: number, one: string, more = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`
const list = (words: string[]) => words.length < 2 ? words.join() : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '')

/** Why a search service or a model gave us nothing. */
const WHY: Record<string, string> = {
  rate_limited: 'is over its limit', rate_limit: 'is over its limit', unauthorized: 'refused our key', bad_key: 'refused our key', no_credit: 'is out of credit',
  timeout: 'took too long', refusal: 'declined to answer', too_long: 'gave too long an answer', schema: 'gave an answer we could not use', unavailable: 'is not available',
}
const why = (reason: string | null) => WHY[reason ?? ''] ?? 'gave an error'

/** The pipeline joins several wordings of one search with a dot, and notes when only one site was searched. */
function wordsOf(query: string): string {
  const site = query.match(/ \(only ([^)]+)\)$/)
  return (site ? query.slice(0, site.index) : query).split(' · ').map(q => `“${q}”`).join(', ') + (site ? `, only on ${site[1]}` : '')
}

/** Newest first: what just happened is on top, and older lines are the ones that get folded away. */
function detailsOf(own: RunEvent[]): Detail[] {
  const line = (e: RunEvent, text: string, more: Partial<Detail> = {}): Detail[] => [{ seq: e.seq, kind: e.type as Detail['kind'], text, href: null, where: null, side: null, bad: false, ...more }]
  return own.flatMap((e, i) => {
    if (e.type === 'search') return line(e, wordsOf(e.query), e.ok ? { where: e.provider, side: many(e.results, 'result') } : { side: `failed: ${e.provider} ${why(e.reason)}`, bad: true })
    if (e.type === 'page') return line(e, pageName(e.title, e.url), { href: e.url, where: hostOf(e.url), ...(e.ok ? { side: many(e.words, 'word') } : { side: `not read: ${e.reason ?? 'no reason given'}`, bad: true }) })
    if (e.type === 'probe' && e.found) return line(e, e.note)
    if (e.type === 'pause') return line(e, `Every search service is over its limit. Asking again after ${many(e.seconds, 'second')}.`, { bad: true })
    // A search that moved to another service is already told by the failed line and the one after it.
    const before = own[i - 1]
    if (e.type === 'switch' && !(before?.type === 'search' && before.provider === e.from)) return line(e, `${e.from} ${why(e.reason)}. Asked ${e.to} instead.`, { bad: true })
    return []
  }).reverse()
}

/** A run may say which facts it threw out. Older ones only say how many. */
type Checked = Of<'checked'> & { out?: { statement: string; reason: string; url: string }[] }
const PLAIN: [RegExp, (n: string) => string][] = [
  [/^quote_not_on_page/, () => 'its sentence is not on the page'], [/^quote_too_long/, () => 'its quote is too long to be one sentence'],
  [/^statement_adds_number_(.+)/, n => `it says ${n}, and its sentence does not`], [/^number_(.+)_not_in_quote/, n => `it says ${n}, and its sentence does not`],
  [/^unit_not_in_quote/, () => 'its sentence gives no such length of time'], [/^not_a_review_time/, () => 'its sentence is not about a review'],
  [/^denial_without_sentence/, () => 'it says "not", and its sentence does not'], [/^second_look_said_no/, () => 'a second model found that its sentence does not say so'],
]
const plain = (reason: string) => { for (const [test, words] of PLAIN) { const hit = reason.match(test); if (hit) return words(hit[1] ?? '') } return 'it did not pass the quote check' }

/** The facts between two checks belong to one reading, because they are told in one go. */
function readingsOf(all: RunEvent[], names: Map<string, string>): Map<number, Reading> {
  const out = new Map<number, Reading>()
  let pages = new Set<string>()
  for (const e of all) {
    if (e.type === 'claim') pages.add(names.get(pageKey(e.claim.url)) ?? hostOf(e.claim.url))
    if (e.type === 'checked') { out.set(e.seq, { seq: e.seq, kept: e.passed, out: e.rejected, pages: [...pages] }); pages = new Set() }
  }
  return out
}
export const pageKey = (url: string) => url.replace(/#.*$/, '').replace(/\/$/, '')

/** Everything that was thrown out or could not be read, newest first. The same trouble with the same service is one line. */
function outsOf(events: RunEvent[], readings: Map<number, Reading>): Out[] {
  const outs = new Map<string, Out>(), add = (key: string, o: Omit<Out, 'times'>) => { const had = outs.get(key); outs.set(key, { ...o, times: (had?.times ?? 0) + 1 }) }
  for (const e of events) {
    if (e.type === 'checked' && e.rejected) {
      const told = (e as Checked).out ?? [], pages = readings.get(e.seq)?.pages ?? []
      for (const o of told) add(`${e.seq}${o.statement}`, { seq: e.seq, kind: 'fact', text: o.statement, why: plain(o.reason), href: o.url })
      if (!told.length) add(`${e.seq}`, { seq: e.seq, kind: 'fact', text: many(e.rejected, 'fact'), why: `${e.rejected === 1 ? 'Its sentence was' : 'Their sentences were'} not on the page, or did not say the same.${pages.length ? ` From the reading of ${list(pages.slice(0, 2).map(p => `“${p}”`))}.` : ''}`, href: null })
    }
    if (e.type === 'page' && !e.ok) add(e.url, { seq: e.seq, kind: 'page', text: pageName(e.title, e.url), why: `not read: ${e.reason ?? 'no reason given'}`, href: e.url })
    if (e.type === 'search' && !e.ok) add(e.provider + e.reason, { seq: e.seq, kind: 'search', text: e.provider, why: why(e.reason), href: null })
  }
  const order = { fact: 0, page: 1, search: 2 }
  return [...outs.values()].sort((a, b) => order[a.kind] - order[b.kind] || b.seq - a.seq)
}

function newsOf(events: RunEvent[]): News[] {
  return events.flatMap((e): News[] => {
    const say = (kind: News['kind'], text: string, about: string, more: Partial<News> = {}): News[] => [{ seq: e.seq, kind, text, about, host: null, bad: false, ...more }]
    if (e.type === 'identity') return say('site', e.site, 'The website the agent works with', { host: e.site })
    if (e.type === 'search') return say('search', wordsOf(e.query), e.ok ? `Search, ${many(e.results, 'result')}` : `Search failed: ${e.provider} ${why(e.reason)}`, { bad: !e.ok })
    if (e.type === 'page') return say('page', pageName(e.title, e.url), e.ok ? `Page read, ${many(e.words, 'word')}` : `Page not read: ${e.reason ?? 'no reason given'}`, { host: hostOf(e.url), bad: !e.ok })
    if (e.type === 'probe' && e.found) return say('probe', e.note, 'Checked at the source')
    if (e.type === 'claim') return say('fact', e.claim.quote, HEADINGS[e.claim.question] ?? 'Fact', { host: hostOf(e.claim.url) })
    if (e.type === 'checked' && e.rejected) return say('out', `${many(e.rejected, 'fact')} thrown out. ${e.rejected === 1 ? 'Its sentence was' : 'Their sentences were'} not on the page, or did not say the same.`, 'Quote check', { bad: true })
    if (e.type === 'switch' && !SEARCHES.test(e.from)) return say('model', `${e.from} ${why(e.reason)}`, `Asked ${e.to} instead`)
    return []
  })
}
/** The search services by name, to tell them from the models. */
const SEARCHES = /^(?:Parallel|Exa|Tavily|Brave|Jina|Firecrawl|Serper)\b/i

const FOUND: Record<string, (site: string) => string> = {
  typed_site: site => `${site}, the website that was given.`,
  two_hints: site => `${site}, matched in at least two ways.`,
  unconfirmed: site => `${site}. Only its address and its home page carry the name, so please check that it is the right company.`,
}

/** What a stage does, for as long as it has nothing to count. */
const DOING: Partial<Record<StageName, string>> = {
  identify: 'Looking up its website and opening the home page.',
  discover: 'Asking search in several ways, and looking for sign-in details that the app publishes.',
  read: 'Opening the most promising pages, up to six at a time.',
  extract: 'A quote is compared with its page before the fact is kept. The first facts take a while.',
  gap: 'Reading the pages once more, for what the first pass missed.',
  write: 'First who can connect and when, then the steps. This part has no news until it is finished.',
}

/** The numbers under a stop, from whatever kinds of news it had. */
function sumOf(stage: StageName, own: RunEvent[], state: Stop['state'], thinks: boolean): string | null {
  const found = only(own, 'identity').at(-1)
  if (found) return FOUND[found.how]?.(found.site) ?? found.site
  const open = only(own, 'open').at(-1), searches = only(own, 'search').filter(s => s.ok), pages = only(own, 'page').filter(p => p.ok), checks = only(own, 'checked')
  const topics = open && list(open.questions.map(q => lower(HEADINGS[q as Question] ?? q)))
  const thrown = sum(checks.map(c => c.rejected)), parts = [
    topics && (state === 'skipped' ? `Still open: ${topics}.` : `${state === 'now' ? 'Looking' : 'Looked'} again for: ${topics}.`),
    searches.length && `${many(searches.length, 'search', 'searches')}, ${many(sum(searches.map(s => s.results)), 'result')}.`,
    pages.length && `${pages.length}${stage === 'gap' ? ' more' : ''} ${pages.length === 1 ? 'page' : 'pages'} read, ${many(sum(pages.map(p => p.words)), 'word')}.`,
    checks.length && `${many(sum(checks.map(c => c.passed)), 'fact')} kept, ${thrown ? `${thrown} thrown out by the quote check` : 'none thrown out'}.`,
    checks.length && thinks && state === 'now' && 'The ones that matter most are challenged again before this step ends.',
  ].filter(Boolean)
  if (parts.length) return parts.join(' ')
  if (stage === 'extract' && !thinks && state !== 'later') return 'Fixed rules pick out sentences, because no model is set up on this server.'
  if (stage === 'extract' && state === 'done') return 'No facts were kept from these pages.'
  return state === 'now' ? DOING[stage] ?? null : null
}

function troubleOf(own: RunEvent[], state: Stop['state']): string | null {
  const searches = only(own, 'search'), failed = searches.filter(s => !s.ok).length, unread = only(own, 'page').filter(p => !p.ok).length
  if (failed && failed === searches.length && state !== 'now') return 'Search did not answer. That is a failed search, not a finding.'
  return [failed && `${many(failed, 'attempt')} failed.`, unread && `${unread} could not be read.`].filter(Boolean).join(' ') || null
}

type Step = Of<'stage'>
/** Without a model these can never happen, so the page says so from the first second. */
const NEEDS_MODEL: StageName[] = ['gap', 'write', 'compute']

/** How a stage stands, from the last thing it said about itself. */
function stateOf(stage: StageName, last: Step | undefined, { phase, passed, result, thinks }: { phase: Phase; passed: boolean; result: Story['result']; thinks: boolean }): Stop['state'] {
  if (!last) return passed || (!thinks && NEEDS_MODEL.includes(stage)) ? 'skipped' : 'later'
  if (last.state === 'start') return phase === 'working' ? 'now' : 'failed'
  // The last two stages report "done" even with nothing to show for it. The kind of guide they left behind tells the truth.
  if (stage === 'write' && result === 'partial') return 'failed'
  if (stage === 'compute' && result === 'rules_only') return 'skipped'
  return last.state
}

/** Why a stop was cut short or left out, when the run gave no reason itself. */
function noteOf(stage: StageName, state: Stop['state'], last: Step | undefined, { phase, named, read, cut, thinks }: { phase: Phase; named: boolean; read: boolean; cut: boolean; thinks: boolean }): string | null {
  if (last?.note) return last.note
  if (state === 'failed') {
    const what = last?.state === 'done' ? 'Not finished.' : last?.state === 'failed' ? 'This step broke off.' : phase === 'ready' ? 'Stopped at the time limit.' : 'The run stopped here.'
    return phase === 'ready' || phase === 'working' ? `${what} What was found before is kept.` : what
  }
  if (state !== 'skipped') return null
  if (!thinks && NEEDS_MODEL.includes(stage)) return 'Needs a model.'
  if (!named) return stage === 'discover' ? 'Nothing to look at: no product with this name was found.' : null
  if (!last && cut) return 'The run ended before this step.'
  if (stage === 'gap' && !last) return 'Not needed: every question that decides the answer has a fact.'
  if (stage === 'gap') return read ? 'No time left for a second look.' : 'No page could be read, so there is nothing to look at again.'
  return 'There were no facts to work with.'
}

/** `thinks` says whether this server has a model. Without one, a run searches and reads but does not write. */
export function story(run: Run, all: RunEvent[], thinks: boolean): Story {
  // Once the right website is given, a second pass adds to the same list. Only the current pass counts.
  const events = all.filter(e => e.at >= run.startedAt), stages = Object.keys(STAGES) as StageName[]
  const failure = only(events, 'failed').at(-1), identity = only(events, 'identity').at(-1), end = only(events, 'done').at(-1), claims = only(events, 'claim')
  const phase: Phase = run.status === 'running' ? 'working' : run.status === 'needs_site' ? 'which_site' : run.status === 'done' ? 'ready' : failure ? 'failed' : 'interrupted'
  const result = end ? (identity ? end.status : 'not_found') : null, lastNews = events.at(-1)?.at ?? run.startedAt

  // What happens belongs to the stage that began last. Two kinds of news arrive between stages.
  const own = new Map(stages.map(s => [s, [] as RunEvent[]])), told = new Set(only(events, 'stage').map(e => e.stage))
  let open: StageName = 'identify'
  for (const e of events) {
    // A stage this page has never heard of adds to the one before it.
    if (e.type === 'stage' && !own.has(e.stage)) continue
    if (e.type === 'stage' && e.state === 'start') open = e.stage
    own.get(e.type === 'stage' ? e.stage : e.type === 'identity' ? 'identify' : e.type === 'open' ? 'gap' : open)!.push(e)
  }
  const pages = only(events, 'page'), readings = readingsOf(events, new Map(pages.map(p => [pageKey(p.url), pageName(p.title, p.url)]))), factsOn = new Map<string, number>()
  for (const { claim } of claims) factsOn.set(pageKey(claim.url), (factsOn.get(pageKey(claim.url)) ?? 0) + 1)

  const outs = outsOf(events, readings), stops: Stop[] = []
  for (const [i, stage] of stages.entries()) {
    // Challenging happens inside the stages that find facts. It gets a stop of its own only when a run reports it.
    if (stage === 'judge' && !told.has(stage)) continue
    const mine = own.get(stage)!, steps = only(mine, 'stage'), began = steps.find(e => e.state === 'start'), last = steps.at(-1)
    const passed = phase === 'ready' || stages.slice(i + 1).some(s => s !== 'judge' && told.has(s)), state = stateOf(stage, last, { phase, passed, result, thinks })
    const note = noteOf(stage, state, last, { phase, named: !!identity, read: only(events, 'page').some(p => p.ok), cut: stops.some(s => s.state === 'failed'), thinks })
    stops.push({ stage, title: STAGES[stage], state, since: state === 'now' ? last!.at : null, seconds: began && last && last !== began ? Math.round((Date.parse(last.at) - Date.parse(began.at)) / 1000) : null,
      sum: [sumOf(stage, mine, state, thinks), note].filter(Boolean).join(' ') || null, trouble: troubleOf(mine, state), details: detailsOf(mine), began: began?.at ?? null, readings: only(mine, 'checked').map(e => readings.get(e.seq)!).reverse() })
  }

  // Between two stages, and in the first moment, no stage has said that it began. The next one is what is happening.
  const next = stops.find(s => s.state === 'later')
  if (phase === 'working' && next && !stops.some(s => s.state === 'now')) Object.assign(next, { state: 'now', since: lastNews, sum: next.sum ?? sumOf(next.stage, [], 'now', thinks) })
  if (phase === 'which_site') Object.assign(stops[0], { state: 'now', since: null, sum: 'Waiting for the website.', trouble: null })

  return {
    phase, stops, lastNews, site: identity?.site ?? run.site, asks: only(events, 'needs_site').at(-1) ?? null, message: failure?.message ?? null, result,
    stream: claims.map(e => ({ ...e.claim, seq: e.seq })).reverse(), open: only(events, 'open').at(-1)?.questions ?? [], factsOn,
    pages: pages.filter(p => p.ok).length, thrown: sum(only(events, 'checked').map(c => c.rejected)), outs, opened: pages, results: sum(only(events, 'search').filter(e => e.ok).map(e => e.results)), news: newsOf(events),
    facts: claims.length, probes: only(events, 'probe').filter(p => p.found),
    groups: (Object.keys(HEADINGS) as Question[]).map(question => ({ question, heading: HEADINGS[question], facts: claims.filter(e => e.claim.question === question).map(e => ({ ...e.claim, seq: e.seq })) })).filter(g => g.facts.length),
  }
}
