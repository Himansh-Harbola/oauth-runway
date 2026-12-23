import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compute } from '../lib/compute.ts'
import { makerOf, ofOtherProducts } from '../lib/products.ts'
import type { Claim, Guide } from '../lib/schema.ts'
import { viewOf } from '../lib/view.ts'
import { claim } from './make.ts'

const about = (id: string, product: string | null) => claim(id, { product }), guides = readdirSync('guides').map(f => JSON.parse(readFileSync(`guides/${f}`, 'utf8')) as Guide), view = (id: string) => viewOf(guides.find(g => g.id === id)!)

describe('facts about another product of the same provider', () => {
  const others = (cited: string | null, other: string | null) => ofOtherProducts('Reddit', [about('a', cited), about('b', other)], ['a']).has('b')
  it.each([['Reddit Data API', 'Devvit app'], ['Data API', 'Reddit for Publishers'], ['Zoom Marketplace app', 'Meeting SDK app']])('%s is not %s', (a, b) => expect(others(a, b)).toBe(true))
  it.each([['Reddit Data API', 'Data API app'], ['Data API', 'Reddit'], ['Data API', 'Reddit developer platform'], ['Data API', null], [null, 'Devvit app']])('%s may be %s', (a, b) => expect(others(a, b)).toBe(false))
  it('a parent company\'s name tells no product from another', () => {
    const maker = makerOf({ name: 'Threads', officialSites: [{ site: 'threads.com', signals: [] }, { site: 'meta.com', signals: [] }] }), claims = [about('a', 'Meta app with the Threads use case'), about('b', 'Meta Horizon Store app'), about('c', 'Threads API')]
    expect([...ofOtherProducts(maker, claims, ['a'])]).toEqual(['b'])
  })
  it('are no choice of the reader\'s, and an AI rule of theirs says whose it is', () => {
    const slack = guides.find(g => g.id === 'slack')!, own = { ...slack, claims: slack.claims.map(c => ({ ...c, product: 'Slack app' })) }, more = (id: string, question: Claim['question'], statement: string) => ({ ...slack.claims[0], id, question, statement, quote: statement, product: 'Headset Store' })
    const claims = [...own.claims, more('u1', 'irreversible', 'A published app cannot be deleted from the store.'), more('u2', 'ai_rules', 'Apps must not train AI models on headset data.')], shown = slack.computed!.alwaysShown
    const cited = slack.draft!.routes.routes[0].summaryClaimIds[0], v = viewOf({ ...own, claims: claims.map(c => c.id === cited ? { ...c, product: 'Web API' } : c), computed: { ...slack.computed!, alwaysShown: { ...shown, cannotUndo: [...shown.cannotUndo, 'u1'], aiRules: [...shown.aiRules, 'u2'] } } })
    expect(v.cannotUndo.map(l => l.text).join()).not.toContain('deleted from the store'); expect(v.aiRules.map(l => l.text)).toContain('Apps must not train AI models on headset data. (Written about another product: Headset Store.)')
  })
  it('are left out of what the provider also asks for, and the page says so', () => {
    expect(view('quickbooks').alsoElsewhere).toMatch(/^\d+ more conditions are about other products: .*QuickBooks App Store.* They stand with the other facts further down\.$/)
    expect(view('quickbooks').alsoAsked.map(l => l.text).join()).not.toContain('vulnerability scans')
  })
  it('never decide what is said about a review time', () => {
    const guide = guides.find(g => g.id === 'hubspot')!, wait = claim('w1', { question: 'review_time', product: 'Devvit app', statement: 'Reviews take a few days.', quote: 'Reviews take a few days.' }), claims = [...guide.claims.filter(c => c.question !== 'review_time').map(c => ({ ...c, product: 'Data API' })), wait]
    const line = (name: string, all = claims) => compute({ routes: guide.draft!.routes, steps: null }, all, [], guide.coverage, [], undefined, name).routes.find(r => r.audience === 'everyone')!.signLine
    expect(line('HubSpot')).toContain('wait not published'); expect(line('HubSpot', [...claims.slice(0, -1), { ...wait, product: 'Data API' }])).toContain('no firm time published')
  })
})
