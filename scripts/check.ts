// Asks real sign-in pages about an invented client ID: node scripts/check.ts
import { checkSetup, signInLink } from '../lib/setup-check.ts'
import { safeFetch } from '../lib/safe-fetch.ts'
const PAGES: Record<string, string> = { Google: 'https://accounts.google.com/o/oauth2/v2/auth', Strava: 'https://www.strava.com/oauth/authorize', LinkedIn: 'https://www.linkedin.com/oauth/v2/authorization', Salesforce: 'https://login.salesforce.com/services/oauth2/authorize', Xero: 'https://login.xero.com/identity/connect/authorize',
  Zoom: 'https://zoom.us/oauth/authorize', Dropbox: 'https://www.dropbox.com/oauth2/authorize', Slack: 'https://slack.com/oauth/v2/authorize', GitHub: 'https://github.com/login/oauth/authorize', HubSpot: 'https://app.hubspot.com/oauth/authorize', Notion: 'https://api.notion.com/v1/oauth/authorize', Spotify: 'https://accounts.spotify.com/authorize', Figma: 'https://www.figma.com/oauth', QuickBooks: 'https://appcenter.intuit.com/connect/oauth2', Microsoft: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', Etsy: 'https://www.etsy.com/oauth/connect' }
const input = { clientId: '1234567890made-up', redirectUri: 'https://backend.composio.dev/api/v3/toolkits/auth/callback', scopes: 'openid' }
for (const [name, url] of Object.entries(PAGES)) try {
  const a = await checkSetup(url, input)
  let extra = ''
  if (process.argv[2] === name) { const r = await safeFetch(signInLink(url, input)); extra = `\n   ${r.status} ${r.url.slice(0, 200)}\n   ${r.body.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 700)}` }
  console.log(name.padEnd(11), a.state.padEnd(15), a.note.slice(0, 90), extra)
} catch (e) { console.log(name.padEnd(11), 'FAILED', String(e).slice(0, 100)) }
