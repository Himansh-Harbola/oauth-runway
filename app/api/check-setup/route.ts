import { createHash } from 'node:crypto'
import { library } from '../../../lib/library.ts'
import type { Guide } from '../../../lib/schema.ts'
import { checkSetup, problemWith, signInLink } from '../../../lib/setup-check.ts'
import { store } from '../../../lib/store.ts'
import { bodyOf, fromAnotherSite, isId, reply, visitorOf } from '../request.ts'

const CHECKS_PER_HOUR = 10

/** Builds the sign-in link for the visitor's own app and asks the provider about it once. Nothing they typed is kept. */
export async function POST(request: Request) {
  if (fromAnotherSite(request)) return reply({ note: 'This check only works from our own pages.' }, 403)
  const body = await bodyOf(request)
  if (!body) return reply({ note: 'That did not arrive in one piece. Reload the page and try again.' }, 400)
  if (Object.keys(body).some(name => /secret/i.test(name))) return reply({ note: 'Never send a client secret here. This check does not need one.' }, 400)
  const text = (name: string) => typeof body[name] === 'string' ? body[name] : ''
  const input = { clientId: text('clientId'), redirectUri: text('redirectUri'), scopes: text('scopes') }, wrong = problemWith(input)
  if (wrong) return reply({ note: wrong }, 400)

  const id = text('guideId'), guide = library().get(id) ?? (isId(id) ? await store().get<Guide>(`guide:${id}`) : null)
  if (!guide) return reply({ note: 'We have no guide at this address.' }, 404)
  // The address always comes from the guide, so nobody can use this to reach a page of their choice.
  const { name, oauth: { authorizeUrl } } = guide.app
  if (!authorizeUrl) return reply({ state: 'after_sign_in', note: `We did not find ${name}'s sign-in address, so we cannot build the link. Start a connection from your own app instead.`, link: null })

  const visitor = createHash('sha256').update(visitorOf(request)).digest('hex').slice(0, 16), hour = new Date().toISOString().slice(0, 13)
  if (await store().count(`limit:check:${visitor}:${hour}`, 3600) > CHECKS_PER_HOUR) return reply({ note: `That is ${CHECKS_PER_HOUR} checks this hour, which is the limit here. Try again later.` }, 429)
  const link = /^https:\/\/[^{]+$/.test(authorizeUrl) ? signInLink(authorizeUrl, input) : null
  try { return reply({ ...await checkSetup(authorizeUrl, input), link }) }
  catch { return reply({ state: 'after_sign_in', note: `${name} did not answer our check. That says nothing about your app.${link ? ' Open the link yourself to see.' : ''}`, link }) }
}
