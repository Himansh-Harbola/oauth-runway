import { describe, expect, it } from 'vitest'
import { conflictPairs, outcomeOf } from '../lib/compute.ts'
import { ANY_COMPANY, capOf, CLOSED, decides, doorOf, gatesOf, levelOf, signLine, waitOf, waitWords, workOf, workWords } from '../lib/levels.ts'
import { attempt, claim, facts, route, searched } from './make.ts'

const cap = claim('cap', { question: 'limits_before_review', audience: 'pilot', quantity: { min: null, max: 10, unit: 'user', per: null } })
const wait = claim('wait', { question: 'review_time', audience: 'everyone', quantity: { min: 7, max: 10, unit: 'business_day', per: null } })
const needed = claim('needed', { question: 'review_trigger', audience: 'everyone' })

describe('how hard is it', () => {
  it('a cap that carries the first customers never carries "anyone"', () => {
    const f = facts([cap, needed, wait])
    expect(levelOf(route({ audience: 'pilot', review: 'needed_above_cap', limitKind: 'users', limitClaimIds: ['cap'] }), f, searched).level).toBe('limited')
    expect(levelOf(route({ review: 'needed_above_cap', limitKind: 'users', limitClaimIds: ['cap'], reviewClaimIds: ['needed'] }), f, searched).level).toBe('review_first')
  })
  it('if ten outsiders can connect without review, so can you', () => expect(levelOf(route({ audience: 'me', review: 'not_needed', limitClaimIds: ['cap'] }), facts([cap]), searched).level).toBe('self_serve'))
  it('a rule about "before review" for everyone does not prove that nobody needs one', () => expect(levelOf(route({ review: 'not_needed', reviewClaimIds: ['needed'] }), facts([needed]), searched).level).toBe('unclear'))
  it('"needed past 100 servers" means that below 100 nobody asks', () => {
    const past = claim('past', { question: 'review_trigger', audience: 'all', statement: 'Verification is required for the app to scale past 100 servers.' }), f = facts([past]), cited = { review: 'needed_above_cap' as const, limitKind: 'users' as const, reviewClaimIds: ['past'], limitClaimIds: ['past'], accessClaimIds: ['past'] }
    expect(levelOf(route({ audience: 'me', review: 'not_needed', accessClaimIds: ['past'] }), f, searched)).toMatchObject({ level: 'self_serve', because: ['past'] })
    expect(levelOf(route({ audience: 'pilot', ...cited }), f, searched).level).toBe('limited'); expect(capOf(route({ audience: 'pilot', ...cited }), f)).toEqual({ max: 100, unit: 'server', claimId: 'past' })
    expect(levelOf(route({ ...cited }), f, searched).level).toBe('review_first'); expect(levelOf(route({ review: 'not_needed', accessClaimIds: ['past'] }), f, searched).level).toBe('unclear')
    // A floor is not a cap: ten active workspaces are what you need before you may ask.
    const floor = claim('floor', { question: 'review_trigger', audience: 'all', statement: 'You can submit once your app reaches at least 10 active workspaces.' })
    expect(levelOf(route({ audience: 'me', review: 'not_needed', accessClaimIds: ['floor'] }), facts([floor]), searched).level).toBe('unclear')
  })
  it('a missing privacy policy address is a field to fill in, not a review', () => {
    const field = claim('field', { question: 'pre_review_access', audience: 'pilot', polarity: 'denies', access: 'closed', statement: 'Other users cannot authorize the integration if the privacy policy and terms of service URLs have not been provided.' })
    const at = (audience: 'pilot' | 'everyone', c = field) => levelOf(route({ audience, review: 'not_needed', limitClaimIds: ['field'] }), facts([c]), searched).level
    expect(at('pilot')).toBe('no_review_found'); expect(at('everyone')).toBe('no_review_found')
    expect(at('everyone', { ...field, statement: 'Other users cannot authorize the integration until it is approved and its terms of service URL is set.' })).toBe('unclear')
    expect(at('everyone', { ...field, statement: 'Other users cannot connect until the app is published.' })).toBe('unclear')
  })
  it('"access requires approval" counts wherever the reader filed it, if the writer cites it for the review', () => {
    const asked = claim('asked', { question: 'prerequisites', audience: 'all', statement: 'Access requires approval under the Responsible Builder Policy.' })
    const at = (c = asked, over = {}) => levelOf(route({ audience: 'pilot', review: 'needed_before_outside_users', reviewClaimIds: ['asked'], ...over }), facts([c]), searched).level
    expect(at()).toBe('review_first')
    expect(at({ ...asked, statement: 'The app needs a name and a logo.' })).not.toBe('review_first')
    expect(at({ ...asked, statement: 'A workspace admin must approve the app before members can use it.' })).not.toBe('review_first')
    expect(at({ ...asked, sourceKind: 'reported' })).not.toBe('review_first')
    expect(at(asked, { reviewClaimIds: [], accessClaimIds: ['asked'] })).not.toBe('review_first')
  })
  it('a rule about later versions does not stand before the first one', () => {
    const later = claim('later', { question: 'review_trigger', audience: 'all', appliesTo: 'new version in an already approved package' })
    expect(levelOf(route({ audience: 'me', review: 'not_needed' }), facts([later]), searched).level).toBe('no_review_found')
    expect(levelOf(route({ audience: 'me', review: 'not_needed' }), facts([{ ...later, appliesTo: 'every package' }]), searched).level).toBe('unclear')
  })
  it('a clause in the terms and a company\'s own administrator are not a review', () => {
    const me = route({ audience: 'me', review: 'not_needed' }), level = (statement: string, question: 'review_trigger' | 'pre_review_access' = 'review_trigger') => levelOf(me, facts([claim('x', { question, audience: 'all', access: question === 'pre_review_access' ? 'after_review' : null, statement })]), searched).level
    expect(level('The provider may modify, amend or change the requirements to publish an application at any time and in its sole discretion.')).toBe('no_review_found')
    expect(level('The app blocks requests for resources your organization owns until an admin approves the app.', 'pre_review_access')).toBe('no_review_found')
    expect(level('Apps must be approved by a workspace administrator before they can be installed.')).toBe('no_review_found')
    expect(level('Your app may change at any time. Every app must pass a review before others can connect.')).toBe('unclear')
    expect(level('Our administrators review and approve every app before others can connect.')).toBe('unclear')
    expect(level('Your app is automatically authorized when you create it.')).toBe('no_review_found')
    expect(level('An app is not automatically approved.')).toBe('unclear')
    expect(level('Unpublished apps may require enablement by an Acme Admin.')).toBe('no_review_found')
    expect(level('When the scopes of an app change, it must be re-authorized.')).toBe('no_review_found')
    expect(level('Every app must pass a review, and is re-reviewed each year.')).toBe('unclear')
  })
  it('"typically" in the source is "usually" in the guide', () => {
    const says = (quote: string) => waitWords(waitOf(route({ reviewClaimIds: ['needed'], waitStageClaimIds: ['w'] }), 'review_first', facts([needed, { ...wait, id: 'w', quote }])))
    expect(says('Reviews typically take 7 to 10 business days.')).toBe('usually 7 to 10 business days'); expect(says('Reviews take 7 to 10 business days.')).toBe('7 to 10 business days')
    const short = { ...wait, id: 'w', quote: 'Typically within five minutes you will see the result.', quantity: { min: null, max: 5, unit: 'minute' as const, per: null } }
    expect(waitWords(waitOf(route({ reviewClaimIds: ['needed'], waitStageClaimIds: ['w'] }), 'review_first', facts([needed, short])))).toBe('usually within 5 minutes')
  })
  it('silence is not good news', () => {
    expect(levelOf(route({ review: 'not_needed' }), facts([]), searched).level).toBe('no_review_found')
    expect(levelOf(route({ review: 'not_needed' }), facts([]), { ...searched, reviewSearchSucceeded: false }).level).toBe('unclear')
    expect(levelOf(route({ review: 'not_needed' }), facts([]), { ...searched, unreadReviewPage: true }).level).toBe('unclear')
  })
  it('a route that cites its own review needs one, even if the writer wonders about other ways', () => {
    const f = facts([needed]), unsure = { reviewClaimIds: ['needed'] }
    expect(levelOf(route(unsure), f, searched).level).toBe('review_first'); expect(levelOf(route({ ...unsure, exists: 'unclear' }), f, searched).level).toBe('unclear')
    expect(levelOf(route({ audience: 'me' }), { ...facts([claim('listing')]), elsewhere: new Set(['listing']) }, searched).level).toBe('no_review_found'); expect(levelOf(route({ audience: 'me' }), facts([claim('listing')]), searched).level).toBe('unclear')
  })
  it('a forum post never decides', () => expect(levelOf(route({ review: 'needed_before_outside_users', reviewClaimIds: ['f'] }), facts([claim('f', { sourceKind: 'official_forum' })]), searched).level).toBe('no_review_found'))
  it('a company blog decides for a year, and only with a date we read ourselves', () => {
    expect(decides(claim('b', { sourceKind: 'official_blog', sourceDate: '2026-12-08' }))).toBe(true)
    expect(decides(claim('b', { sourceKind: 'official_blog', sourceDate: '2025-06-01' }))).toBe(false)
    expect(decides(claim('b', { sourceKind: 'official_blog', pageDate: '2026-12-08' }))).toBe(false)
  })
  it('a door that has shut is not a door for partners', () => {
    const shut = claim('shut', { question: 'eligibility', audience: 'all', statement: 'New requests for public API access are no longer accepted from 31 October 2026.' }), f = facts([shut]), r = route({ audience: 'me', creation: 'closed', eligibilityClaimIds: ['shut'] })
    expect(levelOf(r, f, searched).level).toBe('gated'); expect(doorOf(r, [shut])).toBe(CLOSED)
    expect(signLine(r, 'gated', workOf(r, [r]), waitOf(r, 'gated', f), f)).toBe('closed to new apps')
    for (const statement of ['Registration of new applications is closed.', 'The API stopped accepting new sign-ups in May.', 'Access for new developers ends on 1 March.']) expect(doorOf(r, [{ ...shut, statement }]), statement).toBe(CLOSED)
    // Without words that say so, or on a route that is only for some, it stays what it was.
    expect(doorOf(r, [{ ...shut, statement: 'Only approved companies may use this API.' }])).toBe(ANY_COMPANY); expect(doorOf({ ...r, creation: 'company_or_partner_only' }, [shut])).toBe(ANY_COMPANY)
  })
  it('a target is not a promise', () => { expect(waitWords(waitOf(route({ reviewClaimIds: ['needed'], waitStageClaimIds: ['w'] }), 'review_first', facts([needed, { ...wait, id: 'w', quote: 'We aim to send a decision within 10 business days.', quantity: { min: null, max: 10, unit: 'business_day', per: null } }])))).toBe('usually within 10 business days') })
  it('closed routes need a rule that says so', () => {
    const e = claim('e', { question: 'eligibility' })
    expect(levelOf(route({ creation: 'company_or_partner_only', eligibilityClaimIds: ['e'] }), facts([e]), searched).level).toBe('gated')
    expect(levelOf(route({ creation: 'company_or_partner_only' }), facts([e]), searched).level).not.toBe('gated')
  })
  it('an attempt counts for the person who made it, and says what was not tried', () => {
    const f = facts([], [attempt()])
    expect(levelOf(route({ audience: 'me', review: 'not_needed' }), f, searched)).toMatchObject({ level: 'self_serve', notTested: 'Not tested: authorising.' })
    expect(levelOf(route({ review: 'not_needed' }), f, searched).level).toBe('no_review_found')
    expect(levelOf(route({ audience: 'me', review: 'not_needed' }), facts([], [attempt({ reached: 'created' })]), searched).level).toBe('no_review_found')
  })
  it('approval by software is self-serve when the provider says so', () => expect(levelOf(route({ review: 'automatic', reviewClaimIds: ['needed'] }), facts([needed]), searched).level).toBe('self_serve'))
})

