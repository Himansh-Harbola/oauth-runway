import { describe, expect, it } from 'vitest'
import { checkClaim, findQuote, listHeading, withoutHeading } from '../lib/check.ts'
import { compute } from '../lib/compute.ts'
import { consoleOf } from '../lib/console.ts'
import { library, titleOf } from '../lib/library.ts'
import { waitOf } from '../lib/levels.ts'
import { providerEmail } from '../lib/handoff.ts'
import { guideMarkdown } from '../lib/markdown.ts'
import { linksIn } from '../lib/pages.ts'
import { rank } from '../lib/pipeline/discover.ts'
import { OfficialSites } from '../lib/official.ts'
import { beside, check, goesElsewhere, verifiedFirst } from '../lib/pipeline/facts.ts'
import { fromTheStart } from '../lib/pipeline/write.ts'
import { withoutIds } from '../lib/repair.ts'
import type { Claim, DraftRoutes, DraftSteps, Guide } from '../lib/schema.ts'
import { htmlToText, markdownToText } from '../lib/text.ts'
import { viewOf } from '../lib/view.ts'
import { comesClose, conditions, sentencesFor, sentencesIn } from '../lib/words.ts'
import { claim, facts, route, searched } from './make.ts'

/** What the twelfth real run showed. A script had drawn the app by chance, Aircall, and only the two smallest models answered. */
describe('the numbers of the facts', () => {
  it.each([
    ['Only the person who creates the account can verify it. ID: p4.1, p11.1, p24.1.', 'Only the person who creates the account can verify it.'],
    ['Make sure that the account is active before starting. Sources: p2.6, p2.7, p12.2', 'Make sure that the account is active before starting.'],
    ['You are limited to one individual per subscription [p13.5].', 'You are limited to one individual per subscription.'],
    ['Copy the secret (p4.1 and p4.2), then store it.', 'Copy the secret, then store it.'],
    ['TLS 1.2 is needed, and version 2.10 of the API.', 'TLS 1.2 is needed, and version 2.10 of the API.'],
  ])('do not stand in a text: %s', (written, read) => expect(withoutIds(written)).toBe(read))
  it('stay in their own list', () => expect(withoutIds({ detail: 'Do it. IDs: p1.2', claimIds: ['p1.2', 'o1'], order: 3, none: null })).toEqual({ detail: 'Do it.', claimIds: ['p1.2', 'o1'], order: 3, none: null }))
})

describe('the place where an app is made', () => {
  const own = (u: string) => /^https:\/\/(?:[\w-]+\.)*quillbox\.com/.test(u), at = (href: string, text = 'Quillbox Dashboard') => consoleOf([{ finalUrl: 'https://quillbox.com/help', links: [{ href, text }] }], own)?.url
  it('is the front door of the dashboard when the link goes to a room about something else', () => {
    expect(at('https://dashboard.quillbox.com/numbers')).toBe('https://dashboard.quillbox.com'); expect(at('https://dashboard.quillbox.com/settings/api-keys')).toBe('https://dashboard.quillbox.com/settings/api-keys')
    expect(at('https://console.quillbox.com/oauth/clients')).toBe('https://console.quillbox.com/oauth/clients'); expect(at('https://portal.quillbox.com/support/articles/1')).toBeUndefined()
  })
})

