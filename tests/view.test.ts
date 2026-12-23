import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { comparable } from '../lib/normalize.ts'
import type { Audience, Guide } from '../lib/schema.ts'
import { linesOf } from '../lib/answer.ts'
import { agentPrompt } from '../lib/handoff.ts'
import { splits, stepsFor } from '../lib/pick.ts'
import { boardRows, finished, viewOf } from '../lib/view.ts'
import { claim } from './make.ts'

const views = readdirSync('guides').map(f => viewOf(JSON.parse(readFileSync(`guides/${f}`, 'utf8')) as Guide))

describe.each(views)('what a reader sees of $name', view => {
  it('says nothing twice in one list', () => {
    for (const list of [view.timing, view.cannotUndo, view.aiRules, view.dataRules, view.otherRoutes].map(lines => lines.map(l => comparable(l.text)))) expect(list).toEqual([...new Set(list)])
    for (const c of view.conflicts) { const sides = c.proof.map(id => comparable(view.proofs[id].statement)); expect(sides.length).toBeGreaterThan(1); expect(sides).toEqual([...new Set(sides)]) }
    const pairs = view.conflicts.map(c => c.proof.map(id => comparable(view.proofs[id].statement)).sort().join('|')); expect(pairs).toEqual([...new Set(pairs)])
  })
  it('ends every list of steps with a real connection, after the review if there is one', () => {
    for (const r of view.routes.filter(r => !r.stopped)) {
      const kinds = stepsFor(view, r.who, r.variant).map(s => s.kind), at = `${r.who} ${r.variant}`
      if (!kinds.length) continue
      if (r.level === 'review_first') expect(kinds, at).toContain('provider_review')
      expect(Math.max(kinds.lastIndexOf('test_connection'), kinds.lastIndexOf('customer_admin')), at).toBeGreaterThan(Math.max(kinds.lastIndexOf('submit_review'), kinds.lastIndexOf('provider_review')))
    }
  })
  it('backs every sentence with a source that exists', () => {
    for (const l of [...view.timing, ...view.cannotUndo, ...view.aiRules, ...view.dataRules, ...view.otherRoutes, ...view.startEarly, ...view.clock]) { expect(l.proof.length, l.text).toBeGreaterThan(0); for (const id of l.proof) expect(view.proofs[id], l.text).toBeDefined() }
  })
})

it('says where to copy the keys when no step does', () => {
  const guide = JSON.parse(readFileSync('guides/google.json', 'utf8')) as Guide, line = "Copy the client ID and the client secret from your app's page at Google"
  const steps = guide.draft!.steps!, without = { ...guide, draft: { ...guide.draft!, steps: { ...steps, steps: steps.steps.filter(s => s.kind !== 'copy_secret') } } }
  const give = (g: Guide, who: Audience = 'me', variant: string | null = null) => stepsFor(viewOf(g), who, variant).filter(s => s.title.startsWith('Give the')).map(s => s.detail).join(' ')
  expect(give(guide)).not.toContain(line); expect(give(without)).toContain(line)
  // Zoom's own-account route copies the keys, its route for first customers does not. The list on the screen decides, not the whole guide.
  const zoom = JSON.parse(readFileSync('guides/zoom.json', 'utf8')) as Guide, copies = (who: Audience) => stepsFor(viewOf(zoom), who, null).some(s => s.kind === 'copy_secret')
  for (const who of ['me', 'pilot', 'everyone'] as const) expect(give(zoom, who).includes('Copy the client ID and the client secret'), who).toBe(!copies(who))
})

it('hands the keys over once the app is set up, even when no step connects anyone', () => {
  const guide = JSON.parse(readFileSync('guides/slack.json', 'utf8')) as Guide, steps = guide.draft!.steps!
  const bare = steps.steps.filter(s => !['copy_secret', 'test_connection', 'customer_admin'].includes(s.kind)).map(s => ({ ...s, variant: null }))
  const view = viewOf({ ...guide, draft: { ...guide.draft!, steps: { ...steps, steps: bare } } }), list = stepsFor(view, 'everyone', null), give = list.findIndex(s => s.title.startsWith('Give the client ID'))
  expect(give).toBeGreaterThan(0)
  expect(list.slice(0, give).every(s => s.who === 'me')).toBe(true); expect(list.slice(give + 1).some(s => s.who === 'me')).toBe(false)
})