describe('the line on the sign', () => {
  const f = facts([cap, needed, wait]), line = (r: ReturnType<typeof route>) => { const { level } = levelOf(r, f, searched); return signLine(r, level, workOf(r, [r]), waitOf(r, level, f), f) }
  it('names the cap', () => expect(line(route({ audience: 'pilot', review: 'needed_above_cap', limitKind: 'users', limitClaimIds: ['cap'], workItems: ['create_account'] }))).toBe('5 to 15 min, works for up to 10 users'))
  it('puts work before the published wait', () => expect(line(route({ review: 'needed_before_outside_users', reviewClaimIds: ['needed'], waitStageClaimIds: ['wait'], workItems: ['reviewer_questions'] }))).toBe('1 to 4 hours of work, then review: 7 to 10 business days'))
  it('never invents a wait', () => {
    const r = route({ review: 'needed_before_outside_users', reviewClaimIds: ['needed'], workItems: ['reviewer_questions'] }), said = (...claims: ReturnType<typeof claim>[]) => { const all = facts([needed, ...claims]); return signLine(r, 'review_first', workOf(r, [r]), waitOf(r, 'review_first', all), all) }
    expect(said()).toContain('a review, wait not published'); expect(said(claim('fan', { question: 'review_time', sourceKind: 'reported', quantity: wait.quantity }))).toContain('a review, wait not published')
    expect(said(claim('post', { question: 'review_time', sourceKind: 'official_blog', quantity: wait.quantity }))).toContain('a review, no firm time published')
  })
  it('counts the people in "once 50 users link, you have two weeks"', () => {
    const big = claim('big', { question: 'limits_before_review', audience: 'pilot', quantity: { min: null, max: 500, unit: 'user', per: null } }), soon = claim('soon', { question: 'limits_before_review', audience: 'pilot', quote: 'once your app links **50** Dropbox users, you will have two weeks to apply', quantity: { min: null, max: 2, unit: 'week', per: null } })
    const r = route({ audience: 'pilot', review: 'needed_above_cap', limitKind: 'users', limitClaimIds: ['big', 'soon'], workItems: ['create_account'] }), all = facts([big, soon])
    expect(signLine(r, 'limited', workOf(r, [r]), waitOf(r, 'limited', all), all)).toBe('5 to 15 min, works for up to 50 users')
  })
  it('a floor is not a cap', () => {
    const floor = claim('floor', { question: 'limits_before_review', audience: 'pilot', quote: 'will not be reviewed until your app has linked at least 50 users', quantity: { min: 50, max: null, unit: 'user', per: null } }), r = route({ audience: 'pilot', limitKind: 'users', limitClaimIds: ['floor'] })
    expect(capOf(r, facts([floor]))).toBeNull(); expect(capOf(r, facts([{ ...floor, quantity: null }]))).toBeNull()
  })
  it('time we measured replaces only the work it covers', () => {
    const r = route({ audience: 'me', workItems: ['create_account', 'create_app_console', 'redirect_and_scopes', 'first_connection'] })
    expect(workOf(r, [r], { minutes: 8, covers: ['create_app_console', 'redirect_and_scopes'] })).toEqual({ min: 23, max: 53, basis: 'part_timed' }); expect(workOf(r, [r])).toEqual({ min: 35, max: 85, basis: 'estimate' })
  })
  it('finding no review means nothing when the route itself is in doubt', () => expect(levelOf(route({ audience: 'pilot', exists: 'unclear', creation: 'unclear' }), facts([]), searched).level).toBe('unclear'))
  it('says what else stands in the way, if a fact backs it', () => {
    const pays = claim('pays', { question: 'cost' }), r = route({ review: 'needed_before_outside_users', reviewClaimIds: ['needed'], gates: [{ kind: 'payment', claimIds: ['pays'] }, { kind: 'plan', claimIds: ['needed'] }] })
    expect(gatesOf(r, facts([pays, needed]))).toEqual([{ kind: 'payment', claimIds: ['pays'] }])
    // Two conditions of one kind are said once, with both facts behind them.
    const f = facts([claim('first', { question: 'eligibility' }), claim('second', { question: 'prerequisites' }), needed]), two = route({ review: 'needed_before_outside_users', reviewClaimIds: ['needed'], gates: [{ kind: 'eligibility', claimIds: ['first'] }, { kind: 'eligibility', claimIds: ['second'] }] })
    expect(gatesOf(two, f)).toEqual([{ kind: 'eligibility', claimIds: ['first', 'second'] }]); expect(signLine(two, 'review_first', workOf(two, [two]), waitOf(two, 'review_first', f), f).split('entry conditions apply')).toHaveLength(2)
  })
  it('speaks in rounded words', () => expect([workWords({ min: 0, max: 0 }), workWords({ min: 30, max: 80 }), workWords({ min: 40, max: 200 }), workWords({ min: 120, max: 420 }), workWords({ min: 480, max: 3120 })]).toEqual(['no hands-on work', '30 to 80 min', '40 min to 3 hours', '2 to 7 hours', '1 to 7 working days']))
})