describe('a private app of one\'s own', () => {
  type Step = DraftSteps['steps'][number]
  const step = (audience: Step['audience'], kind: Step['kind'], title: string, carriesOver = true): Step => ({ audience, variant: null, carriesOver, kind, title, detail: '', doneWhen: '', claimIds: [] }) as Step
  const routes = (customers: string) => ({ outcome: 'own_app', outcomeClaimIds: [], fork: null, routes: [route({ audience: 'me', providerName: 'Private app' }), route({ audience: 'pilot', providerName: customers }), route({ audience: 'everyone', providerName: customers })], otherRoutes: [], startEarly: [], clockNotes: [], conflicts: [] }) as unknown as DraftRoutes
  const mine = [step('me', 'account_signup', 'Create an account'), step('me', 'console_form', 'Start building your private app'), step('me', 'copy_secret', 'Copy the key of your private app')], theirs = [step('pilot', 'provider_review', 'Wait for the partner approval'), step('pilot', 'api_create', 'Register the redirect address'), step('pilot', 'test_connection', 'Connect a customer')]
  const carried = (r: DraftRoutes, steps: Step[]) => fromTheStart(r, steps).filter(s => s.audience === 'me' && s.carriesOver).map(s => s.title)
  it('is no step for customers who get an app of another kind', () => expect(carried(routes('Technology Partner'), [...mine, ...theirs])).toEqual(['Create an account']))
  it('stays in their list when it is their way in too, or when no other step makes an app', () => {
    expect(carried(routes('Private app'), [...mine, ...theirs])).toHaveLength(3); expect(carried(routes('Technology Partner'), [...mine, theirs[0], theirs[2]])).toHaveLength(3)
  })
})

describe('a fee for something else', () => {
  const slack = library().get('slack')!, named = slack.claims.map(c => ({ ...c, product: c.product ?? 'Slack app' })), fee = claim('fee', { question: 'cost', product: 'Text message registration', statement: 'A $46 one-time fee applies for each brand.', quote: '$46 one-time fee for brand registration' })
  const guide = { ...slack, claims: [...named.filter(c => c.question !== 'cost'), { ...fee, product: 'Slack app', id: 'own', statement: 'A $5 fee applies for each app.' }, fee], draft: { ...slack.draft!, routes: { ...slack.draft!.routes, routes: slack.draft!.routes.routes.map(r => ({ ...r, summaryClaimIds: [...r.summaryClaimIds, 'own'] })) } } } as unknown as Guide
  it('is not among the costs, and further down it says what it is about', () => {
    const view = viewOf(guide); expect(view.costs.map(c => c.proof[0])).toEqual(['own']); expect(view.proofs.fee.about).toBe('Text message registration'); expect(view.proofs.own.about).toBeUndefined()
    expect(guideMarkdown(view, titleOf(guide), 'https://example.test')).toContain('(About: Text message registration.)')
  })
})

/** Aircall's docs come as Markdown with tags inside. 8 of its 18 lost statements stood in sentences with one, the application form among them. */
describe('a tag in a Markdown page', () => {
  const page = 'Complete the <Anchor label="form" target="_blank" href="https://quillbox.com/partners/signup/">application form</Anchor> to apply.<br />We answer within 5 business days.'
  it('does not cut a sentence in two, and its address is kept', () => {
    const text = markdownToText(page); expect(text).toBe('Complete the [application form](https://quillbox.com/partners/signup/) to apply.\nWe answer within 5 business days.')
    const said = claim('a', { question: 'prerequisites', statement: 'Developers apply with the application form.', quote: 'Complete the application form to apply.' })
    expect(checkClaim(said, page)).toBe('quote_not_on_page'); expect(checkClaim(said, text)).toBeNull(); expect(linksIn(text, 'https://quillbox.com/docs')).toEqual([{ href: 'https://quillbox.com/partners/signup/', text: 'application form' }])
  })
  it.each([
    ['click **<svg width="16" aria-label="gear"><path d="M8 0a8 8"></path></svg> Settings**.', 'click ** Settings**.'],
    ['<Card title="Create an app" href="/docs/create">\nIn five minutes.\n</Card>', '[Create an app](/docs/create)\n\nIn five minutes.\n'],
    ['Send <YOUR_API_ID> and <your-client-id> with <user_scope>, or write to <support@quillbox.com>.', 'Send <YOUR_API_ID> and <your-client-id> with <user_scope>, or write to <support@quillbox.com>.'],
    ['Open /files/<path> with a <Token> from <https://quillbox.com/oauth>.', 'Open /files/<path> with a <Token> from <https://quillbox.com/oauth>.'],
    ['```html\n<a href="x">y</a>\n```\nand `<br />` in code', '```html\n<a href="x">y</a>\n```\nand `<br />` in code'],
    ['Two &lt;b&gt; signs &amp; more <!-- a note for editors --> here', 'Two <b> signs & more   here'],
  ])('goes, and code and placeholders stay: %s', (written, read) => expect(markdownToText(written).replace(/ {2,}(?=Settings)/, ' ')).toBe(read))
  it('costs no time on a broken page', () => { const start = performance.now(); markdownToText('<Anchor href="x" '.repeat(60_000)); markdownToText('<!-- '.repeat(200_000)); markdownToText('`'.repeat(200_001)); expect(performance.now() - start).toBeLessThan(2000) })
})