it('puts the longer part in the headline', () => {
  const at = (name: string) => viewOf(JSON.parse(readFileSync(`guides/${name}.json`, 'utf8')) as Guide).routes.find(r => r.who === 'everyone')!
  expect(at('quickbooks')).toMatchObject({ big: '3 to 8 hours', small: expect.stringMatching(/^of work, then a review, first result usually within 5 minutes/) })
  expect(at('slack').big).toBe('Up to about 12 weeks')
})

describe('small promises', () => {
  const guide = (name: string) => JSON.parse(readFileSync(`guides/${name}.json`, 'utf8')) as Guide
  it('sends nobody to Composio for an app it does not connect', () => {
    const view = viewOf(guide('whoop'))
    expect(guide('whoop').app.composio).toBeNull(); expect(JSON.stringify(view.composio)).not.toContain('backend.composio.dev'); expect(view.composio!.map(s => s.title).join()).not.toContain('Composio')
    expect(JSON.stringify(viewOf(guide('slack')).composio)).toContain('backend.composio.dev')
  })
  it('never keeps the keys back until after a review, unless the keys come with it', () => {
    const at = (name: string) => { const list = stepsFor(viewOf(guide(name)), 'everyone', null); return { give: list.findIndex(s => s.title.startsWith('Give the client ID')), review: list.findIndex(s => s.kind === 'provider_review'), copied: list.findLastIndex(s => s.kind === 'copy_secret'), again: list.findIndex(s => s.title.startsWith('Give the new client ID')) } }
    for (const name of ['dropbox', 'zoom', 'slack', 'shopify', 'quickbooks', 'salesforce', 'discord']) { const { give, review, copied, again } = at(name); expect(Math.max(give, again), name).toBeGreaterThan(copied); if (review >= 0) expect(give, name).toBeLessThan(review) }
    const { give, review, again } = at('quickbooks'); expect(give).toBeLessThan(review); expect(again).toBeGreaterThan(review)
  })
  it('says what it costs, also when that is nothing, and never a disputed price', () => {
    expect(viewOf(guide('dropbox')).costs[0].text).toContain('no cost'); expect(viewOf(guide('shopify')).costs[0].text).toContain('$19')
    expect(viewOf(guide('zoom')).costs).toEqual([])
  })
})

it('files a rule under AI only when it names AI', () => {
  const at = (name: string) => viewOf(JSON.parse(readFileSync(`guides/${name}.json`, 'utf8')) as Guide), tiktok = at('tiktok'), linkedin = at('linkedin')
  expect(tiktok.aiRules).toEqual([]); expect(tiktok.dataRules.length).toBeGreaterThan(0)
  expect(linkedin.dataRules.map(l => l.text).join()).toContain('48 hours'); for (const l of linkedin.aiRules) expect(l.text).toMatch(/AI|train|model|agent|automat/); expect(linkedin.aiRules.map(l => l.text).join()).toMatch(/automat/)
})
it('talks about owning the callback domain only where the provider asks for it', () => {
  const first = (name: string) => viewOf(JSON.parse(readFileSync(`guides/${name}.json`, 'utf8')) as Guide).composio![0].detail
  expect(first('google')).toContain('wants proof that you own the domain'); expect(first('zoom')).toContain('wants proof'); for (const n of ['slack', 'microsoft', 'tiktok', 'dropbox']) expect(first(n), n).not.toContain('wants proof')
})

