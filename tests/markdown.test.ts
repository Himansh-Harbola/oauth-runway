import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { GET as guideFile } from '../app/api/guides/[id]/[format]/route.ts'
import { GET as forAgents } from '../app/llms.txt/route.ts'
import { agentPrompt, PROMPT_LIMIT, providerEmail } from '../lib/handoff.ts'
import { library, titleOf } from '../lib/library.ts'
import { answers, guideMarkdown } from '../lib/markdown.ts'
import { comparable } from '../lib/normalize.ts'
import { routeFor, stepsFor, WHO } from '../lib/pick.ts'
import type { Guide } from '../lib/schema.ts'
import { store } from '../lib/store.ts'
import { readable, viewOf, type GuideView } from '../lib/view.ts'
import { count } from '../scripts/counts.ts'
import { claim } from './make.ts'

vi.stubEnv('DATA_DIR', mkdtempSync(join(tmpdir(), 'runway-files-')))
const SITE = 'https://runway.example', file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const choices = (view: GuideView) => WHO.flatMap(([who]) => (view.fork?.options.map(o => o.key) ?? [null]).map(variant => ({ who, variant })))
const promptOf = (view: GuideView, c: { who: (typeof WHO)[number][0]; variant: string | null }) => agentPrompt(view, titleOf(view), c.who, c.variant, `${SITE}/g/${view.id}?who=${c.who}#steps`)

