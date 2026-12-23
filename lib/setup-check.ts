import { safeFetch } from './safe-fetch.ts'
import { htmlToText } from './text.ts'

/** "Check my setup": builds the exact sign-in link, and asks the provider's sign-in page whether it knows the client ID. */

export type SetupInput = { clientId: string; redirectUri: string; scopes: string }
export type SetupAnswer = { state: 'known' | 'unknown_client' | 'wrong_redirect' | 'after_sign_in'; note: string }

/** Secrets have shapes. Anything that looks like one is refused before it goes anywhere. */
const SECRET = /^(?:GOCSPX-|shpss_|xox[abpes]-|gh[opsu]_|github_pat_|sk_(?:live|test)_|sk-|AIza|-----BEGIN)|secret/i
export function problemWith({ clientId, redirectUri }: SetupInput): string | null {
  if (SECRET.test(clientId.trim())) return 'That looks like a secret, not a client ID. Never paste it here. If you pasted a real one, replace it at the provider.'
  if (!clientId.trim() || clientId.length > 300 || /\s/.test(clientId.trim())) return 'Paste the client ID exactly as the provider shows it.'
  try { if (!/^https?:$/.test(new URL(redirectUri).protocol)) return 'The redirect address must start with https://.' } catch { return 'The redirect address must be a full address, starting with https://.' }
  return null
}

export function signInLink(authorizeUrl: string, { clientId, redirectUri, scopes }: SetupInput): string {
  const url = new URL(authorizeUrl)
  url.searchParams.set('client_id', clientId.trim()); url.searchParams.set('redirect_uri', redirectUri.trim()); url.searchParams.set('response_type', 'code')
  if (scopes.trim()) url.searchParams.set('scope', scopes.trim().replace(/[\s,]+/g, ' '))
  url.searchParams.set('state', 'setup-check')
  return url.href
}

const BAD_REDIRECT = /redirect[_ ]?ur[il][^.]{0,60}(mismatch|invalid|not (?:match|registered|allowed|valid)|does(?:n't| not) match)|(?:invalid|bad|mismatch\w*)[^.]{0,30}redirect/i
const BAD_CLIENT = /invalid[_ ]?client|client[_ ]?id[^.]{0,60}(?:invalid|not (?:found|valid|recogni[sz]ed)|unknown|incorrect|missing|does(?:n't| not) exist)|(?:unknown|invalid|unrecogni[sz]ed)[^.]{0,30}(?:client|application|app\b)|application (?:not found|with identifier)|oauth client was not found|deleted_client/i

/** Reads what the sign-in page answered. When it cannot tell, it says so instead of guessing. */
export function readAnswer(status: number, address: string, body: string): SetupAnswer {
  const seen = decodeURIComponent(address.replace(/%(?![0-9a-f]{2})/gi, '%25')).replace(/\+/g, ' ') + ' ' + htmlToText(body).slice(0, 60_000)
  if (BAD_REDIRECT.test(seen)) return { state: 'wrong_redirect', note: 'The provider knows this client ID but not this redirect address. Register exactly the address above.' }
  if (BAD_CLIENT.test(seen)) return { state: 'unknown_client', note: 'The provider does not recognise this client ID. Check for a missing character, or that the app was not deleted.' }
  if (status >= 400) return { state: 'after_sign_in', note: `The provider answered ${status} without saying why. Open the link yourself to see its message.` }
  return { state: 'after_sign_in', note: 'No error before sign-in. Some providers only check after you sign in, so open the link and look for your app\'s name.' }
}

export async function checkSetup(authorizeUrl: string, input: SetupInput, signal?: AbortSignal): Promise<SetupAnswer> {
  const wrong = problemWith(input)
  if (wrong) return { state: 'after_sign_in', note: wrong }
  if (authorizeUrl.includes('{')) return { state: 'after_sign_in', note: 'This provider\'s sign-in address differs for each customer, so it cannot be checked from here. Open the install link from the provider\'s console instead.' }
  const reply = await safeFetch(signInLink(authorizeUrl, input), { signal, timeoutMs: 10_000 })
  return readAnswer(reply.status, reply.url, reply.body)
}