describe('what the second review round asked for', () => {
  const raw = (name: string) => JSON.parse(readFileSync(`guides/${name}.json`, 'utf8')) as Guide, at = (name: string) => viewOf(raw(name))
  const route = (name: string, who: string, variant: string | null = null) => at(name).routes.find(r => r.who === who && r.variant === variant)!
  it('an app for everyone builds on the public one, never on the private one', () => {
    const view = at('hubspot'); expect(splits(view, 'pilot')).toBe(true); expect(splits(view, 'everyone')).toBe(false)
    for (const picked of ['private', 'marketplace']) {
      expect(stepsFor(view, 'everyone', picked).map(s => s.title).join()).toContain('Acceptable Use Policy'); expect(stepsFor(view, 'everyone', picked).some(s => s.variant === 'private')).toBe(false)
      expect(agentPrompt(view, 'HubSpot', 'everyone', picked, 'https://x.example/g/hubspot')).not.toContain('What I need:')
    }
    expect(agentPrompt(view, 'HubSpot', 'pilot', 'private', 'https://x.example/g/hubspot')).toContain('What I need: Private')
  })
  it('the first answer names an option only where the choice matters', () => {
    expect(linesOf(raw('google')).map(l => l.who)).toEqual(['Just me', 'First customers', 'Anyone, only send email', 'Anyone, read or change email']); expect(linesOf(raw('hubspot')).map(l => l.who)).toEqual(['Just me', 'First customers, private', 'First customers, marketplace', 'Anyone'])
    expect(boardRows(at('google')).map(r => [r.first, r.split])).toEqual([[true, ['everyone']], [false, ['everyone']]])
  })
  it('limits that stop a product are in the answer, not at the end of the page', () => {
    expect(route('spotify', 'pilot').line).toContain('personal, non-commercial use only'); expect(route('spotify', 'everyone').line).toMatch(/^registered businesses only; if you qualify, .+ of work, then a review/)
    expect(route('slack', 'everyone').line).toContain('needs 10 active workspaces first'); expect(route('hubspot', 'everyone').line).toContain('needs 3 active installs first'); expect(route('slack', 'pilot').line).not.toContain('personal')
  })
  it('an expected time is not a longest time', () => {
    for (const variant of ['send_only', 'read_or_change']) { const r = route('google', 'everyone', variant); expect(r.line).toMatch(/review: about \d+ weeks, and it can take months/); expect(r.line).not.toContain('up to') }
    expect(route('slack', 'everyone').line).toContain('up to about 12 weeks'); expect(route('instagram', 'everyone').line).not.toContain('first result')
  })
  it('requirements that no step tells stand on the step that hands in the app, and nowhere twice', () => {
    for (const view of views) for (const s of view.steps) { if (s.kind !== 'submit_review') expect(s.also).toEqual([]); for (const l of s.also) expect(view.alsoAsked.map(a => a.text)).not.toContain(l.text) }
    const zoom = (who: string) => at('zoom').steps.filter(s => s.who === who).flatMap(s => s.also.map(l => l.text)).join(' ')
    expect(zoom('pilot')).toContain('any three of the following five artifacts: executive summary of a penetration test; security policy;'); expect(zoom('everyone')).not.toContain('any three')
  })
  it('finishes a cut-off list with the page\'s own words, and only then', () => {
    const c = (statement: string, quote: string, context: string) => finished(claim('x', { statement, quote, context }))
    expect(c('Send the following.', 'Send the following:', 'please send the following: - a logo. - a video. thank you')).toBe('Send the following: a logo; a video.')
    expect(c('Send the following.', 'Send the following:', 'send the following: - a logo - a video - a text that goes on into the next part')).toBe('Send the following: a logo; a video; and more.')
    for (const context of ['send the following: a logo a video', 'send the following:', 'something else']) expect(c('Send the following.', 'Send the following:', context)).toBe('Send the following.')
    expect(c('Send a logo.', 'Send a logo:', 'send a logo: - large. - small. end')).toBe('Send a logo.')
  })
  it('says what Composio already does, and only for apps it connects', () => {
    expect(at('quickbooks').steps.filter(s => s.relief).map(s => s.kind)).toContain('write_code')
    for (const name of ['quickbooks']) expect(viewOf({ ...raw(name), app: { ...raw(name).app, composio: null } }).steps.some(s => s.relief)).toBe(false)
  })
  it('new keys for a wider audience replace the ones used before', () => {
    const give = (name: string, who: 'me' | 'everyone') => stepsFor(at(name), who, null).find(s => s.title.startsWith('Give the client ID'))!.detail
    expect(give('zoom', 'everyone')).toContain('in place of the ones you used'); expect(give('zoom', 'me')).not.toContain('in place of'); expect(give('slack', 'everyone')).not.toContain('in place of')
  })
  it('what a customer has to do, and what cannot be undone, is never shortened for the agent', () => {
    for (const view of views) for (const who of ['me', 'pilot', 'everyone'] as const) for (const o of view.fork?.options.map(o => o.key) ?? [null]) { const text = agentPrompt(view, view.name, who, o, 'https://x.example/g/a'); for (const s of stepsFor(view, who, o)) if (s.kind === 'customer_admin' || s.kind === 'choose_irreversible') expect(text, view.name).toContain(s.detail.trim()) }
  })
  it('a merchant installing an app is not an administrator approving it', () => { const gates = (name: string) => at(name).routes.flatMap(r => r.gates.map(g => g.kind)); expect(gates('shopify')).not.toContain('customer_admin'); expect(gates('microsoft')).toContain('customer_admin') })
  it('a forum of the provider is named as such', () => { const labels = views.flatMap(v => Object.values(v.proofs).filter(p => p.kind === 'forum').map(p => p.label)); expect(labels.some(l => /^On .+'s forum$/.test(l))).toBe(true); expect(labels.every(l => /forum|Reported by others/.test(l))).toBe(true) })
})