/** The thirteenth, Aikido Security, was drawn by chance too. Its page says it in one sentence, and the answer for customers was "not enough evidence". */
describe('"your app needs to be verified"', () => {
  const said = (quote: string, over: Partial<Claim> = {}) => verifiedFirst(claim('v', { question: 'pre_review_access', audience: 'pilot', access: null, statement: quote, quote, ...over }))
  it.each(['To be able to connect to 3rd party account, your app needs to be verified.', 'Your integration must be approved before other companies can install it.', "Until your app has been reviewed, you won't be able to authenticate any additional athletes to your app."])('lets others in only afterwards: %s', quote => {
    expect(said(quote)).toMatchObject({ access: 'after_review', audience: 'pilot' }); expect(said(quote, { audience: 'me' }).audience).toBe('pilot'); expect(said(quote, { audience: 'everyone' }).audience).toBe('pilot')
  })
  it('speaks of everyone when it is about a public listing', () => expect(said('Your app must be approved before other users can find it in the marketplace.', { audience: 'everyone' })).toMatchObject({ access: 'after_review', audience: 'everyone' }))
  it.each(['Until your app is approved, only 25 other users can connect to it.', 'Your domain must be verified by a customer.', 'Before an app is approved and published, it remains in a private state.', 'External users cannot authorize the app until it is set to Live.', 'Other users can install your app with a link.'])('and another sentence stays as it was: %s', quote => expect(said(quote).access).toBeNull())
  it('is the answer for customers and for everyone, and leaves your own account alone', () => {
    const rule = said('To be able to connect to 3rd party account, your app needs to be verified.'), needs = (audience: 'pilot' | 'everyone') => route({ audience, creation: 'unclear', review: 'needed_before_outside_users', reviewClaimIds: ['v'] })
    const levels = (c: Claim) => compute({ routes: { outcome: 'own_app', outcomeClaimIds: [], fork: null, routes: [route({ audience: 'me', review: 'not_needed' }), needs('pilot'), needs('everyone')], otherRoutes: [], startEarly: [], clockNotes: [], conflicts: [] } as unknown as DraftRoutes, steps: null }, [c], [], searched as never, []).routes.map(r => r.level)
    expect(levels(rule)).toEqual(['no_review_found', 'review_first', 'review_first']); expect(levels({ ...rule, access: null })).toEqual(['no_review_found', 'unclear', 'unclear'])
  })
})

describe('customers who take the same way as everyone', () => {
  it('wait for the same reviews, also when the page speaks of everyone', () => {
    const wait = claim('w', { question: 'review_time', audience: 'everyone', statement: 'We answer within 5 business days.', quote: 'We answer within 5 business days.', quantity: { min: null, max: 5, unit: 'business_day', per: null } }), pilot = route({ audience: 'pilot', waitStageClaimIds: ['w'] })
    expect(waitOf(pilot, 'review_first', { ...facts([wait]), sameRoute: ['everyone'] }).stages).toHaveLength(1); expect(waitOf(pilot, 'review_first', facts([wait])).stages).toHaveLength(0)
  })
})

