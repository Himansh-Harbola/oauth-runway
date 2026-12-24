import { siteOf } from './official.ts'
import type { Question } from './schema.ts'

/**
 * Plain word rules, used in three places: to rank pages before any are read, to look for a fact a model says is
 * missing, and to pull out sentences when no model is available. They find text. They never decide what it means.
 */

const TIME = '(?:business |working )?(?:minutes?|hours?|days?|weeks?|months?)'
const COUNT = '(?:\\d[\\d,]*|one|two|three|four|five|six|seven|ten|several|a few|a couple of)'
const REVIEW = '(?:review|approv|verif|certif|assess)\\w*'
const THINGS = '(?:users?|installs?|installations?|workspaces?|accounts?|athletes?|connections?|shops?|stores?|customers?|teams?|organi[sz]ations?)'

/** An app that serves only the account it was made in. The most important sentence for anybody with customers, and easy to pass over. */
export const AT_HOME = /\bonly (?:be )?(?:works?|used|usable|available|valid|install(?:ed|able)?|authori[sz]ed|access(?:ed|ible)|connects?)\b[^.]{0,80}\b(?:accounts?|workspaces?|organi[sz]ations?|tenants?|teams?)\b/i

/** A sentence that matches probably answers the question. */
export const SAYS: Partial<Record<Question, RegExp>> = {
  pre_review_access: new RegExp(`(?:before|until|prior to|without) [^.]{0,60}\\b${REVIEW}|\\b(?:test users?|testers?|development mode|test mode|testing mode|unverified|unpublished|unapproved)\\b[^.]{0,90}\\b(?:connect|install|authori[sz]e|access|users?|only|limit)|\\bonly\\b[^.]{0,40}\\b(?:your own|the owner|your team|your workspace|your organi[sz]ation)|${AT_HOME.source}`, 'i'),
  review_trigger: new RegExp(`\\b(?:must|needs? to|required to|have to|has to)\\b[^.]{0,50}\\b${REVIEW}|\\b(?:submit|request|apply)\\b[^.]{0,50}\\b(?:for )?${REVIEW}|\\b${REVIEW} (?:is|isn't|is not|are)(?: not)? (?:required|needed|necessary|mandatory)`, 'i'),
  review_time: new RegExp(`\\b(?:${REVIEW}|respon\\w+|process\\w*|turn-?around|submissions?)\\b[^.]{0,160}\\b${COUNT}(?: to \\d+| ?- ?\\d+)? ${TIME}|\\b${COUNT}(?: to \\d+| ?- ?\\d+)? ${TIME}\\b[^.]{0,120}\\b(?:${REVIEW}|(?:app|new) submissions?)`, 'i'),
  limits_before_review: new RegExp(`\\b(?:up to|maximum|max|limit(?:ed)? (?:to|of)|only|first|cap of|no more than|more than|exceeds?)\\b[^.]{0,40}\\b\\d[\\d,]*\\b[^.]{0,30}\\b${THINGS}`, 'i'),
  eligibility: /\b(?:only|exclusively) (?:available|open|offered) (?:to|for)\b|\b(?:partners?|enterprise)[ -]only\b|\bapply (?:to|for) (?:access|become|the)\b|\brequest access\b|\beligib\w+|\bnot (?:currently )?accepting\b|\bwait ?list\b|\bregistered (?:business|company|legal entity)/i,
  create_app: /\b(?:create|register|add|set up)\b (?:an?|your|the|new)?[^.]{0,24}\b(?:apps?|applications?|clients?|integrations?|connectors?)\b/i,
  redirect_rules: /\b(?:redirect|callback)[ _](?:ur[il]s?|addresses?|domains?)\b[^.]{0,140}\b(?:must|match\w*|https|exact\w*|localhost|wildcards?|allowed|register\w*)\b/i,
  review_steps: /\b(?:submission|submit|review|verification)\b[^.]{0,120}\b(?:videos?|demo|screenshots?|test accounts?|privacy policy|screencast|credentials|logo)\b/i,
  rejection_reasons: /\breject\w*|\bdeclined?\b|\bnot (?:be )?approved\b/i,
  token_lifetime: /\b(?:access|refresh) tokens?\b[^.]{0,100}\b(?:expires?|valid|lasts?|lifetime)\b/i,
  rate_limits: /\brate[ -]?limit\w*|\b\d[\d,]* (?:requests?|calls?) (?:per|an?|every|\/)/i,
  irreversible: /\b(?:cannot|can't|can not) (?:be )?(?:changed?|undone|undo|revert\w*|reversed|edited|switch\w*)\b|\bpermanent(?:ly)?\b|\birreversibl\w+/i,
  cost: /(?:\$|€|£|\busd ?)\d|\b(?:paid|premium|enterprise|business) (?:plan|subscription|tier)\b|\bfees?\b/i,
  /** Capitals matter: "AI", not the "ai" inside a word. */
  ai_rules: /\b[Aa]rtificial [Ii]ntelligence\b|\b(?:AI|LLMs?)\b|\b[Mm]achine [Ll]earning\b|\b[Ll]anguage [Mm]odels?\b/,
}

export function sentencesIn(text: string): string[] {
  return text.split('\n').flatMap(line => line.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)).map(s => s.replace(/^[-*•] /, '').trim()).filter(s => s.length >= 20 && s.length <= 320)
}

