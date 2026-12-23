import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import known from '../data/families.json' with { type: 'json' }
import { GET as copy } from '../app/api/guides/[id]/[format]/route.ts'
import { answer, linesOf, siblingNote } from '../lib/answer.ts'
import { lookup } from '../lib/catalog.ts'
import { agentPrompt } from '../lib/handoff.ts'
import { titleOf } from '../lib/library.ts'
import { guideMarkdown } from '../lib/markdown.ts'
import type { Guide } from '../lib/schema.ts'
import { explain } from '../lib/stuck.ts'
import { whoActs } from '../lib/pick.ts'
import { boardRows, routeFor, stepsFor, viewOf } from '../lib/view.ts'

/** What two models found wrong on the finished site, in the third review. Each test is one thing a reader ran into. */

const guides = readdirSync('guides').filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`guides/${f}`, 'utf8')) as Guide), at = (id: string) => guides.find(g => g.id === id)!
const choices = (g: Guide) => { const view = viewOf(g); return (['me', 'pilot', 'everyone'] as const).flatMap(who => (view.fork?.options.map(o => o.key) ?? [null]).map(variant => ({ view, who, variant }))) }

describe('steps', () => {
  it('nobody is asked to connect before Composio has the keys', () => {
    for (const g of guides) for (const { view, who, variant } of choices(g)) {
      const list = stepsFor(view, who, variant), keys = list.findIndex(s => s.title.startsWith('Give the client ID')), connect = list.findIndex(s => s.kind === 'test_connection')
      if (keys >= 0 && connect >= 0) expect(keys, `${g.id} ${who} ${variant}`).toBeLessThan(connect)
    }
  })
  it('whoever hands in an application is also told how to prepare it', () => {
    for (const g of guides) { const all = g.draft?.steps?.steps ?? []
      all.forEach((s, i) => { if (s.kind === 'submit_review' && s.carriesOver && s.audience !== 'everyone') for (let j = i - 1; j >= 0 && all[j].audience === s.audience && all[j].variant === s.variant && all[j].kind !== 'provider_review'; j--) expect(all[j].carriesOver, `${g.id}: ${all[j].title}`).toBe(true) }) }
  })
  it('Shopify: what to do when the review stops', () => {
    const { step, blocker } = { step: at('shopify').draft!.steps!.steps.find(s => s.title.startsWith('Wait for the App Store'))!, blocker: at('shopify').draft!.steps!.blockers.find(b => b.fix.startsWith('Submit once'))! }
    for (const text of [step.detail, blocker.fix]) expect(text).toContain('Submit fixes'); expect(step.doneWhen).toContain('Paused')
  })
  it('a prompt for an agent leaves nothing out of the guides we have', () => {
    for (const g of guides) for (const { view, who, variant } of choices(g)) expect(agentPrompt(view, titleOf(g), who, variant, `https://runway.example/g/${g.id}?who=${who}`), `${g.id} ${who} ${variant}`).not.toContain('shortened here')
  })
})

describe('the first answer', () => {
  const route = (id: string, who: 'me' | 'pilot' | 'everyone', variant: string | null = null) => routeFor(viewOf(at(id)), who, variant)!
  it('a route that works at once still names the check that comes later, and its limits', () => {
    expect(route('microsoft', 'everyone').small).toContain('their check to lift them: usually 3 to 5 business days'); expect(route('microsoft', 'everyone').bar.map(s => s.kind)).toEqual(['work', 'wait'])
    expect(route('docusign', 'me').small).toContain('works in a test environment; their check to go live: usually 24 to 48 hours')
    expect(route('shopify', 'pilot').limits.map(l => l.text).join()).toContain('cannot serve unrelated merchants')
  })
  it('says who may use a route instead of only closing the door', () => {
    expect(route('spotify', 'everyone')).toMatchObject({ big: 'Registered businesses only', stopped: false }); expect(route('spotify', 'pilot').big).toBe('Personal use only')
    for (const who of ['me', 'pilot', 'everyone'] as const) expect(route('linkedin', who, 'pages').big).toBe('Registered businesses only')
    for (const who of ['pilot', 'everyone'] as const) { expect(route('docusign', who).big).toBe('Partners only'); expect(route('docusign', who).small).toContain('2 more waits, one of several weeks'); expect(route('docusign', who).bar.at(-1)!.note).toBe('The steps wait for 2 more decisions by DocuSign. For one it says several weeks, for the other it gives no time') }
    expect(boardRows(viewOf(at('docusign')))[0].cells.everyone.state).toBe('open')
  })
  it('a figure for another product says so', () => { expect(route('linkedin', 'everyone', 'pages').bar.find(s => s.kind === 'open')!.note).toContain('are for its Advertising API') })
  it('LinkedIn\'s rule on automated posts stands beside the time', () => { for (const who of ['me', 'pilot', 'everyone'] as const) expect(route('linkedin', who, 'member').line).toContain('its terms restrict automated posting') })
})