describe('what else the two runs showed', () => {
  it('a translated copy under /docs-fr/ takes no place', () => {
    const sites = { ownsSection: () => false, standing: () => 'confirmed' } as never, hit = (url: string) => ({ url, title: 'Quillbox app review', excerpt: 'Quillbox reviews every OAuth app.' })
    expect(rank({ subject: { name: 'Quillbox', site: 'quillbox.com', sites, docs: 'quillbox.com' } }, ['https://help.quillbox.com/docs/docs-fr/api', 'https://help.quillbox.com/docs-ja/api', 'https://help.quillbox.com/docs/api', 'https://help.quillbox.com/docs-api/it'].map(hit)).map(c => c.url).sort()).toEqual(['https://help.quillbox.com/docs-api/it', 'https://help.quillbox.com/docs/api'])
  })
  it('an instruction right after a rule is pointed out with it', () => {
    const page = 'Your app can now connect to your own account. To connect to another account, your app needs to be verified. Contact us via chat or by mail.\n\nEvery app must pass a review before it is listed. Our team is spread over nine countries.'
    expect(conditions(page)).toEqual(['To connect to another account, your app needs to be verified. Contact us via chat or by mail.', 'Every app must pass a review before it is listed.'])
  })
  it('a price that the writer left out counts only when it is the price of an app, an account or the API', () => {
    const slack = library().get('slack')!, price = (id: string, statement: string) => claim(id, { question: 'cost', statement, quote: statement }), guide = { ...slack, claims: [...slack.claims.filter(c => c.question !== 'cost'), price('deep', 'Deep Review costs 1 credit ($1) per pull request.'), price('plan', 'The API needs the Pro plan, $30 a month.')] } as unknown as Guide
    expect(viewOf(guide).costs.map(c => c.proof[0])).toEqual(['plan'])
  })
})

/** The first run on the public site, Acuity Scheduling: a page of another integration platform named its own callback address, and step 3 told the reader to enter it. */
describe('the callback address of another product', () => {
  const own = new OfficialSites('quillbox.com'), said = (quote: string) => goesElsewhere({ quote, statement: 'You must register a redirect URI.' }, own)
  it.each(['Callback URIs: Enter the Redirect URI as https://api.withplatform.com/callbacks/v1/oauth', 'Set the callback URL to `https://unify.otherhub.com/vault/callback`.', 'In Postman, use https://oauth.pstmn.io/v1/callback as the callback URL.'])('is no fact for this reader: %s', quote => expect(said(quote)).toBe(true))
  it.each(['The redirect URI may be http://localhost:3000/callback or http://127.0.0.1:8000/callback.', 'For example https://your-app.com/oauth/callback', 'We use https://my-weather-app-custom-url.ngrok.io/oauth/callback as the redirect URI.', 'Send users to https://dashboard.quillbox.com/oauth/authorize?redirect_uri=YOURS', 'The redirect URI https://backend.composio.dev/api/v3/toolkits/auth/callback works.', 'Redirect URIs must use [TLS](https://developer.mozilla.org/en-US/docs/Glossary/TLS).', 'Redirect URIs must match exactly.'])('and these stay: %s', quote => expect(said(quote)).toBe(false))
})