export const sentencesFor = (question: Question, text: string, most = 3): string[] => {
  const says = SAYS[question]
  return says ? [...new Set(sentencesIn(text).filter(s => says.test(s)))].slice(0, most) : []
}

/** A heading, a piece that begins in the middle, or a line of code, of data or of a table, is no sentence. */
const NO_SENTENCE = /^\s*#{1,6}\s|^[a-z]|^["'{\[(<|`]|"\s*:|=\s*https?:|\|\s|[{};]\s*$|^\w? ?"/
/** "Add scheduling to your AI apps" is advertising. A rule says what one must or may not do. */
const RULE = /\b(?:must|may not|cannot|can['’]t|don['’]t|do not|not allowed|required?|only|prohibit\w*|forbid\w*)\b/i
/** For sentences that no model has read. Asked when they are found, and again when they are drawn: a saved page gets the rule of today. */
export const worthShowing = (question: Question, sentence: string) => !NO_SENTENCE.test(sentence) && (question !== 'ai_rules' || RULE.test(sentence))
/** "Our liability will not exceed $100" is no price. */
export const LIABILITY = /\bliab(?:le|ility|ilities)\b|\bdamages\b|\bindemnif/i
/** For "these sentences come close" under an open question. "Fees and Taxes Information" is the name of a link and says nothing. */
export const comesClose = (question: Question, sentence: string) => worthShowing(question, sentence) && !(question === 'cost' && LIABILITY.test(sentence)) && (/[.!?:]$/.test(sentence) || sentence.split(' ').length > 5 || /\d/.test(sentence) || RULE.test(sentence))

