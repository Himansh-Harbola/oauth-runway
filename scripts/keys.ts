// Do the keys in .env work? Asks every Gemini model whether it answers, then one small question of every kind the product asks, and each search service one search.
// npm run keys        Takes a minute at most, prints each line as soon as it is known, and costs a few cents at most.
//                     On a free Gemini key it uses one of the 20 calls a day of each better model, and two more of the one that writes.
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { gemini, LADDER, modelsFrom, type LlmFailure, type Stage } from '../lib/llm.ts'
import { extractPrompt, gapPrompt, judgePrompt, routesPrompt, selectPrompt, stepsPrompt } from '../lib/prompts.ts'
import { repair } from '../lib/repair.ts'
import { DraftRoutes, DraftSteps, Extraction, GapPlan, Picks, Verdicts, type Claim, type Guide } from '../lib/schema.ts'
import { servicesFrom, type SearchFailure } from '../lib/search.ts'

const WHY: Record<LlmFailure | SearchFailure, string> = {
  no_key: 'no key is set', bad_key: 'the key was refused', no_credit: 'the account has no credit left', refusal: 'the model declined', too_long: 'the answer was cut off', schema: 'the answer did not have the agreed shape',
  rate_limit: 'over its limit right now', timeout: 'no answer in time', unavailable: 'the service did not answer', rate_limited: 'over its limit right now', unauthorized: 'the key was refused', error: 'the service answered with an error',
}
// A small real example: a few checked facts about Slack.
const all = (JSON.parse(readFileSync('library/slack.json', 'utf8')) as { claims: Claim[] }).claims
const claims = ['create_app', 'pre_review_access', 'limits_before_review', 'review_trigger', 'review_time'].flatMap(q => all.filter(c => c.question === q).slice(0, 2)), app = 'Slack', site = 'slack.com', b = 'keycheck'
const input = { catalog: 'Slack: OAUTH2', observations: [], claims }, routes = (JSON.parse(readFileSync('guides/slack.json', 'utf8')) as Guide).draft!.routes
const pages = [{ id: 'p1', url: claims[0].url, kind: 'official', text: claims.slice(0, 4).map(c => c.quote).join('\n\n') }]
const asks: [Stage, z.ZodType, string][] = [
  ['select', Picks, selectPrompt(app, site, 2, claims.slice(0, 4).map((c, i) => ({ n: i + 1, url: c.url, title: c.pageTitle, source: 'official', developerHost: false, excerpt: c.quote })), b)],
  ['extract', Extraction, extractPrompt(app, site, pages, b)],
  ['gap', GapPlan, gapPrompt(app, { open: ['review_time'], price: false, closing: [], known: [], searches: [], read: [], unreadable: [], unread: [] }, b)],
  ['judge', Verdicts, judgePrompt(claims.slice(0, 3))],
  ['routes', DraftRoutes, routesPrompt(app, input, [])],
  ['steps', DraftSteps, stepsPrompt(app, input, routes)],
]

let failed = 0
const env = process.env, models = modelsFrom(env), since = (t: number) => `${((Date.now() - t) / 1000).toFixed(1)} s`.padStart(7)
const say = (word: string, what: string, took: string, note: string) => console.log(`  ${word.padEnd(7)}${what.padEnd(24)}${took}  ${note}`)

// One busy model is no fault: the next one in the list answers instead.
const each = !models.some(m => m.name === 'Gemini') || env.GEMINI_MODEL ? [] : LADDER.steps.map(async name => {
  const t = Date.now(), answer = await gemini({ ...env, GEMINI_MODEL: name }).json({ stage: 'select', prompt: 'Return {"ok": true}.', schema: z.object({ ok: z.boolean() }), timeoutMs: 15_000 })
  say(answer.ok ? 'works' : answer.reason === 'bad_key' ? 'FAILED' : 'busy', name, since(t), answer.ok ? '' : WHY[answer.reason])
})
const searches = servicesFrom(env).map(async service => {
  const t = Date.now(), reply = await service.search({ objective: 'Slack app review time', queries: ['Slack Marketplace app review time'], max: 3 }, { sessionId: b })
  if (!reply.ok) failed++
  say(reply.ok ? 'works' : 'FAILED', `search: ${service.name}`, since(t), reply.ok ? `${reply.hits.length} results` : WHY[reply.reason])
})
console.log(each.length ? 'Search, and each Gemini model by itself' : 'Search')
await Promise.all([...each, ...searches])

for (const model of models) {
  if (!model.live) { console.log('Models: no key is set. Live runs will show raw findings instead of a guide. Add GEMINI_API_KEY or ANTHROPIC_API_KEY to .env.'); failed++; continue }
  console.log(`${model.name}, one question of every kind that a live run asks`)
  await Promise.all(asks.map(async ([stage, schema, prompt]) => {
    const t = Date.now(), hops: string[] = [], answer = await model.json({ stage, schema, prompt, timeoutMs: 42_000, note: hop => hops.push(hop) }), usable = answer.ok && !!repair(schema, answer.value).data
    if (!usable) failed++
    say(usable ? 'works' : 'FAILED', stage, since(t), `${answer.ok ? `${answer.model}, ${answer.tokens.in} tokens in, ${answer.tokens.out} out${usable ? '' : `, but ${WHY.schema}`}` : `${WHY[answer.reason]}${answer.detail ? `: ${answer.detail}` : ''}`}${hops.length ? ` (before it ${[...new Set(hops)].join(', ')})` : ''}`)
  }))
}
console.log(failed ? '\nSomething above needs a look.' : '\nEverything works. Start the site with npm run dev.')
// A connection to an overloaded model can stay open for two more minutes. Nobody needs its answer.
process.stdout.write('', () => process.exit(failed ? 1 : 0))