/** The same run had the right facts, and all three answers were "not enough evidence": reviews of two other programs stood unexplained beside them. */
describe('a review of another program', () => {
  const sentence = (id: string, quote: string, over: Partial<Claim> = {}) => claim(id, { quote, statement: quote, product: 'OAuth2 client', audience: 'all', ...over })
  const many = sentence('many', 'OAuth2 is recommended if many different users on Quillbox need to authenticate.', { question: 'auth_type' }), made = sentence('made', 'Register an OAuth2 client to get started.', { question: 'create_app' })
  const reseller = sentence('reseller', 'Unless and until we approve your Reseller Tools implementation, you may not publicize your participation in our Reseller Program.', { question: 'review_trigger', audience: 'everyone', product: 'Reseller Program' })
  const demo = sentence('demo', 'Promptly upon our request, you will provide us with a Demo Account to test your integration and otherwise review your participation.', { question: 'review_trigger', audience: 'me', product: 'Developer Products' })
  const levels = (claims: Claim[], over: Partial<DraftRoutes['routes'][number]> = {}) => { const way = (audience: 'me' | 'pilot' | 'everyone') => route({ audience, review: 'not_needed', accessClaimIds: [claims[0].id], reviewClaimIds: [], ...over })
    return compute({ routes: { outcome: 'own_app', outcomeClaimIds: [], fork: null, routes: [way('me'), way('pilot'), way('everyone')], otherRoutes: [], startEarly: [], clockNotes: [], conflicts: [] } as unknown as DraftRoutes, steps: null }, claims, [], searched, [], undefined, 'Quillbox').routes.map(r => r.level) }
  it('leaves the answer at "no review found", and never makes it "no review"', () => expect(levels([many, made, reseller, demo])).toEqual(['no_review_found', 'no_review_found', 'no_review_found']))
  it('keeps the answer open when no cited page speaks of other people', () => expect(levels([made, reseller])).toEqual(['no_review_found', 'no_review_found', 'unclear']))
  it('keeps it open when the sentence names no other program, or when the writer was not sure', () => {
    expect(levels([many, made, { ...reseller, quote: 'Unless and until we approve it, you may not publish your implementation.' }])[2]).toBe('unclear'); expect(levels([many, made, reseller], { review: 'unclear' })[2]).toBe('unclear')
  })
  it('a duty on request stops nobody, and access on request does', () => {
    expect(levels([made, demo])).toEqual(['no_review_found', 'no_review_found', 'no_review_found'])
    for (const quote of ['Access to the OAuth API is available upon request after we approve your app.', 'You must send a review request before others can connect.']) expect(levels([made, sentence('gate', quote, { question: 'review_trigger' })])[2]).toBe('unclear')
  })
  it('Composio\'s other way in is offered for your own account when it takes a user name and key', () => {
    const slack = library().get('slack')!, basic = viewOf({ ...slack, app: { ...slack.app, composio: { ...slack.app.composio!, managed: false, mcpTwin: null, auth: ['OAUTH2', 'BASIC'] } } })
    expect(basic.shortcuts.map(s => s.title)).toEqual(['Your own account, without an OAuth app']); expect(basic.shortcuts[0].text).toContain('should not have to hand theirs over')
  })
})

/** The first run of the final version, Ticketmaster: under "What it costs" stood the most that Ticketmaster would ever pay. */
describe('what stands beside the point', () => {
  it.each([['cost', 'Our total liability for all claims in connection with the API will not exceed one hundred dollars ($100.00).'], ['cost', 'We are not liable for damages of any kind.'], ['common_errors', 'The total cumulative liability will not exceed $100.'], ['prerequisites', 'Please complete the reCAPTCHA before submitting the form.']] as const)('is no fact: %s, %s', (question, quote) => expect(beside({ question, quote })).toBe(true))
  it.each([['cost', 'The API costs $100 a month.'], ['prerequisites', 'You are liable for how your app uses the data.'], ['create_app', 'Create a reCAPTCHA key for your site first.']] as const)('and this stays: %s, %s', (question, quote) => expect(beside({ question, quote })).toBe(false))
})

/** Under an open question stand sentences that no model has read. The name of a link, a line of advertising or a cap on damages is no answer. */
describe('a sentence that comes close', () => {
  it.each([['cost', 'Fees and Taxes Information'], ['cost', 'The total cumulative liability will not exceed one hundred dollars ($100.00).'], ['ai_rules', 'Learn in-demand AI skills to build the career you want.'], ['ai_rules', '# Eligibility for AI apps'], ['review_trigger', '[Request Certificates](https://trust.example.com/resources)']] as const)('is not this: %s, %s', (question, sentence) => expect(comesClose(question, sentence)).toBe(false))
  it.each([['cost', 'A fee of $75 is charged for each review.'], ['cost', '$99 per year'], ['review_trigger', 'Business verification required'], ['ai_rules', 'You may not use the data to train AI models.']] as const)('and may be this: %s, %s', (question, sentence) => expect(comesClose(question, sentence)).toBe(true))
  it('carries no list mark', () => expect(sentencesIn(htmlToText('<ul><li>Apps with more than 25 users need a review by our team.</li></ul>'))).toEqual(['Apps with more than 25 users need a review by our team.']))
})