/** What a condition sounds like, and what it is about. Together they mark a passage that is worth a second question. */
const MUST = /\b(?:must|shall|agrees? not to|may not|will not|requir\w+|mandatory|needs? to|needed|ha(?:ve|s) to|cannot|can't|can not|not (?:be )?(?:allowed|permitted|supported|available|accepted)|prohibit\w*|only|at (?:least|most)|no more than|up to|maximum|before|until|unless|except\w*|early|earlier|expedit\w*|exempt\w*|waive\w*|recommend\w*|include\w*|provide|following)\b/i
const ABOUT = /\b(?:review\w*|approv\w*|verif\w*|publish\w*|unpublished|submi\w*|production|go(?:es|ing)? live|live mode|launch\w*|audit\w*|assess\w*|compan(?:y|ies)|business(?:es)?|partners?|regions?|countr(?:y|ies)|videos?|demo|screencast|test(?:ers?| users?| accounts?)|privacy policy|redirect\w*|callback\w*|allow ?list|domains?|client (?:id|key|secret)s?|credentials|sandbox|admin\w*|paid|fees?|re-?authori[sz]\w*|train(?:ing)?|scrap\w*|index(?:ing)?|compet(?:e|es|ing|itive|itors?)|re-?sell\w*|sublicens\w*)\b/i
/** "Available for anyone to install, but not listed" decides whether customers need the listing at all. */
const WAY_IN = /\b(?:anyone|any (?:customer|user|workspace|account|company|organi[sz]ation))\b[^.]{0,60}\binstall\w*|\binstall\w*\b[^.]{0,60}\b(?:anyone|any (?:customer|user|workspace|account|company|organi[sz]ation))\b/i
/** "- How to submit your app for review" is a line of a table of contents and states nothing. */
const CONTENTS = /^[-*•] \[?(?:how|which|what|when|where|why|who)\b[^.!?:]*$/i
/** "You agree not to:" opens a list of bans, whatever they are about. */
export const BANS = /\b(?:agrees? not to|(?:may|must|shall|will|can) ?not|prohibited|forbidden)\b[^.]*:$/i
/** What a product with paying customers would do with an API. */
export const SALE = /\b(?:sell|resell|sub-?licen[cs]e|moneti[sz]e|revenues?|commercial(?:ly)?)\b/i
/** "Publish it as a private app and distribute it with your customers": no store lists this app, and customers get it all the same. */
const UNLISTED = /\b(?:(?:unlisted|private|custom|non-?listed) (?:\w+ )?(?:apps?|integrations?|distribution)|not (?:be )?listed|without (?:a |the |any )?(?:\w+ )?(?:listing|marketplace|app store|directory))\b/i
const CUSTOMERS = /\b(?:your|outside|external|other|selected) (?:customers?|clients?|users?)\b|\b(?:anyone|any (?:\w+ )?(?:company|account|workspace|organi[sz]ation|user|customer|store|site))\b/i
const STAYS = /\b(?:cannot|can['’]t|can ?not|may not|not) (?:be )?(?:shar|install|distribut|publish|us)\w*|\bonly\b[^.]{0,60}\b(?:your|own|internal|same|created)\b/i
export const reachesUnlisted = (quote: string) => UNLISTED.test(quote) && CUSTOMERS.test(quote) && !STAYS.test(quote) && !AT_HOME.test(quote)
const DECISIVE: Question[] = ['pre_review_access', 'limits_before_review', 'review_trigger', 'review_time', 'review_steps', 'eligibility', 'irreversible', 'redirect_rules', 'ai_rules', 'cost']

/** "Your app needs to be verified. Contact us via chat." The second sentence says what to do about the first, so the two are pointed out together. */
const THEN = /^(?:please |then |just |simply )?(?:contact|e-?mail|write to|reach out|get in touch|make sure|be sure|submit|apply|fill (?:in|out)|select|choose|send|ask|request|open a ticket|you can (?:apply|submit|request|contact|ask))\b/i
/** The passages of a page that state a condition, best first in choosing and in page order in the answer. A list stays with the line that introduces it. */
export function conditions(text: string, most = 30): string[] {
  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()), found: { text: string; at: number; worth: number }[] = []
  const worth = (s: string) => (WAY_IN.test(s) || DECISIVE.some(q => SAYS[q]!.test(s)) ? 3 : 0) + (MUST.test(s) && ABOUT.test(s) ? 2 : 0)
  for (let i = 0; i < lines.length; i++) {
    if (/^#{1,6} /.test(lines[i]) || CONTENTS.test(lines[i])) continue
    if (/:$/.test(lines[i]) && (BANS.test(lines[i]) || (lines[i].length >= 20 && worth(lines[i])))) {
      const item = /^[-*•]\s/, first = lines.findIndex((l, n) => n > i && l), list = first > 0 && item.test(lines[first])
      let block = lines[i], k = i + 1, end = k
      // A list with marks goes as far as its marks. Without them, the next lines are a guess.
      if (list) while (end < lines.length && (!lines[end] || (item.test(lines[end]) && !/:$/.test(lines[end])))) end++
      else end = Math.min(lines.length, i + 17)
      for (; k < end; k++) { if (/:$/.test(lines[k]) || block.length + lines[k].length > 1500) break; if (lines[k]) block += `\n${lines[k]}` }
      // A small model stops somewhere in a long list of bans. The one on earning money must not be the one it leaves out.
      if (list && BANS.test(lines[i])) for (let n = i + 1; n < end; n++) if (SALE.test(lines[n]) && lines[n].length < 600) { found.push({ text: `${lines[i]} ${lines[n].replace(item, '')}`, at: i, worth: 5 }); if (n >= k) lines[n] = '' }
      if (block !== lines[i]) { found.push({ text: block, at: i, worth: 4 }); i = k - 1; continue }
    }
    const said = lines[i].split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    said.forEach((s, k) => {
      if (s.length < 25 || s.length > 700 || s.endsWith('?') || worth(s) < 2) return
      const then = said[k + 1] ?? ''
      found.push({ text: THEN.test(then) && s.length + then.length < 700 ? `${s} ${then}` : s, at: i, worth: worth(s) })
    })
  }
  const seen = new Set<string>()
  return found.filter(f => !seen.has(f.text) && !!seen.add(f.text)).sort((a, b) => b.worth - a.worth).slice(0, most).sort((a, b) => a.at - b.at).map(f => f.text)
}

const TOPICS = {
  review: [4, /(?<!p)review|approv|verif|submi(?:t|ssion)|certif|go-?live|production|publish/i],
  limits: [3, /limit|quota|sandbox|\btest(?:ing|ers?)?\b|development-?mode|unverified|draft/i],
  create: [3, /oauth|authenti|authori[sz]|creat(?:e|ing)|regist(?:er|ration)|getting-?started|quick-?start|\bapps?\b/i],
  rules: [2, /polic(?:y|ies)|\bterms\b|guideline|agreement|requirement|eligib|partner|\bai\b/i],
  news: [1, /changelog|release-?notes|whats-?new|deprecat|announce/i],
  /** What a customer pays is marketing. What a developer pays to call the API can decide whether a way in is open. Without the "^" a long excerpt is searched again from each of its letters, and the whole server waits. */
  cost: [2, /^(?=.*\b(?:api|docs?|dev|developers?|platform|partners?)\b)(?=.*\b(?:pric(?:ing|es)|credits?|billing|fees?)\b)/is],
} as const satisfies Record<string, readonly [number, RegExp]>
export type Topic = keyof typeof TOPICS
const OPPOSITE = /sign-?in-?with|log-?in-?with|social-?login|single-?sign|\bsso\b|\bsaml\b|\bcareers?\b|\bjobs?\b|\bwebinars?\b|\bcustomer-?stories\b/i
/** One API call per page. Useful to a programmer, silent about approval. */
const ONE_CALL = /\/(?:api-)?references?\/(?:[^/]+\/)*[^/]*(?:get|post|put|patch|delete|list|create|update)[-_]|\/(?:operations|methods|endpoints)\//i
const OTHER_LANGUAGE = /\/(?:ja|de|fr|es|pt|ko|zh|it|nl|pl|ru|tr|id|vi|th|sv|cs|da|fi|nb|he|ar)(?:[-_][a-z]{2,4})?\//i

/** How promising a page looks from its address, title and search excerpt alone. */
export function promise(page: { url: string; title: string; excerpt: string }): { score: number; topics: Topic[] } {
  let path = page.url
  try { const u = new URL(page.url); path = u.hostname.replace(siteOf(page.url) ?? '', '') + u.pathname } catch { /* keep the whole address */ }
  const name = `${page.title} ${path.replace(/[/_.]+/g, ' ')}`, topics: Topic[] = []
  let score = 0
  for (const [topic, [weight, words]] of Object.entries(TOPICS) as [Topic, readonly [number, RegExp]][]) {
    const loud = words.test(name), quiet = words.test(page.excerpt)
    if (loud || quiet) topics.push(topic)
    score += loud ? weight : quiet ? weight / 3 : 0
  }
  if (OPPOSITE.test(name) || (/\bpricing\b/i.test(name) && !topics.includes('cost'))) score -= 4
  if (ONE_CALL.test(page.url)) score -= 4
  if (OTHER_LANGUAGE.test(page.url)) score -= 6
  return { score, topics }
}

const NOT_NEEDED = /(?<!\b(?:might|may|could) )\b(?:not (?:required?|requiring|needed|necessary|mandatory)|(?:does|do|did|is|are)(?: not|n[’']t) (?:need|requir)\w*)\b/gi, DEMAND = /\b(?:requir\w+|must|needs? to|ha(?:ve|s) to|only after|until|before)\b/i
/** "App Review: not required", and nothing beside it that asks for one after all. */
export const saysNotNeeded = (statement: string) => statement.search(NOT_NEEDED) >= 0 && !DEMAND.test(statement.replace(NOT_NEEDED, ' '))