/** Without the backslashes that keep Markdown from reading a page's text as formatting. */
const plain = (text: string) => text.replace(/\\([\\`*[\]<_#>+.)-])/g, '$1')
const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []
/** Code that leaked into the text. A page may say "null" itself: Shopify's does. */
const leaks = (guide: Guide, text: string) => {
  const slip = /\b(undefined|null|nan)\b|\[object/g, theirs = strings(guide).map(s => comparable(readable(s))).filter(s => s.match(slip)).sort((a, b) => b.length - a.length)
  return theirs.reduce((rest, s) => rest.replaceAll(s, ''), comparable(plain(text))).match(slip) ?? []
}
/** Every number in the text that points to a source. Code and escaped brackets are not references. */
const references = (text: string) => [...text.replace(/^```[\s\S]*?^```$/gm, '').replace(/`[^`\n]*`/g, '').matchAll(/(?<!\\)\[(\d+)\](?!\()/g)].map(m => Number(m[1]))
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const spread = (ranges: string) => ranges.split(', ').flatMap(part => { const [from, to = from] = part.split(' to ').map(Number); return upTo(to).filter(n => n >= from) })

describe.each([...library()])('%s', (_, guide) => {
  const view = viewOf(guide), text = guideMarkdown(view, titleOf(guide), SITE), [top, end] = text.split('\n## Sources\n'), body = top.slice(top.indexOf('\n## ')), sources = [...end.matchAll(/^- \[(\d+)\] (.*)$/gm)]

  it('is a whole guide in Markdown', () => {
    expect(leaks(guide, text)).toEqual([])
    for (const [who, line] of answers(view)) { expect(plain(body)).toContain(`- **${who}:** ${line}`); expect(plain(body)).toContain(`\n## ${who}\n`) }
    for (const r of view.routes) expect(plain(body)).toContain(r.summary.text)
  })
  it('numbers its sources, leaves no fact out and points nowhere else', () => {
    const used = references(body), first = [...new Set(used)]
    expect(sources.map(s => Number(s[1]))).toEqual(upTo(Object.keys(view.proofs).length))
    expect([...first].sort((a, b) => a - b)).toEqual(upTo(sources.length))
    for (const [, n, line] of sources) expect(line, `source ${n}`).toMatch(/ From \[.+\]\(<https?:\/\/[^>]+>\) on \S+, read \d|^(We tested this|Seen in |Checked by our software)/)
  })
  it('prints each step once and tells every kind of user which ones to do, in order', () => {
    const titles = [...body.matchAll(/^### (\d+)\. (.*)$/gm)].map(m => plain(m[2])), told = [...body.matchAll(/^- \*\*Steps, in this order:\*\* (.*)\.$/gm)].map(m => spread(m[1]).map(n => titles[n - 1]))
    const wanted = WHO.flatMap(([who]) => view.routes.filter(r => r.who === who)).map(r => stepsFor(view, r.who, r.variant).map(s => s.title.replace(/\s+/g, ' ').trim())).filter(own => own.length)
    expect(told).toEqual(wanted)
  })
  it.each(choices(view))('has a prompt for $who $variant that an agent can use without opening the guide', choice => {
    const prompt = promptOf(view, choice), steps = stepsFor(view, choice.who, choice.variant), [told, pages = ''] = prompt.split('\n\nPages\n'), found = [...pages.matchAll(/^\[(\d+)\] (\S+)/gm)]
    expect(prompt.length).toBeLessThanOrEqual(PROMPT_LIMIT); expect(leaks(guide, prompt)).toEqual([])
    // Detail is given up only when there is no room for it.
    if (/shortened here/.test(told)) expect(prompt.length).toBeGreaterThan(PROMPT_LIMIT * .65)
    expect([...told.matchAll(/^(\d+)\. (AGENT|PREPARE|ME|CUSTOMER|PROVIDER|CHECK FIRST)\b/gm)].map(m => Number(m[1]))).toEqual(upTo(steps.length))
    for (const s of steps) expect(told).toContain(s.title)
    expect(found.map(m => Number(m[1]))).toEqual(upTo(found.length)); for (const [, , address] of found) expect(address).toMatch(/^https?:\/\//)
    expect([...new Set(references(told))].filter(n => n > Math.max(found.length, 2))).toEqual([])
    // The link carries the choice, so the file holds this route alone.
    expect(told).toMatch(new RegExp(`/g/${view.id}\\.md(?:\\?who=${choice.who}\\S*)?\\n`))
  })
  it.each(choices(view))('never asks for a secret, for $who $variant', choice => {
    const prompt = promptOf(view, choice)
    expect(prompt).toContain('Never ask me for a client secret in this chat.')
    expect(prompt.replace('Never ask me for a client secret in this chat.', '')).not.toMatch(/\b(paste|send|share|show|give|tell|type)\b[^.\n]*\bclient secret\b[^.\n]*\b(chat|here|me)\b/i)
  })
  it.each(choices(view))('asks the provider only what is open, for $who $variant', choice => {
    const email = providerEmail(view, titleOf(guide), choice.who, choice.variant), open = view.unconfirmed.length + view.unknown.length + view.conflicts.length
    if (!email) return expect(open && guide.status === 'library').toBeFalsy()
    expect(email.to).toBeNull(); expect(leaks(guide, email.subject + email.body)).toEqual([]); expect(email.body).toMatch(/\n1\. \S/)
  })
})

describe('guides of every other shape', () => {
  const slack = library().get('slack')!, empty: Guide = { ...slack, id: 'acme-1234abcd', status: 'live', app: { ...slack.app, name: 'Acme', site: 'acme.com', composio: null }, claims: [], observations: [], draft: null, computed: null, openQuestions: [], notes: null, outcomeClaimIds: [] }
  const open: Guide['openQuestions'] = [{ question: 'review_time', seenOn: [{ url: 'https://docs.acme.com/x', sentence: 'Reviews take a while.' }] }]
  const quote = claim('p1.1', { question: 'create_app', statement: 'You create an app in the console.', quote: 'Create an app in the console to get started' })
  const shapes: Record<string, Guide> = {
    'raw findings': { ...empty, status: 'rules_only', claims: [quote], openQuestions: open },
    'stopped early': { ...empty, status: 'partial', claims: [quote], openQuestions: open },
    'nobody found': { ...empty, outcome: 'not_found', app: { ...empty.app, site: null }, openQuestions: open },
    'an API key only': { ...empty, outcome: 'api_key_only', claims: [quote], outcomeClaimIds: ['p1.1'] },
    'registers itself': { ...empty, outcome: 'self_registering', claims: [quote], outcomeClaimIds: ['p1.1'] },
  }
  it.each(Object.entries(shapes))('%s', (_, guide) => {
    const view = viewOf(guide), text = guideMarkdown(view, 'Acme', SITE)
    expect(text).toMatch(/^# Acme/); expect(leaks(guide, text)).toEqual([]); expect(references(text).length > 0).toBe(guide.claims.length > 0)
    for (const choice of choices(view)) { const prompt = promptOf(view, choice); expect(prompt.length).toBeLessThanOrEqual(PROMPT_LIMIT); expect(leaks(guide, prompt)).toEqual([]) }
  })
  it('has questions for the provider, but not about raw findings or a company nobody found', () => {
    for (const name of ['raw findings', 'nobody found']) expect(providerEmail(viewOf(shapes[name]), 'Acme', 'everyone', null), name).toBeNull()
    expect(providerEmail(viewOf(shapes['stopped early']), 'Acme', 'everyone', null)?.body).toMatch(/\n1\. How long/)
  })
  it('keeps the text of a page from becoming formatting', () => {
    const bad = claim('p1.1', { statement: '# Big <script>alert(1)</script> [click](javascript:alert(1)) *now* `rm -rf`', quote: '> [click](javascript:alert(1)) and <img src=x onerror=alert(1)>' })
    const text = guideMarkdown(viewOf({ ...empty, claims: [bad] }), 'Acme [x](http://evil.example)', SITE)
    expect(text).not.toMatch(/(?<!\\)<(script|img)|(?<!\\)\]\((?!<https?:)|^> /m); expect(plain(text)).toContain('<script>alert(1)</script>')
  })
  describe('passes on a forum report as a report, never as an instruction', () => {
    const view = viewOf(slack), said = "(a report, not from Slack's documentation)", heard = (proof: string[]) => viewOf({ ...slack, claims: slack.claims.map(c => proof.includes(c.id) ? { ...c, sourceKind: 'reported' as const } : c) })
    it('in a step', () => {
      const step = view.steps.find(s => s.proof.length)!, now = heard(step.proof), line = promptOf(now, { who: step.who, variant: null }).split('\n').find(l => l.includes(step.title))
      expect(line).toMatch(/^\d+\. CHECK FIRST: /); expect(guideMarkdown(now, 'Slack', SITE)).toContain(said)
    })
    it.each(Object.entries({ 'in what to start today': view.startEarly[0], 'in what cannot be undone': view.cannotUndo[0], 'in the summary': routeFor(view, 'everyone', null)!.summary }))('%s', (_, l) => {
      const line = (from: GuideView) => promptOf(from, { who: 'everyone', variant: null }).split('\n').find(text => text.includes(l.text.slice(0, 30)))
      expect(line(view)).toBeDefined(); expect(line(view)).not.toContain(said); expect(line(heard(l.proof))).toContain(said)
    })
  })
})

describe('the files a guide is served as', () => {
  const ask = (id: string, format: string) => guideFile(new Request(`${SITE}/api/guides/${id}/${format}`), { params: Promise.resolve({ id, format }) })
  it('as Markdown, with links to where the site is reached', async () => { const r = await ask('slack', 'md'); expect(r.headers.get('content-type')).toBe('text/markdown; charset=utf-8'); expect(await r.text()).toContain(`<${SITE}/g/slack>`) })
  it('as the stored record', async () => { const r = await ask('slack', 'json'); expect(r.headers.get('content-type')).toBe('application/json; charset=utf-8'); expect(await r.json()).toEqual(library().get('slack')) })
  it('also when an agent made it', async () => { await store().set('guide:acme-1234abcd', { ...library().get('slack')!, id: 'acme-1234abcd', status: 'live' }); expect(await (await ask('acme-1234abcd', 'md')).text()).toContain('**Generated live.**') })
  it.each([['nope-1234', 'md'], ['slack', 'pdf'], ['..%2Fslack', 'json'], ['SLACK', 'md']])('says plainly that there is no %s.%s', async (id, format) => { const r = await ask(id, format); expect(r.status).toBe(404); expect(await r.text()).toBe('There is no guide at this address.\n') })
  it('lists every guide for agents', async () => { const text = await forAgents(new Request(`${SITE}/llms.txt`)).text(); for (const [id, guide] of library()) { expect(text).toContain(`(${SITE}/g/${id}.md)`); expect(leaks(guide, text)).toEqual([]) } })
})

describe('what the project says about itself', () => {
  const now = count(), readme = file('README.md')
  it('data/counts.json is up to date. If not, run: node scripts/counts.ts', () => expect(JSON.parse(file('data/counts.json'))).toEqual(now))
  it('no forum report decides an answer or a wait', () => { for (const guide of library().values()) { const heard = new Set(guide.claims.filter(c => c.sourceKind === 'reported' || c.sourceKind === 'official_forum').map(c => c.id)); expect(guide.computed!.routes.flatMap(r => [...r.because, ...r.wait.stages.map(s => s.claimId)]).filter(id => heard.has(id))).toEqual([]) } })
  it('every library guide has an email with its open questions', () => { for (const guide of library().values()) if (guide.status === 'library') { const view = viewOf(guide); expect(choices(view).every(c => providerEmail(view, guide.app.name, c.who, c.variant)), guide.id).toBe(true) } })
  it('the README has the same numbers', () => {
    const { library: l, second, setups, outdated, mistakes, trials, checks, composio, catalog } = now, span = (rows: { grade: number }[]) => `${Math.min(...rows.map(r => r.grade))} to ${Math.max(...rows.map(r => r.grade))} out of 10`, files = [...trials.rows, ...trials.graded.rows, ...trials.timed.rows]
    for (const words of [`${second.added + second.left} were read by one model only`, `${second.added} that were added`, `${second.left} that the second model did not open`, `${l.guides} library guides`, `${l.facts} facts`, `${catalog.apps.toLocaleString('en')} apps`, `${composio.guides} public`, `at ${setups.length} providers`, `${second.opened} of the ${l.facts} facts`, `${second.changed} facts were changed`, `${outdated.length} pieces of advice`, `${mistakes.length} mistakes`, `${l.open} questions`,
      `${checks.sample.statements} statements from all ten guides`, `${checks.sample.right} true, ${checks.sample.incomplete} incomplete, ${checks.sample.wrong} wrong`, `${trials.real.rows.length} real runs`, span(trials.real.rows), `${trials.real.from} to ${trials.real.to} seconds`, `${trials.real.wrong} of the ${trials.real.rows.length} were wrong`, `${trials.real.open} more left an answer open`, `${files.length} guides that the agent made from files got ${span(files)}`]) expect(readme).toContain(words)
    expect(readme.split(/\s+/).length).toBeLessThan(1200)
  })
  it('the page about the trials adds up', () => { const g = now.trials.graded; expect(file('docs/trials.md')).toContain(`Of the ${g.answers} answers, ${g.right} are right, ${g.mostly} mostly right and ${g.wrong} wrong.`); expect(g.answers).toBe(g.rows.length * 3) })
  it('every fact that decides an answer was opened by both models', () => expect([...now.second.addedDeciding, ...now.second.leftDeciding]).toEqual([]))
  it('.env.example names every setting the code reads, sets none of them and has no other', () => {
    const code = ['lib', 'app', 'scripts'].flatMap(folder => readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true }).map(String).filter(f => /\.tsx?$/.test(f)).map(f => file(`${folder}/${f.replaceAll('\\', '/')}`))).join('\n')
    const read = [...code.matchAll(/\benv\.([A-Z][A-Z\d_]+)|limit\(env, '([A-Z_]+)'/g)].map(m => m[1] ?? m[2]).filter(name => name !== 'NODE_ENV'), example = file('.env.example')
    expect([...new Set([...example.matchAll(/^# ([A-Z][A-Z_]+)=/gm)].map(m => m[1]))].filter(name => !['OFFLINE', 'LIVE'].includes(name) && !read.includes(name))).toEqual([])
    for (const name of read) expect(example).toMatch(new RegExp(`\\b${name}\\b`)); expect(example.split(/\r?\n/).filter(l => l && !l.startsWith('#'))).toEqual([])
  })
  it.each(['README.md', '.env.example', ...readdirSync(new URL('../docs/', import.meta.url)).filter(f => f.endsWith('.md')).map(f => `docs/${f}`)])('%s holds nothing private', path => {
    const text = file(path).replace(/https?:\/\/[^\s)|]+/g, '')
    expect(text).not.toMatch(/@|client_id|\b[A-Z]:[\\/]|\/(Users|home)\//i); expect(text.match(/\b(?=\w*\d)(?=\w*[a-z])\w{24,}\b/gi)).toBeNull()
  })
})