/** The seventeenth run, Zendesk. The agent had found the wait, and our own check threw it out, because the sentence does not say "review". */
describe('a wait that is called a turnaround time', () => {
  const says = 'You can expect a turnaround time of 1-3 weeks for new app submissions and 1-2 weeks for updates to existing apps.', page = `Submit your app\n\n${says}\n\n### Requirements\n\nYou must meet certain requirements.`
  const wait = { question: 'review_time' as const, statement: 'You can expect a turnaround time of 1 to 3 weeks for new app submissions.', quote: 'a turnaround time of 1-3 weeks for new app submissions', quantity: { min: 1, max: 3, unit: 'week' as const, per: null }, polarity: 'asserts' as const }
  it('is kept as the time of a review', () => expect(checkClaim(wait, page)).toBeNull())
  it('and is seen by the rules that look for it', () => { expect(sentencesFor('review_time', page)).toEqual([says]); expect(conditions(page)).toContain(says) })
  it('while the life of a token stays out', () => expect(checkClaim({ ...wait, statement: 'An access token lasts 30 days.', quote: 'After the submission an access token lasts 30 days.', quantity: { min: 30, max: 30, unit: 'day', per: null } }, 'After the submission an access token lasts 30 days.')).toBe('not_a_review_time'))
})

/** Zendesk again: lines that nobody should have to read. */
describe('what the page says about its own gaps', () => {
  const copy = (id: string) => structuredClone(library().get(id)!) as Guide
  it('calls a disagreement by its name and not by our own word for it', () => {
    const guide = [...library().values()].map(g => structuredClone(g) as Guide).find(g => viewOf(g).conflicts.length)!, named = (topic: string) => { guide.computed!.conflicts.forEach(c => Object.assign(c, { topic, by: 'writer' })); return viewOf(guide).conflicts[0].topic }
    expect(named('token_lifetime')).toBe('How long access and refresh tokens last, and what makes a user connect again')
    expect(named('some_other_word')).toBe('some other word'); expect(named('Who may install the app')).toBe('Who may install the app')
  })
  it('takes a usual value and its range for one setting', () => {
    const guide = [...library().values()].map(g => structuredClone(g) as Guide).find(g => viewOf(g).conflicts.length)!, pair = viewOf(guide).conflicts[0].proof.slice(0, 2), before = viewOf(guide).conflicts.length
    const say = (first: string, second: string) => { guide.claims.forEach(c => { if (pair.includes(c.id)) Object.assign(c, { statement: c.id === pair[0] ? first : second, question: 'token_lifetime', quantity: null }) }); guide.computed!.conflicts = [{ topic: 'token_lifetime', claimIds: pair, by: 'writer' }]; return viewOf(guide).conflicts.length }
    expect(before).toBeGreaterThan(0); expect(say('The default lifetime of an access token is 30 minutes.', 'It must be more than 300 seconds and less than 172800 seconds.')).toBe(0)
    expect(say('An access token lasts 30 minutes.', 'An access token lasts 8 hours.')).toBe(1)
  })
  it('sends nobody to a page that is gone', () => {
    const guide = copy('dropbox'), page = (url: string, status: number) => ({ url, title: 'A page', status, via: 'unreadable', sourceKind: 'official' as const, words: 0, reason: `answered ${status}` })
    guide.coverage.pages = [page('https://docs.acme.com/gone', 404), page('https://docs.acme.com/closed', 403), page('https://docs.acme.com/removed', 410)]
    expect(viewOf(guide).unread.map(p => p.url)).toEqual(['https://docs.acme.com/closed'])
  })
  it('takes no page of an API reference for the place where apps are made', () => {
    const reference = 'https://developer.quillbox.com/api-reference/registry/integrations', guide = copy('dropbox')
    expect(consoleOf([{ finalUrl: 'https://quillbox.com/help', links: [{ href: reference, text: 'Quillbox Integrations' }] }], () => true)).toBeNull()
    guide.app.console = { url: reference, seenOn: 'https://quillbox.com/help' }; expect(viewOf(guide).madeAt).toBeNull()
    guide.app.console = { url: 'https://quillbox.com/developers/apps', seenOn: 'https://quillbox.com/help' }; expect(viewOf(guide).madeAt?.url).toBe('https://quillbox.com/developers/apps')
  })
})