describe('how accounts connect', () => {
  const oauth = claim('a', { question: 'create_app', statement: 'Register an OAuth app in the console.' }), key = claim('k', { question: 'auth_type', statement: 'The API uses an API key.' })
  const says = (outcome: 'own_app' | 'api_key_only', ...ids: string[]) => ({ outcome, outcomeClaimIds: ids })
  it('the provider\'s own docs beat a catalog row', () => expect(outcomeOf(says('own_app', 'a'), [oauth], { outcome: 'api_key_only', basis: 'catalog' })).toMatchObject({ outcome: 'own_app', outcomeBasis: 'claims' }))
  it('a page that only mentions keys does not cancel OAuth that is known to work', () => expect(outcomeOf(says('api_key_only', 'k'), [key], { outcome: 'own_app', basis: 'catalog' })).toMatchObject({ outcome: 'own_app', outcomeBasis: 'catalog' }))
  it('accepts "key only" when nothing says otherwise', () => expect(outcomeOf(says('api_key_only', 'k'), [key], null)).toMatchObject({ outcome: 'api_key_only', outcomeBasis: 'claims' }))
  it('ignores an answer without a source', () => expect(outcomeOf(says('api_key_only'), [], null)).toMatchObject({ outcome: 'own_app', outcomeBasis: 'default' }))
})

describe('facts that may disagree', () => {
  const time = (id: string, max: number, unit: 'day' | 'business_day' | 'week', over = {}) => claim(id, { question: 'review_time', quantity: { min: null, max, unit, per: null }, ...over })
  it('pairs different figures for the same thing', () => expect(conflictPairs([time('x', 10, 'business_day'), time('y', 10, 'day')])).toEqual([{ topic: 'review_time', claimIds: ['x', 'y'] }]))
  it('knows two weeks is fourteen days', () => expect(conflictPairs([time('x', 2, 'week'), time('y', 14, 'day')])).toEqual([]))
  it('leaves different products alone', () => expect(conflictPairs([time('x', 1, 'day', { appliesTo: 'Sheets add-ons' }), time('y', 9, 'day', { appliesTo: 'marketplace apps' })])).toEqual([]))
})
