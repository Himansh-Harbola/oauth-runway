import type { Guide, StepKind } from './schema.ts'

/** The part every guide shares: how a finished provider app goes into Composio. Written once, from Composio's own docs. */

export const CALLBACK = 'https://backend.composio.dev/api/v3/toolkits/auth/callback'
const DOCS = 'https://docs.composio.dev/docs/authentication'

export type ExtraStep = { kind: StepKind; title: string; detail: string; doneWhen: string; /** To say in front when no earlier step of the chosen audience has copied the keys. */ copyFirst?: string; copy: { label: string; value: string; code?: boolean }[]; links: { label: string; href: string }[] }

/** SLACK, GOOGLE, X_TWITTER: the start of an environment variable name. It cannot begin with a digit, so 1Password becomes APP_1PASSWORD. */
const envName = (name: string) => (name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'APP').replace(/^(?=\d)/, 'APP_')
export const secretNames = (name: string) => ({ id: `${envName(name)}_CLIENT_ID`, secret: `${envName(name)}_CLIENT_SECRET` })

export function composioCode(guide: Pick<Guide, 'app'>): string {
  const { name, composio } = guide.app, env = secretNames(name)
  return `// npm install @composio/core, then: node --env-file=.env auth-config.mjs
import { Composio } from '@composio/core'

const { ${env.id}, ${env.secret} } = process.env
if (!${env.id} || !${env.secret}) throw new Error('Set ${env.id} and ${env.secret} first.')

const composio = new Composio() // reads COMPOSIO_API_KEY
const config = await composio.authConfigs.create('${composio?.page ?? 'your-toolkit'}', {
  type: 'use_custom_auth',
  authScheme: 'OAUTH2',
  name: '${name.replace(/'/g, '')}, our own app',
  credentials: {
    client_id: ${env.id},
    client_secret: ${env.secret},
    oauth_redirect_uri: '${CALLBACK}', // exactly the address you entered at ${name.replace(/[\r\n]/g, ' ')}
    scopes: 'first-scope,second-scope', // the permissions you chose. Without this line Composio asks for its own default set
  },
})
console.log(config.id) // starts with ac_`
}
/** The same for every app: the page that one person opens to connect. */
export const LINK_CODE = `// node --env-file=.env connect.mjs
import { Composio } from '@composio/core'

const composio = new Composio() // reads COMPOSIO_API_KEY
// First your own ID for this person, then the ID that starts with ac_.
const request = await composio.connectedAccounts.link('your-user-id', 'ac_...')
console.log(request.redirectUrl) // this person opens it, signs in and agrees`

/** A toolkit that takes a key, or a server's own credentials, has no use for a redirect address or an OAuth script. */
export const takesOauth = (composio: Guide['app']['composio']) => !composio || composio.auth.some(a => /^(?:OAUTH1|OAUTH2|DCR_OAUTH)$/.test(a))

/** First: the address to register. Second: the keys, right before the first connection. `ownDomain`: the provider checks who owns the callback's domain. */
export function composioSteps(guide: Pick<Guide, 'app'>, ownDomain = false): [ExtraStep, ExtraStep] {
  const { name, composio } = guide.app, env = secretNames(name), copyFirst = `Copy the client ID and the client secret from your app's page at ${name}. If it shows separate keys for development and production, take the pair for the accounts that will connect. `
  const where = 'Enter it in the form that creates the app or, if the form does not ask, in the app\'s OAuth or redirect settings afterwards. A form that asks only for a domain wants the part between https:// and the next slash. Copy it exactly: with most providers one different character makes every connection fail.'
  // Without a toolkit there is nothing at Composio to send people back to.
  if (!composio) return [
    { kind: 'console_form', title: 'Choose the redirect address before you create the app', detail: `${name} asks where to send people after they agree. ${name} is not in the list of toolkits that Composio publishes, so use an address on your own server, such as https://your-domain.com/oauth/callback. ${where}`, doneWhen: `The address is ready to paste into ${name}'s form or settings.`, copy: [], links: [{ label: 'Look it up in Composio\'s toolkits', href: 'https://docs.composio.dev/toolkits' }] },
    { kind: 'composio_config', title: 'Give the client ID and secret to your server', copyFirst, detail: `Keep the two values in environment variables called ${env.id} and ${env.secret}, and use them in your own server's OAuth code. Never paste the secret into a chat.`, doneWhen: 'Your server can read both values.', copy: [], links: [] },
  ]
  return [
    {
      kind: 'console_form', title: 'Get the redirect address before you create the app',
      detail: `${name} asks where to send people after they agree. With Composio it is the address below. ${where}${composio.guideUrl ? ' Composio\'s own click-by-click pages may still show an older address that ends in /api/v1/auth-apps/add. What counts is that the address here and the oauth_redirect_uri in your auth config are the same.' : ''}${ownDomain ? ` ${name} wants proof that you own the domain, so before a review register an address on your own domain that answers 302 to this one and passes the query string on unchanged. That address then goes into oauth_redirect_uri as well.` : ''} Not using Composio? Use your own server's callback address.`,
      doneWhen: `The address is ready to paste into ${name}'s form or settings.`,
      copy: [{ label: 'Redirect address', value: CALLBACK }], links: [{ label: 'Using your own OAuth app with Composio', href: `${DOCS}/programmatic-auth-configs` }, { label: 'Using an address on your own domain', href: `${DOCS}/white-labeling-authentication` }],
    },
    {
      kind: 'composio_config', title: 'Give the client ID and secret to Composio', copyFirst,
      detail: `Put the two values in environment variables called ${env.id} and ${env.secret}. Then your agent can run the first script once. Put the permissions you chose into its scopes line. The second script makes the link that a person opens to connect. Never paste the secret into a chat.${ownDomain ? ' The script uses Composio\'s own address. Once you register one on your own domain, put that one into oauth_redirect_uri of this auth config, because both must be the same.' : ''}`,
      doneWhen: 'The first script prints an ID that starts with ac_, and the second prints a link.', copy: [{ label: 'Create the auth config', value: composioCode(guide), code: true }, { label: 'Make a link for one person', value: LINK_CODE, code: true }], links: [{ label: 'Choosing scopes in Composio', href: `${DOCS}/controlling-scopes` }, { label: 'Connecting an account', href: 'https://docs.composio.dev/docs/tools-direct/authenticating-tools' }],
    },
  ]
}