/** The sixteenth run: the pages of Ticketmaster speak of an API key only. That it has OAuth came from Composio's list, and the guide did not say so. */
describe('an OAuth app that nobody has seen', () => {
  const slack = library().get('slack')!
  const silent = (over: Partial<Guide> = {}): Guide => ({ ...slack, status: 'live', outcomeBasis: 'catalog', observations: [], claims: slack.claims.map(c => ({ ...c, quote: 'To run a successful call, pass your key.' })), ...over })
  const text = (g: Guide) => guideMarkdown(viewOf(g), titleOf(g), 'https://example.org')
  it('is named as an assumption near the top, among the open points and in the email', () => {
    const view = viewOf(silent()), email = providerEmail(view, 'Slack', 'pilot', view.fork?.options[0].key ?? null)
    expect(view.assumed).toBe("The steps assume one, because Composio's list names OAuth for Slack.")
    expect(text(silent())).toContain("This guide rests on the pages it cites. We found no OAuth app on them. The steps assume one, because Composio's list names OAuth for Slack.")
    expect(view.unconfirmed[0].text).toMatch(/^How to create an OAuth app at Slack, and whether it offers one at all\. We found none/)
    expect(email?.body).toContain('How to create an OAuth app at Slack, and whether it offers one at all.')
    expect(email?.body).not.toContain('We found none')
  })
  it.each<[string, Partial<Guide>]>([
    ...['All OAuth apps are created privately by default.', 'Copy the **Client key** and the **Client secret** of your app.', 'Add additional OAuth Redirect URIs, if applicable'].map((said): [string, Partial<Guide>] => [`a page says: ${said}`, { claims: slack.claims.map((c, i) => ({ ...c, sourceKind: 'official', quote: i ? 'Pass your key.' : said })) }]),
    ['the answer rests on the provider\'s own facts', { outcomeBasis: 'claims' }],
    ['the provider wants a key only', { outcome: 'api_key_only' }],
    ['there are no steps, as after a run that stopped early', { draft: { ...slack.draft!, steps: null } }],
  ])('is not doubted when %s', (_, over) => expect(viewOf(silent(over)).assumed).toBeNull())
  it('is still an assumption when only a kit for phones or Composio speaks of one', () => {
    const first = (over: Partial<Claim>) => silent({ claims: slack.claims.map((c, i) => ({ ...c, quote: 'Pass your key.', ...(i ? {} : over) })) })
    expect(viewOf(first({ product: 'Authentication SDK', quote: 'The SDK needs the redirect URI of your app.' })).assumed).toBeTruthy(); expect(viewOf(first({ sourceKind: 'composio', quote: 'If you use your own OAuth app, add these addresses.' })).assumed).toBeTruthy()
  })
  it('is doubted in none of our own guides', () => expect([...library().values()].filter(g => viewOf(g).assumed)).toEqual([]))
})

