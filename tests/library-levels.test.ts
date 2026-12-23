import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { capOf, capWords, gatesOf, levelOf, waitOf } from '../lib/levels.ts'
import type { Claim, DraftRoute, Observation } from '../lib/schema.ts'
import { route, searched } from './make.ts'

/** The level rules on routes built from real facts, so a wrong headline shows up here and not in a guide. */
const load = (slug: string) => { const file = JSON.parse(readFileSync(new URL(`../library/${slug}.json`, import.meta.url), 'utf8')) as { claims: Claim[]; observations: Observation[] }; return { claims: new Map(file.claims.map(c => [c.id, c])), observations: file.observations } }
const level = (slug: string, r: Partial<DraftRoute>, aside: string[] = [], { attempts = true, elsewhere = [] as string[] } = {}) => { const all = load(slug); return levelOf(route(r), { claims: all.claims, observations: attempts ? all.observations : [], aside: new Set(aside), elsewhere: new Set(elsewhere) }, searched) }
const reviewFacts = (slug: string) => [...load(slug).claims.values()].filter(c => c.question.startsWith('review_') || c.access === 'after_review').map(c => c.id)

describe('real facts', () => {
  it('Google: a hundred users is a pilot, not "anyone"', () => {
    const r = route({ review: 'needed_above_cap', limitKind: 'users', reviewClaimIds: ['google-13'], accessClaimIds: ['google-p3'], limitClaimIds: ['google-4'] }), facts = load('google')
    expect(levelOf(r, facts, searched).level).toBe('review_first'); expect(capWords(capOf(r, facts)!)).toBe('100 users')
    expect(level('google', { audience: 'pilot', review: 'needed_above_cap', limitKind: 'users', limitClaimIds: ['google-4'], accessClaimIds: ['google-p2'] }).level).toBe('limited')
    expect(level('google', { audience: 'me', review: 'not_needed', limitClaimIds: ['google-4'] }, [], { attempts: false, elsewhere: reviewFacts('google') }).level).toBe('self_serve')
  })
  it('HubSpot: the cap is 25 installs, not the three a listing needs', () => { const r = route({ review: 'needed_above_cap', limitKind: 'users', limitClaimIds: [...load('hubspot').claims.values()].filter(c => c.question === 'limits_before_review').map(c => c.id), accessClaimIds: ['hubspot-p1', 'hubspot-9'] }); expect(capWords(capOf(r, load('hubspot'))!)).toBe('25 installs') })
  it('HubSpot: 25 installs do not carry "anyone"', () => expect(level('hubspot', { review: 'needed_above_cap', limitKind: 'users', reviewClaimIds: ['hubspot-12'], accessClaimIds: ['hubspot-p1', 'hubspot-9'] }).level).toBe('review_first'))
  it('Spotify: "approved, any user can sign in" proves nothing about before', () => {
    expect(level('spotify', { audience: 'me', review: 'not_needed', accessClaimIds: ['spotify-3'] }, [], { elsewhere: reviewFacts('spotify') }).level).toBe('self_serve')
    expect(level('spotify', { audience: 'me', review: 'not_needed', accessClaimIds: ['spotify-p1'] }, [], { elsewhere: reviewFacts('spotify') }).level).not.toBe('self_serve')
  })
  it('DocuSign: a demo environment holds no real accounts', () => expect(level('docusign', { audience: 'pilot', review: 'needed_above_cap', limitKind: 'environment', accessClaimIds: ['docusign-p1'], reviewClaimIds: ['docusign-3'] }).level).toBe('review_first'))
  it('DocuSign: a partner rule written for everyone is still shown to the first customers', () => {
    const facts = load('docusign'), r = route({ audience: 'pilot', creation: 'company_or_partner_only', review: 'needed_before_outside_users', reviewClaimIds: ['docusign-3'], eligibilityClaimIds: ['docusign-5'] })
    expect(levelOf(r, facts, searched).level).toBe('review_first'); expect(gatesOf(r, facts)).toEqual([{ kind: 'eligibility', claimIds: ['docusign-5'] }])
  })
  it('GitHub: facts about GitHub Apps do not count for an OAuth app', () => {
    const others = ['github-1', 'github-10', 'github-p1', 'github-p2', 'github-22', 'github-32'], gates: DraftRoute['gates'] = [{ kind: 'customer_admin', claimIds: ['github-5', 'github-7', 'github-29'] }]
    expect(level('github', { review: 'not_needed', accessClaimIds: ['github-p1'], gates }, others).level).toBe('no_review_found')
    expect(level('github', { review: 'not_needed' }).level).toBe('unclear')
    expect(level('github', { audience: 'pilot', review: 'not_needed', limitClaimIds: ['github-4'] }, others).level).not.toBe('self_serve')
    expect(level('github', { audience: 'me', review: 'not_needed' }, others)).toMatchObject({ level: 'self_serve', notTested: expect.stringContaining('Authorize') })
  })
  it('Slack: two stages of one review make twelve weeks, and later changes are not part of it', () => {
    const facts = load('slack'), r = route({ review: 'needed_before_outside_users', reviewClaimIds: ['slack-7', 'slack-31'], waitStageClaimIds: ['slack-14', 'slack-15'] })
    expect(levelOf(r, facts, searched).level).toBe('review_first'); expect(Math.round(waitOf(r, 'review_first', facts).totalMaxDays!)).toBe(84)
  })
  it.each([['slack', 'slack-p1'], ['google', 'google-p3'], ['hubspot', 'hubspot-p1'], ['linkedin', 'linkedin-1']])('%s: one wrong word from the writer cannot hide that a review is needed', (slug, cited) => expect(level(slug, { review: 'not_needed', accessClaimIds: [cited] }, [], { attempts: false }).level).toBe('unclear'))
  it('Notion: "review is not required" stands beside an optional listing', () => {
    expect(level('notion', { review: 'not_needed', accessClaimIds: ['notion-6'] }, ['notion-6', 'notion-7', 'notion-8']).level).toBe('self_serve')
    expect(level('notion', { review: 'not_needed', accessClaimIds: ['notion-6'], reviewClaimIds: [] }, ['notion-7', 'notion-8', 'notion-9']).level).toBe('self_serve')
  })
  it('a fact filed under other routes still counts against a route that cites it', () => expect(level('slack', { review: 'needed_before_outside_users', reviewClaimIds: ['slack-7'] }, ['slack-7']).level).toBe('review_first'))
  it('a wait is only for an audience that sits through the review', () => expect(waitOf(route({ audience: 'me', waitStageClaimIds: ['slack-14'] }), 'self_serve', load('slack')).stages).toEqual([]))
  it('every "who can connect" fact says whether it is before or after review', () => { for (const slug of ['google', 'slack', 'github', 'notion', 'shopify', 'docusign', 'linkedin', 'hubspot', 'microsoft', 'spotify']) for (const c of load(slug).claims.values()) if (c.id !== 'microsoft-p2') expect(!!c.access).toBe(c.question === 'pre_review_access') })
})