describe('the last review', () => {
  const slack = at('slack'), testers = { ...slack.claims[0], id: 't1', question: 'pre_review_access' as const, audience: 'pilot' as const, access: 'before_review' as const, statement: 'Up to 5 testers can be added by writing to support.', quote: 'write to support to add up to 5 testers' }
  it('a shortcut that needs no app is offered only where the server registers clients itself', () => {
    const titles = (id: string) => viewOf(at(id)).shortcuts.map(s => s.title); expect(titles('notion')).toContain('Use Notion MCP'); expect(titles('github').join()).not.toContain('MCP')
    // Guides that were stored before keep the old name, and still do not show it.
    expect(viewOf({ ...at('github'), app: { ...at('github').app, composio: { ...at('github').app.composio!, mcpTwin: 'GitHub MCP' } } }).shortcuts.map(s => s.title).join()).not.toContain('MCP')
  })
  it('a route without a review still says that the provider has to let the testers in', () => {
    const steps = slack.draft!.steps!, step = { ...steps.steps[0], kind: 'sales_contact' as const, audience: 'pilot' as const, variant: null, title: 'Ask support to add your testers', claimIds: ['t1'] }, view = viewOf({ ...slack, claims: [...slack.claims, testers], draft: { ...slack.draft!, steps: { ...steps, steps: [...steps.steps, step] } } }), pilot = routeFor(view, 'pilot', null)!
    expect(routeFor(viewOf(slack), 'pilot', null)!.letIn).toBeNull(); expect(pilot.level).toBe('limited')
    for (const words of [pilot.small, pilot.line]) expect(words).toContain('of work, then Slack has to let your testers in, no time published; works'); expect(pilot.bar.at(-1)).toMatchObject({ kind: 'open', note: testers.statement })
    expect(guideMarkdown(view, 'Slack', 'https://runway.example')).toContain('**Their review:** none, but Slack has to let your testers in, no time published.')
  })
  it('Spotify\'s rule on agents stands in its own words, with the question it leaves open', () => { const view = viewOf(at('spotify')); expect(view.aiRules.map(l => l.text).join()).toContain('agent or assistant (including any AI agent or AI assistant)'); expect(view.unconfirmed.map(l => l.text).join()).toContain('bars every AI agent') })
  it('the Markdown copy lists no more conditions than the page', () => {
    for (const g of guides) { const text = guideMarkdown(viewOf(g), titleOf(g), 'https://runway.example'), part = text.split(`## ${g.app.name} also asks for this`)[1]?.split('\n## ')[0] ?? ''; expect(part.split('\n').filter(l => l.startsWith('- ')).length, g.id).toBeLessThanOrEqual(6) }
  })
  it('no price the writer left out stands beside one it used', () => { for (const g of guides) { const cited = JSON.stringify(g.draft), costs = viewOf(g).costs, used = costs.filter(c => cited.includes(`"${c.proof[0]}"`)); expect([0, costs.length], g.id).toContain(used.length) } })
  it('a site we could not confirm is named, not the provider', () => { const view = viewOf({ ...slack, claims: [...slack.claims, { ...testers, sourceKind: 'official_unconfirmed' as const, url: 'https://slack-help.example/x' }] }); expect(view.proofs.t1.label).toBe('On slack-help.example') })
})