/** The same run found the rule that nobody may earn money with the API, and our own check threw it out: the "not" stood at the top of the list. */
describe('a line of a list of things you must not do', () => {
  const page = htmlToText('<h2>Rules</h2><p>You shall:</p><ol><li>Name us in your app.</li></ol><p>This list is not complete. <strong>You shall not:</strong></p><ol class="x"><li>Use the API to spam or harass users.</li><li><p>Sell, lease, or sublicense the API or derive revenues from its use.</p></li></ol><h2>Fees</h2><p>There is no charge. You need:</p><ul><li>A company email address.</li></ul>')
  const said = (quote: string) => ({ question: 'eligibility' as const, statement: 'You may not do this.', quote, quantity: null, polarity: 'denies' as const })
  it('keeps the mark of a list, also around a paragraph', () => expect(page).toMatch(/You shall not:\n+- Use the API to spam or harass users\.\n+- Sell, lease, or sublicense/))
  it('knows the heading of its list', () => {
    expect(listHeading('Sell, lease, or sublicense the API or derive revenues from its use.', page)).toBe('you shall not:'); expect(listHeading('- Use the API to spam or harass users.', page)).toBe('you shall not:'); expect(listHeading('Name us in your app.', page)).toBe('you shall:'); expect(listHeading('There is no charge.', page)).toBeNull()
  })
  it('is a prohibition, and a line under "You shall" is none', () => { expect(checkClaim(said('Sell, lease, or sublicense the API or derive revenues from its use.'), page)).toBeNull(); for (const other of ['Name us in your app.', 'A company email address.']) expect(checkClaim(said(other), page), other).toBe('denial_without_sentence') })
  it('is found when a model joins it with the heading, and nothing else is cut', () => {
    for (const joined of ['You shall not: Sell, lease, or sublicense the API or derive revenues from its use.', '**You shall not:** - Sell, lease, or sublicense the API or derive revenues from its use.', 'You shall not: [...] Sell, lease, or sublicense the API or derive revenues from its use.']) expect(withoutHeading(joined, page), joined).toBe('Sell, lease, or sublicense the API or derive revenues from its use.')
    // The heading of another list, a sentence with a colon, and a line that the page does not have.
    for (const kept of ['You need: Sell, lease, or sublicense the API or derive revenues from its use.', 'There is no charge.', 'You shall not: Eat the API.']) expect(withoutHeading(kept, page)).toBe(kept)
  })
  it('becomes a rule that holds, with its heading, and the reader sees both', () => {
    const run = { subject: { name: 'Quillbox', site: 'quillbox.com', sites: new OfficialSites('quillbox.com') } } as never, terms = { id: 'p1', url: 'https://quillbox.com/terms', finalUrl: 'https://quillbox.com/terms', title: 'Terms', status: 200, via: 'direct', text: page, forModel: page, links: [], fetchedAt: '2026-12-24T06:00:00.000Z', published: null } as never
    const raw = { audience: 'all', appliesTo: 'every app', product: null, pageId: 'p1', access: null, pageDate: null, speaker: null, quantity: null } as const
    const { claims, rejected } = check(run, [{ ...raw, question: 'eligibility', polarity: 'denies', statement: 'You may not sell the API or earn money with it.', quote: 'You shall not: Sell, lease, or sublicense the API or derive revenues from its use.' }, { ...raw, question: 'eligibility', polarity: 'denies', statement: 'No name is needed.', quote: 'Name us in your app.' }], [terms])
    expect(rejected.map(r => r.reason)).toEqual(['denial_without_sentence']); expect(claims).toHaveLength(1); expect(claims[0]).toMatchObject({ polarity: 'asserts', quote: 'Sell, lease, or sublicense the API or derive revenues from its use.' }); expect(claims[0].context).toMatch(/^you shall not:\n- /)
    const slack = library().get('slack')!, shown = viewOf({ ...slack, claims: [...slack.claims, { ...claims[0], support: 'yes' }] })
    expect(shown.proofs[claims[0].id].note).toBe('Stands in a list under "You shall not:".'); expect(shown.alsoAsked[0].text).toBe('You may not sell the API or earn money with it.')
  })
  it('is pointed out to the small models together with its heading, and the ban on earning money once more by itself', () => {
    const marked = conditions(page).filter(p => /You shall not:/.test(p)); expect(marked).toHaveLength(2)
    expect(marked.find(p => p.includes('\n'))).toMatch(/spam or harass[\s\S]*derive revenues/); expect(marked.find(p => !p.includes('\n'))).toBe('This list is not complete. You shall not: Sell, lease, or sublicense the API or derive revenues from its use.')
  })
  it('takes the heading along for the second look, and passes there again', () => { const near = findQuote('Sell, lease, or sublicense the API', page)!.near; expect(near).toContain('you shall not:'); expect(checkClaim(said('Sell, lease, or sublicense the API or derive revenues from its use.'), 'you shall not:\n- users. - sell, lease, or sublicense the api or derive revenues from its use. fees')).toBeNull() })
})
