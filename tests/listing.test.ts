import { describe, expect, it } from 'vitest'
import { library, titleOf } from '../lib/library.ts'
import { guideMarkdown } from '../lib/markdown.ts'
import { samePage } from '../lib/pages.ts'
import { rank } from '../lib/pipeline/discover.ts'
import { routeCare } from '../lib/prompts.ts'
import type { Claim, Guide } from '../lib/schema.ts'
import { viewOf } from '../lib/view.ts'
import { conditions, reachesUnlisted } from '../lib/words.ts'
import { claim } from './make.ts'

/**
 * Five of the first eleven real runs took the listing in the provider's store for the only way to everyone.
 * The provider's own sentence that says otherwise now stands beside that answer, and the model is asked once more.
 */
const PRIVATE = 'We recommend publishing your app as a private app to use and distribute it with your customers immediately.'

describe('an app that no store lists', () => {
  it.each([PRIVATE, 'Private apps can be used in production and shared with selected users via an installation link. They do not require a marketplace listing.', 'An unlisted app is available for anyone to install from your own website.'])('reaches customers: %s', quote => expect(reachesUnlisted(quote)).toBe(true))
  it.each(['Private apps can only be installed in the account that created them, not by other customers.', 'Unlisted apps cannot be shared with outside users.', 'Private apps are only available to your own workspace, so other customers never see them.', 'Your customers can find the app in the marketplace.', 'Custom fields can be shared with any user.'])('says nothing of the kind: %s', quote => expect(reachesUnlisted(quote)).toBe(false))

  const slack = library().get('slack')!, wide = slack.computed!.routes.find(r => r.audience === 'everyone')!
  const guide = (claims: Claim[], over: Partial<Guide> = {}): Guide => ({ ...slack, status: 'live', claims: [...slack.claims.filter(c => !c.quantity && !reachesUnlisted(c.quote)), ...claims], ...over })
  const way = claim('way', { question: 'pre_review_access', access: 'before_review', quote: PRIVATE, statement: 'You can publish a private app and hand it to customers at once.' })
  const small = (g: Guide) => viewOf(g).routes.find(r => r.who === 'everyone' && r.variant === wide.variant)!, WORDS = 'you may not need the listing'
  it('is named beside the answer that asks for the listing, with the sentence as its proof', () => {
    const route = small(guide([way]))
    expect(wide.level).toBe('review_first'); expect(route.small).toContain(WORDS); expect(route.gates.find(g => g.words === WORDS)?.proof).toEqual(['way'])
    expect(guideMarkdown(viewOf(guide([way])), titleOf(slack), 'https://example.test')).toContain('You may not need the listing')
  })
  it('is not named when no page says so, when such apps are capped, or in a guide that was read against the pages', () => {
    const cap = (quote: string) => claim('cap', { question: 'limits_before_review', audience: 'pilot', quote, quantity: { min: null, max: 25, unit: 'install', per: null } })
    expect(small(guide([])).small).not.toContain(WORDS); expect(small(guide([way, cap('An unlisted app can have up to 25 installs.')])).small).not.toContain(WORDS); expect(small(guide([way], { status: 'library' })).small).not.toContain(WORDS)
    expect(small(guide([way, cap('Up to 25 users can access the sandbox.')])).small).toContain(WORDS)
  })
  it('is pointed out to a small model, by the numbers of the facts', () => {
    expect(routeCare([way, claim('other', { quote: 'Reviews take two weeks.' })])).toMatch(/without a listing: way\.$/); expect(routeCare([claim('other', { quote: 'Reviews take two weeks.' })])).not.toContain('without a listing:')
  })
})

describe('a page that is listed twice', () => {
  const run = { subject: { name: 'Quillbox', site: 'quillbox.com', sites: { ownsSection: () => false, standing: () => 'confirmed' }, docs: 'quillbox.com' } } as unknown as Parameters<typeof rank>[0]
  it('takes one place, and is opened where it was found', () => {
    expect(samePage('https://quillbox.com/docs/review.md')).toBe(samePage('https://quillbox.com/docs/review')); expect(samePage('https://quillbox.com/docs/readme-first')).not.toBe(samePage('https://quillbox.com/docs/read'))
    expect(rank(run, ['https://quillbox.com/docs/review.md', 'https://quillbox.com/docs/review'].map(url => ({ url, title: 'App review', excerpt: '' }))).map(c => c.url)).toEqual(['https://quillbox.com/docs/review.md'])
  })
})

describe('a list of bans', () => {
  it('is marked with the line that forbids, whatever it is about', () => {
    expect(conditions('Developer agrees not to:\n(a) copy the look of the product\n(b) hide the name of the app')).toEqual(['Developer agrees not to:\n(a) copy the look of the product\n(b) hide the name of the app'])
  })
})