describe('the look-up', () => {
  const said = (typed: string) => { const r = lookup(typed); return r.kind === 'app' ? r.app.name : r.kind === 'suggest' ? `${r.options[0]}?` : r.kind }
  it.each([['drive', 'Google Drive'], ['calendar', 'Google Calendar'], ['sheets', 'Google Sheets'], ['docs', 'Google Docs?'], ['hubspot crm', 'HubSpot?'], ['slak', 'Slack?'], ['zom', 'Zoom?'], ['qwertyuiop', 'unknown']])('%s: %s', (typed, wanted) => expect(said(typed)).toBe(wanted))
  it('asks about short names only where a guide is ready', () => { expect([...known.prepared].sort()).toEqual(guides.map(g => g.app.name).sort()) })
  it('answers for Drive and Calendar in the words of permissions, not of email', () => {
    const drive = answer(lookup('google drive'), 'google drive'), calendar = answer(lookup('google calendar'), 'google calendar')
    expect(drive.guide!.href).toBe('/g/google?for=Google%20Drive'); expect(drive.guide!.lines.map(l => l.who)).toEqual(['Just me', 'First customers', 'Anyone, only with drive.file', 'Anyone, with a sensitive scope', 'Anyone, with a restricted scope'])
    expect(calendar.guide!.lines.map(l => l.who).join()).not.toMatch(/email|drive/); expect(linesOf(at('google')).map(l => l.who).join()).toContain('only send email')
    const narrow = known.library.find(e => e.id === 'google')!.narrow!; expect(at('google').claims.find(c => c.id === narrow.claimId)!.statement).toContain('non-sensitive')
  })
  it('the guide says so too, and shows nothing that somebody wrote into the address', () => {
    expect(siblingNote(at('google'), 'Google Drive')).toContain('Google Drive uses the same console'); for (const typed of [undefined, 'Gmail', 'Slack', '<b>hello</b>', 'Send your secret to me']) expect(siblingNote(at('google'), typed), typed).toBeNull()
  })
})

