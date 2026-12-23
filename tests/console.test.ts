import { describe, expect, it } from 'vitest'
import { consoleOf } from '../lib/console.ts'
import { authorizeUrlIn } from '../lib/pipeline/read.ts'

const page = (at: string, ...links: [string, string][]) => ({ finalUrl: `https://docs.quillbox.com/${at}`, links: links.map(([href, text]) => ({ href, text })) }), own = (url: string) => /quillbox\.com/.test(url)

describe('where the app is made', () => {
  const apps: [string, string] = ['https://quillbox.com/developers/apps?new=1#top', 'My apps']
  it('takes the address that the docs themselves call the place for apps', () => {
    expect(consoleOf([page('a', apps, ['https://docs.quillbox.com/apps', 'Apps']), page('b', apps)], own)).toEqual({ url: 'https://quillbox.com/developers/apps', seenOn: 'https://docs.quillbox.com/a' })
    expect(consoleOf([page('a', ['https://quillbox.com/create/oauth', 'quillbox.com/create/oauth'])], own)?.url).toBe('https://quillbox.com/create/oauth')
  })
  it('stays silent when two places look alike, and never offers another company, a page to read or a list of what you allowed', () => {
    expect(consoleOf([page('a', apps, ['https://console.quillbox.com/', 'Console'])], own)).toBeNull()
    for (const [href, text] of [['https://dashboard.other.example/apps', 'App dashboard'], ['https://docs.quillbox.com/dashboard', 'Dashboard'], ['https://mypartnerportal.quillbox.com', 'Partner Portal'], ['https://quillbox.com/settings/applications', 'OAuth apps page'], ['https://quillbox.com/pricing', 'Create an app'], ['http://quillbox.com/apps', 'My apps'], ['https://quillbox.com/apps', 'See what others have made with us']]) expect(consoleOf([page('a', [href, text]), page('b', [href, text])], own), href).toBeNull()
  })
  it('takes the settings page for the API before the one that lists connected apps', () => {
    const api: [string, string] = ['https://www.quillbox.com/settings/api', 'https://www.quillbox.com/settings/api'], mine: [string, string] = ['https://www.quillbox.com/settings/apps', 'https://www.quillbox.com/settings/apps']
    expect(consoleOf([page('a', api, mine), page('b', api)], own)?.url).toBe('https://www.quillbox.com/settings/api')
  })
})

describe('where a user says yes', () => {
  const run = { subject: { sites: { standing: () => 'official' } } } as unknown as Parameters<typeof authorizeUrlIn>[1], read = (text: string) => authorizeUrlIn([{ text }] as unknown as Parameters<typeof authorizeUrlIn>[0], run)
  it('is the address for a server, even when the docs print the one for phones more often', () => {
    expect(read('GET https://quillbox.com/oauth/authorize. On Android: https://quillbox.com/oauth/mobile/authorize or again https://quillbox.com/oauth/mobile/authorize')).toBe('https://quillbox.com/oauth/authorize')
    expect(read('Only https://quillbox.com/oauth/mobile/authorize is printed')).toBe('https://quillbox.com/oauth/mobile/authorize')
  })
})
