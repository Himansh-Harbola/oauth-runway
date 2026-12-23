import { describe, expect, it } from 'vitest'
import { aboutBuilding, docsSite, kindOf, OfficialSites, sourceOf } from '../lib/official.ts'

const at = (home: string, url: string, prepare?: (s: OfficialSites) => void) => { const s = new OfficialSites(home); prepare?.(s); return sourceOf(url, s) }
describe('who is speaking', () => {
  it.each(['https://developers.facebook.com/docs/threads/get-started', 'https://discord.com/developers/docs/topics/oauth2', 'https://docs.github.com/en/rest/issues/issues', 'https://docs.slack.dev/messaging/threads'])('documentation about threads, topics or issues is no forum: %s', url => expect(kindOf(url)).toBe('docs'))
  it.each(['https://support.google.com/docs/thread/123/abc', 'https://learn.microsoft.com/en-us/answers/questions/123/abc', 'https://developers.facebook.com/community/threads/123', 'https://github.com/acme/api/issues/12', 'https://acme.com/questions/how-long', 'https://help.developer.intuit.com/s/question/0D5TR00001WfHLQ0A3/production-connection-limit', 'https://developer.acme.com/topic/0TO5w000000hAbCGAU'])('a question somebody asked still is: %s', url => expect(kindOf(url)).toBe('forum'))
  it.each([
    ['strava.com', 'https://developers.strava.com/docs/authentication', 'official'], ['strava.com', 'https://appsforstrava.com/guide', 'reported'], ['strava.com', 'https://communityhub.strava.com/developers-api-7/review-1', 'official_forum'],
    ['linkedin.com', 'https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review', 'official'], ['linkedin.com', 'https://learn.microsoft.com/en-us/entra/x', 'reported'], ['github.com', 'https://github.blog/changelog/2026-11-02-x/', 'official'],
    ['github.com', 'https://github.blog/engineering/x', 'official_blog'], ['github.com', 'https://github.com/someone/repo/blob/main/README.md', 'reported'], ['github.com', 'https://github.com/orgs/community/discussions/1', 'official_forum'],
    ['sendgrid.com', 'https://www.twilio.com/docs/sendgrid', 'official'], ['good.co.uk', 'https://evil.co.uk/docs', 'reported'], ['notion.com', 'https://someone.notion.site/guide', 'reported'], ['slack.com', 'https://composio.dev/auth/slack', 'composio'],
    ['strava.com', 'not a url', 'reported'],
  ])('%s: %s is %s', (home, url, expected) => expect(at(home, url)).toBe(expected))
  it('needs two hints before it trusts a lookalike ending', () => {
    const seen = ['https://acme.dev/a', 'https://www.acme.dev/b', 'https://acme.dev/c']
    expect(at('acme.com', 'https://acme.dev/docs', s => s.addSameName(seen))).toBe('official_unconfirmed')
    expect(at('acme.com', 'https://acme.dev/docs', s => { s.addSameName(seen); s.add('https://acme.dev/', 'linked') })).toBe('official')
    expect(at('acme.com', 'https://acme.dev/docs', s => s.addSameName(seen.slice(1)))).toBe('reported')
  })
  it('a post by a user is not the provider speaking, even when the provider is the site', () => {
    expect(at('reddit.com', 'https://www.reddit.com/r/redditdev/comments/1ptuyr8/has_anyone/')).toBe('official_forum'); expect(at('reddit.com', 'https://www.reddit.com/user/someone/')).toBe('official_forum')
    expect(at('reddit.com', 'https://www.reddit.com/r/redditdev/wiki/oauth2/')).toBe('official'); expect(at('reddit.com', 'https://developers.reddit.com/docs/guides/faq')).toBe('official')
    // Threads' documentation is Meta's, and what a person posts on Threads is not.
    expect(at('threads.com', 'https://developers.facebook.com/documentation/threads/get-started')).toBe('official'); expect(at('threads.com', 'https://www.threads.com/@someone/post/C8XygmlP51Q')).toBe('official_forum'); expect(at('acme.com', 'https://acme.com/@someone/status/12')).toBe('official_forum'); expect(at('acme.com', 'https://acme.com/@acme')).toBe('official')
    expect(at('youtube.com', 'https://www.youtube.com/watch?v=abc')).toBe('official_forum'); expect(at('acme.com', 'https://www.reddit.com/r/acme/comments/1/x/')).toBe('reported')
  })
  it('knows the brand with a company word behind it, but only when the provider links to it', () => {
    const own = (s: OfficialSites) => { for (const url of ['https://redditinc.com/policies/developer-terms', 'https://support.reddithelp.com/hc/en-us/articles/1', 'https://redditfans.com/', 'https://reddit-stats.io/']) s.addRelated(url) }
    expect(at('reddit.com', 'https://redditinc.com/policies/developer-terms', own)).toBe('official_unconfirmed'); expect(at('reddit.com', 'https://support.reddithelp.com/hc/en-us/articles/2', own)).toBe('official_unconfirmed')
    expect(at('reddit.com', 'https://redditfans.com/x', own)).toBe('reported'); expect(at('reddit.com', 'https://reddit-stats.io/', own)).toBe('reported'); expect(at('reddit.com', 'https://redditinc.com/policies/developer-terms')).toBe('reported')
  })
  it('treats a corner of a shared docs host as its own site', () => {
    expect(at('acme.com', 'https://other.readme.io/docs')).toBe('reported')
    expect(at('acme.com', 'https://acme.readme.io/docs', s => s.add('https://acme.readme.io/', 'linked'))).toBe('official_unconfirmed')
    expect(at('acme.com', 'https://other.readme.io/docs', s => { s.add('https://acme.readme.io/', 'linked'); s.add('https://acme.readme.io/', 'same_name') })).toBe('reported')
  })
  it('tells pages about building an app from the rest of a provider\'s site', () => {
    for (const url of ['https://www.typeform.com/developers/get-started/applications', 'https://shopify.dev/apps/launch', 'https://help.acme.com/x', 'https://www.acme.com/pricing', 'https://www.acme.com/legal/api', 'https://www.acme.com/partners/technology']) expect(aboutBuilding(url), url).toBe(true)
    for (const url of ['https://www.typeform.com/templates/background-verification-authorization-form-template', 'https://slackreview.typeform.com/to/Oetfq1', 'https://www.acme.com/customers/story', 'no address']) expect(aboutBuilding(url), url).toBe(false)
  })
  it('reads whole words of an address', () => { expect(kindOf('https://a.dev/community-management/overview')).toBe('other'); expect(kindOf('https://community.a.dev/t/1')).toBe('forum'); expect(kindOf('https://a.dev/docs/changelog/2026')).toBe('changelog') })
})

it('a search of "its own pages" goes where the documentation stands', () => {
  const at = (own: string, ...urls: string[]) => docsSite(urls, new OfficialSites(own), own)
  expect(at('threads.com', 'https://www.threads.com/@someone/post/1', 'https://developers.facebook.com/documentation/threads/overview')).toBe('facebook.com')
  expect(at('linkedin.com', 'https://www.linkedin.com/developers/', 'https://learn.microsoft.com/en-us/linkedin/shared/a', 'https://learn.microsoft.com/en-us/linkedin/shared/b')).toBe('microsoft.com')
  expect(at('acme.com', 'https://acme.com/docs/a', 'https://acme.com/docs/b', 'https://developers.facebook.com/docs/acme', 'https://developers.facebook.com/docs/b', 'https://developers.facebook.com/docs/c')).toBe('acme.com')
  expect(at('acme.com')).toBe('acme.com')
})