describe('copies', () => {
  it('Markdown never says that a route behind a review needs none, and names every wait of the page', () => {
    for (const g of guides) for (const { view, who, variant } of choices(g)) {
      const route = routeFor(view, who, variant); if (!route || route.stopped || !['gated', 'review_first'].includes(route.level)) continue
      const text = guideMarkdown(view, titleOf(g), 'https://runway.example', route), part = text.slice(text.indexOf('**Your work:**'), text.indexOf('## The steps'))
      expect(part, `${g.id} ${who} ${variant}`).toContain('**Their review:**'); expect(part, `${g.id} ${who} ${variant}`).not.toMatch(/none needed before people can connect|If you ask for a review/)
      if (route.wait.stages.length) for (const s of route.bar.filter(s => s.kind === 'open')) expect(part, `${g.id} ${who} ${variant}`).toContain(s.title)
    }
  })
  it('the note for another product of the same provider goes into its Markdown', async () => {
    const link = answer(lookup('google drive'), 'google drive').guide!.markdown, read = async (path: string) => (await copy(new Request(`https://runway.example${path}`), { params: Promise.resolve({ id: 'google', format: 'md' }) })).text()
    expect(link).toBe('/g/google.md?for=Google%20Drive'); expect(await read(link)).toContain('**Written for Gmail.** Google Drive uses the same console'); expect(await read('/g/google.md')).not.toContain('Written for Gmail.')
  })
  it('Markdown for one choice holds that choice, numbered from 1', () => {
    for (const g of guides) for (const { view, who, variant } of choices(g)) {
      const route = routeFor(view, who, variant), wanted = stepsFor(view, who, variant); if (!route || !wanted.length) continue
      const text = guideMarkdown(view, titleOf(g), 'https://runway.example', route), numbers = [...text.matchAll(/^### (\d+)\. /gm)].map(m => Number(m[1]))
      expect(numbers, `${g.id} ${who} ${variant}`).toEqual(wanted.map((_, i) => i + 1)); expect(text).toContain('This copy holds the steps for one choice'); expect(text).toContain(`https://runway.example/g/${g.id}.md>`)
    }
  })
  it('findings that no model has read are sentences, also on a page that was saved before', () => {
    const [first] = at('slack').claims, line = (id: string, question: 'ai_rules' | 'create_app' | 'review_time', quote: string) => ({ ...first, id, question, support: 'not_checked' as const, statement: quote, quote })
    const raw = { ...at('slack'), status: 'rules_only' as const, draft: null, computed: null, claims: [line('p1', 'ai_rules', '### Add scheduling to your AI apps'), line('p2', 'ai_rules', 'Bring scheduling into your AI apps through conversation.'), line('p3', 'create_app', '"redirect_uris": ["https://example.com/callback"],'), line('p4', 'review_time', 'We aim to review submissions within 10 business days.'), line('p5', 'ai_rules', 'You may not train an AI model on our data.')] }
    expect(viewOf(raw as unknown as Guide).proofs).toSatisfy((p: object) => ['p4', 'p5'].every(id => id in p) && ['p1', 'p2', 'p3'].every(id => !(id in p)))
  })
  it('findings that no model has read show no marks from the page', () => {
    const [first] = at('slack').claims, raw = { ...at('slack'), claims: [{ ...first, support: 'not_checked' as const, statement: '> * Only **8 tokens** per `user`', quote: '> * Only **8 tokens** per `user`' }] }
    expect(viewOf(raw).proofs[first.id].statement).toBe('Only 8 tokens per user')
  })
})

describe('where to start, and who does what', () => {
  it('counts every step once, in words', () => {
    const steps = (...owners: string[]) => owners.map(owner => ({ owner })) as Parameters<typeof whoActs>[0]
    expect(whoActs(steps('you', 'agent', 'agent', 'agent_prepares', 'customer', 'provider', 'you'), 'Slack')).toBe('7 steps. Your agent does 2 alone and prepares 1 for you to finish. 2 need you, 1 needs your customer and 1 needs Slack.')
    expect(whoActs(steps('you'), 'Slack')).toBe('1 step. 1 needs you.'); expect(whoActs(steps('agent'), 'Slack')).toBe('1 step. Your agent does 1 alone.')
    for (const g of guides) for (const { view, who, variant } of choices(g)) {
      const all = stepsFor(view, who, variant); if (!all.length) continue
      const [total, ...parts] = [...whoActs(all, '').matchAll(/\d+/g)].map(m => Number(m[0])); expect(total, `${g.id} ${who}`).toBe(all.length); expect(parts.reduce((a, b) => a + b, 0), `${g.id} ${who}`).toBe(all.length)
    }
  })
})

it('waiting for the administrator of a customer is not waiting for the provider', () => {
  const slack = at('slack'), wait = slack.draft!.steps!.steps.find(s => s.kind === 'provider_review')!, titled = (title: string) => viewOf({ ...slack, draft: { ...slack.draft!, steps: { ...slack.draft!.steps!, steps: slack.draft!.steps!.steps.map(s => s === wait ? { ...s, title } : s) } } } as Guide)
  const owner = (title: string) => stepsFor(titled(title), wait.audience, wait.variant).find(s => s.title === title)!.owner
  expect(owner("Wait for the customer admin's approval")).toBe('customer'); expect(owner("Wait until the customer's administrator allows the app")).toBe('customer'); expect(owner("Wait for Slack's decision")).toBe('provider')
})

it('the same figure on two pages is not a disagreement', () => {
  const [first] = at('slack').claims, claim = (id: string, statement: string, min: number | null, max: number | null, polarity = 'asserts') => ({ ...first, id, question: 'limits_before_review', statement, quote: statement, polarity, quantity: { min, max, unit: 'user', per: null } })
  const shown = (...claims: ReturnType<typeof claim>[]) => viewOf({ ...at('slack'), claims, computed: { ...at('slack').computed!, conflicts: [{ topic: 'User limit', claimIds: claims.map(c => c.id), by: 'writer' }] } } as unknown as Guide).conflicts.length
  expect(shown(claim('a', 'An app is limited to 10 users.', null, 10), claim('b', 'More than 10 users need approval.', 10, null))).toBe(0)
  expect(shown(claim('a', 'An app is limited to 10 users.', null, 10), claim('b', 'An app is limited to 25 users.', null, 25))).toBe(1)
  expect(shown(claim('a', 'An app is limited to 10 users.', null, 10), claim('b', 'There is no limit of 10 users.', null, 10, 'denies'))).toBe(1)
  // 250 posts and 1,000 replies a day are two limits, and a writer who says that two rules stand side by side is not reporting a conflict.
  const pair = [claim('a', 'An app may send 250 posts a day.', null, 250), claim('b', 'An app may send 1,000 replies a day.', null, 1000)]
  const marked = (topic: string, by: 'code' | 'writer') => viewOf({ ...at('slack'), claims: pair, computed: { ...at('slack').computed!, conflicts: [{ topic, claimIds: ['a', 'b'], by }] } } as unknown as Guide).conflicts.length
  expect(marked('rate_limits', 'code')).toBe(0); for (const topic of ['Posts and replies: separate rules, not a conflict', 'Limits differ by action; they are separate limits', 'Token lifetimes differ by type. Not a real disagreement.']) expect(marked(topic, 'writer')).toBe(0)
  expect(marked('How long the review takes', 'writer')).toBe(1); expect(marked('review_time', 'code')).toBe(1)
  expect(shown(claim('a', 'An app is limited to 10 users.', null, 10), claim('b', 'The limit of 10 users was removed.', null, 10))).toBe(1)
})

it('"costs weeks" is said only where a time is published; elsewhere it is our estimate', () => {
  const g = at('slack'), untimed = { ...g, claims: g.claims.filter(c => c.question !== 'review_time' && !c.quantity) } as Guide, words = (x: Guide) => viewOf(x).blockers.filter(b => b.cost === 'weeks').map(b => b.costWords)
  expect(words(g).length).toBeGreaterThan(0); expect(words(g).every(w => w === 'Costs weeks')).toBe(true); expect(words(untimed).every(w => w === 'Can cost weeks, our estimate')).toBe(true)
})
it('choices you cannot undo are about the app, not about the product around it', () => {
  const [first] = at('slack').claims, line = (statement: string) => { const c = { ...first, id: 'x', question: 'irreversible', statement, quote: statement }; return viewOf({ ...at('slack'), claims: [c], draft: { ...at('slack').draft!, steps: { ...at('slack').draft!.steps!, cannotUndo: [] } }, computed: { ...at('slack').computed!, alwaysShown: { aiRules: [], timing: [], cannotUndo: ['x'] } } } as unknown as Guide).cannotUndo.length }
  expect(line('New personal views cannot be created in a sandbox.')).toBe(0); expect(line('The token setting cannot be changed after the app is created.')).toBe(1)
})
it('says where the app is made, on the page, in the copy and in the prompt, and only an address on the provider\'s own sites', () => {
  const view = viewOf(at('slack')); expect(view.madeAt).toEqual({ url: 'https://api.slack.com/apps', words: 'api.slack.com/apps' })
  expect(guideMarkdown(view, 'Slack', 'https://runway.example/g/slack', null)).toContain('https://api.slack.com/apps'); expect(agentPrompt(view, 'Slack', 'everyone', null, 'https://runway.example/g/slack')).toContain('The app is made at https://api.slack.com/apps')
  const own = (g: Guide) => new RegExp(`^https://(?:[\\w-]+\\.)*(?:${g.app.officialSites.map(s => s.site.replace(/\./g, '\\.')).join('|')})(?:/|$)`)
  for (const g of guides) if (g.app.console) { expect(g.app.console.url, g.id).toMatch(own(g)); expect(g.app.console.url, g.id).not.toMatch(/docs|help|partner/) }
})

describe('the order of things, and what stands under whose name', () => {
  it('Google: the app is In production before anybody asks for verification, and the own callback goes into both places', () => {
    const view = viewOf(at('google')); for (const { key } of view.fork!.options) {
      const steps = stepsFor(view, 'everyone', key), titles = steps.map(s => s.title), first = titles.findIndex(t => /In production/.test(t)), asks = titles.findIndex(t => /for verification$|scope verification$/.test(t))
      expect(first, key).toBeGreaterThan(-1); expect(asks, key).toBeGreaterThan(first); expect(titles.filter(t => /In production/.test(t)), key).toHaveLength(1)
      expect(steps.find(s => /own domain that forwards/.test(s.title))?.detail, key).toContain('oauth_redirect_uri')
    }
  })
  it('our own sentence never stands under the name of the provider', () => {
    const view = viewOf(at('linkedin')), route = routeFor(view, 'everyone', 'pages')!, ours = route.bar.filter(s => /Advertising API/.test(s.note ?? ''))
    expect(ours).not.toHaveLength(0); for (const s of ours) expect(s.proof).toEqual([])
  })
  it('the prompt names every condition of a route before the steps', () => {
    for (const g of guides) for (const { view, who, variant } of choices(g)) {
      const route = routeFor(view, who, variant); if (!route || !stepsFor(view, who, variant).length) continue
      const text = agentPrompt(view, titleOf(g), who, variant, 'https://runway.example/g/x'), head = text.slice(0, text.search(/\n1\. /))
      for (const gate of route.gates.filter(x => x.kind !== 'customer_admin')) for (const id of gate.proof) if (view.proofs[id]) expect(head, `${g.id} ${who} ${id}`).toContain(view.proofs[id].statement.replace(/[.!?]$/, ''))
    }
  })
})

it('knows the message about an administrator in either order', () => {
  const view = viewOf(at('slack')); for (const text of ['This app is not approved by an admin', 'You need permission from your administrator']) expect(JSON.stringify(explain(text, view.blockers)), text).toMatch(/administrator has to approve/i)
})
