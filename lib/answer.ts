import { CATALOG, inCatalog, lookup, type CatalogApp, type Lookup, type Situation } from './catalog.ts'
import { entryOf, libraryGuideFor, logoOf, titleOf } from './library.ts'
import type { Guide } from './schema.ts'
import { AUDIENCE_WORDS, AUDIENCES, boardRows, day, routeFor, splits, viewOf, type BoardCell } from './view.ts'

/** The first answer to what a person typed, in the words they read. Every sentence on this subject is written here and nowhere else. */

/** One way in and how long it takes. `cell` is what the picture of it needs; null means that nobody has looked yet. */
export type AnswerLine = { who: string; big: string; small: string; cell: BoardCell | null }
export type Answer = {
  kind: 'message' | 'guide' | 'choose' | 'suggest' | 'app' | 'unknown'
  title: string; text: string; app: string | null; site: string | null; /** The app's picture in Composio's collection. */ logo: string | null
  /** `markdown`: the same guide for an agent. */
  guide: { href: string; markdown: string; lines: AnswerLine[] } | null
  /** Without a guide: the ways in that Composio's catalog tells us about, and what is still open. */
  known: AnswerLine[]
  /** Names to pick from. Each one is looked up again when chosen. */
  options: string[]; optionLogos: (string | null)[]; more: number
  /** The live investigation this answer offers, or null when there is nothing to investigate. */
  run: { label: string; query: string } | null
  link: { label: string; href: string } | null
}

const TIME = '(up to 5 minutes)'
const say = (answer: Partial<Answer> & Pick<Answer, 'kind' | 'title'>): Answer => ({ text: '', app: null, site: null, logo: null, guide: null, known: [], options: [], optionLogos: (answer.options ?? []).map(n => inCatalog(n)?.page ?? null), more: 0, run: null, link: null, ...answer })

const MESSAGES = { empty: 'Type an app name or website.', too_long: 'That is too long for an app name. Paste its website instead.', not_a_name: 'Type an app name or website.' }
const SITUATIONS: Record<Situation, (app: string) => { title: string; text: string; run: string }> = {
  oauth_managed: a => ({ title: 'Your users can usually connect today', text: `Composio already runs a shared ${a} app. You need your own for your name on the consent screen, your own scopes or your own limits.`, run: `See what your own ${a} app takes ${TIME}` }),
  oauth_own: a => ({ title: 'You need your own app', text: `Composio lists ${a} as OAuth with no shared app. You register your own app with ${a} before any user can connect.`, run: `Investigate ${a} ${TIME}` }),
  oauth1: a => ({ title: 'You need your own app', text: `Composio lists ${a} with OAuth 1, an older scheme. You still register an app with ${a}.`, run: `Investigate ${a} ${TIME}` }),
  self_registering: a => ({ title: 'No app to register', text: `${a.replace(/ mcp$/i, '')}'s MCP server registers its client automatically. That says nothing about ${a.replace(/ mcp$/i, '')}'s own API.`, run: `Investigate the API ${TIME}` }),
  server_to_server: a => ({ title: 'Your server connects, not your users', text: `Composio connects ${a} with server-to-server OAuth: your server holds the credentials and no user sees a consent screen. We have not checked for a user sign-in option.`, run: `Check for a user sign-in option ${TIME}` }),
  key_only: a => ({ title: 'An API key is enough on Composio', text: `Composio connects ${a} with an API key, so you need no OAuth app to use it there. We have not checked whether ${a} also offers OAuth.`, run: `Check for OAuth ${TIME}` }),
  open: a => ({ title: 'No sign-in needed', text: `Composio lists ${a} as needing no authentication. We have not checked whether ${a} also offers OAuth.`, run: `Check for OAuth ${TIME}` }),
}
/** No app of your own to make, so there is no stretch to roll. */
const ready = (who: string, big: string, small: string): AnswerLine => ({ who, big, small, cell: { big, small, hands: '', waits: '', work: 0, wait: null, state: 'bar', proof: null } })
const open = (who: string, small = 'an agent can find out now'): AnswerLine => ({ who, big: 'Not looked at yet', small, cell: null })
const KNOWN: Record<Situation, (app: string) => AnswerLine[]> = {
  oauth_managed: () => [ready('Composio\'s shared app', 'Usually today', 'your users see Composio\'s name'), open('Your own app')],
  oauth_own: () => [open('Your own app')], oauth1: () => [open('Your own app')],
  self_registering: a => [ready('Its MCP server', 'No app to register', 'clients register themselves'), open(`${a.replace(/ mcp$/i, '')}'s own API`)],
  server_to_server: () => [ready('Your server', 'No user signs in', 'it holds its own credentials'), open('Sign-in by your users')],
  key_only: () => [ready('With an API key', 'No app needed', 'on Composio, each user pastes a key'), open('With OAuth')],
  open: () => [ready('On Composio', 'No sign-in needed', 'nothing to set up'), open('With OAuth')],
}
/** "strava" was typed in a hurry; "openAI" was not. */
export const properName = (typed: string) => typed === typed.toLowerCase() ? typed.replace(/(^|\s)\p{L}/gu, c => c.toUpperCase()) : typed
const onComposio = (app: CatalogApp) => ({ label: `${app.name} on Composio`, href: `https://docs.composio.dev/toolkits/${app.page}` })

/** One line for each audience, and one for each option where the choice changes the answer: reading mail takes longer than sending it. */
export const linesOf = (guide: Guide, view = viewOf(guide), sibling: string | null = null): AnswerLine[] => {
  const narrow = sibling ? entryOf(guide.id)?.narrow : undefined, rows = boardRows(view)
  return AUDIENCES.flatMap(who => [...(who === 'everyone' && narrow?.apps.includes(sibling!) ? [{ who: narrow.who, big: narrow.big, small: narrow.small, cell: null }] : []), ...(splits(view, who) ? view.fork!.options : [null]).map(o => {
    // "Only send email" says nothing to somebody who asked for Google Drive. The kind of permission behind it does.
    const kind = sibling ? o?.label.match(/\(([^)]*)\)$/)?.[1] : undefined
    const r = routeFor(view, who, o?.key ?? null), option = kind ? `with a ${kind}` : o?.label.replace(/\s*\([^)]*\)$|:.*$/g, '')
    return { who: AUDIENCE_WORDS[who] + (option ? `, ${option.charAt(0).toLowerCase()}${option.slice(1)}` : ''), big: r?.big ?? 'Not known', small: r?.small ?? '', cell: (rows.find(row => row.path === o?.key) ?? rows[0]).cells[who] }
  })])
}

/** Why a guide about Gmail answers a question about Google Drive. */
const links = (id: string, query = '') => ({ href: `/g/${id}${query}`, markdown: `/g/${id}.md${query}` })
const aboutSibling = (name: string, about: string, provider: string, choice: boolean) => `Written for ${about}. ${name === provider ? `Other ${name} products use` : `${name} uses`} the same console and the same review. What differs is the permissions you ask for${choice && name !== provider ? `, so look up in which group ${provider} lists yours` : ''}.`
/** The same sentence for the guide's own page. Only a name from the catalog can get there, never what somebody put into the address. */
export function siblingNote(guide: Guide, typed: string | undefined): string | null {
  const found = typed ? lookup(typed, { asTyped: true }) : null, ours = found && libraryGuideFor(found)
  if (found?.kind !== 'app' || !ours?.about || ours.guide.id !== guide.id) return null
  const narrow = entryOf(guide.id)?.narrow
  return aboutSibling(found.app.name, ours.about, guide.app.name, splits(viewOf(guide), 'everyone')) + (narrow?.apps.includes(found.app.name) ? ` ${narrow.note}` : '')
}

/** `earlier` is a guide that somebody's live run left behind for the same app. */
export function answer(found: Lookup, typed: string, earlier: Guide | null = null): Answer {
  // Composio lists some apps only by their MCP server: "Exa MCP", not "Exa".
  const mcp = found.kind === 'unknown' && !libraryGuideFor(found) && !earlier ? inCatalog(`${found.name} MCP`) : null
  if (mcp && found.kind === 'unknown') { const a = answer(lookup(mcp.name), mcp.name); return { ...a, app: properName(found.name), site: found.site, run: a.run && { ...a.run, query: typed.trim() } } }
  if (found.kind === 'message') return say({ kind: 'message', title: MESSAGES[found.reason] })
  if (found.kind === 'refused') return say({ kind: 'message', title: 'That is not a public web address.' })
  const ours = libraryGuideFor(found)
  if (ours) {
    const view = viewOf(ours.guide), typedApp = found.kind === 'app' ? found.app.name : ours.guide.app.name, name = ours.about ? typedApp : ours.guide.app.name
    return say({
      kind: 'guide', app: name, site: ours.guide.app.site, logo: (ours.about ? inCatalog(name)?.page : null) ?? logoOf(ours.guide), title: `${titleOf(ours.guide)}: guide ready`,
      text: ours.about ? aboutSibling(name, ours.about, ours.guide.app.name, splits(view, 'everyone')) : view.markDetail,
      guide: { ...links(ours.guide.id, ours.about && name !== ours.guide.app.name ? `?for=${encodeURIComponent(name)}` : ''), lines: linesOf(ours.guide, view, ours.about && name !== ours.guide.app.name ? name : null) },
      // Rules change, so every guide can be researched again. For a sibling product that is also the way to its own answer.
      run: found.kind === 'app' ? { label: `Investigate ${ours.about ? `${name} itself` : 'it again, live'} ${TIME}`, query: typedApp } : found.kind === 'unknown' || found.kind === 'suggest' ? { label: `Investigate it again, live ${TIME}`, query: ours.guide.app.site ?? ours.guide.app.name } : null,
      options: found.kind === 'choose' ? found.options.filter(o => o !== ours.about).slice(0, 5) : [],
    })
  }
  if (earlier && (found.kind === 'app' || found.kind === 'unknown')) return say({
    kind: 'guide', app: earlier.app.name, site: earlier.app.site, logo: logoOf(earlier), title: `${earlier.app.name}: investigated on ${day(earlier.createdAt)}`, text: 'Our agent made this guide for somebody who asked before you. Nobody has reviewed it.',
    guide: { ...links(earlier.id), lines: linesOf(earlier) }, run: { label: `Investigate it again, live ${TIME}`, query: found.kind === 'app' ? found.site ?? found.app.name : typed.trim() },
  })
  if (found.kind === 'choose') return say({ kind: 'choose', app: found.family, logo: inCatalog(found.family)?.page ?? null, title: `Which ${found.family} app?`, text: `Composio's catalog has ${found.total} separate ${found.family} apps, and the answer differs between them.`, options: found.options.slice(0, 5), more: Math.max(0, found.total - 5) })
  if (found.kind === 'suggest') return say({ kind: 'suggest', logo: inCatalog(found.options[0])?.page ?? null, title: `Did you mean ${found.options[0]}?`, options: found.options, run: { label: `No, investigate "${found.typed}"`, query: found.typed } })
  if (found.kind === 'unknown') {
    const name = properName(found.name)
    return say({ kind: 'unknown', app: name, site: found.site, title: `${name} is not in Composio's published list`, text: `We looked through all ${CATALOG.length.toLocaleString('en')} apps in it. An agent can investigate ${name} from its own pages.`, known: [open('Your own app')], run: { label: `Investigate ${name} ${TIME}`, query: typed.trim() } })
  }

  const { app, site, situation, twin, perCustomer } = found
  const query = site ?? app.name
  if (perCustomer) return say({ kind: 'app', app: app.name, site, logo: app.page, known: [open('Each customer\'s administrator')], title: 'Each customer creates their own', text: `With ${app.name}, each customer's administrator creates the OAuth client inside their own account. There is no single app for you to register and get approved.`, run: { label: `See what their administrator must do ${TIME}`, query }, link: onComposio(app) })
  const words = SITUATIONS[situation](app.name), sibling = twin && situation === 'self_registering' ? ` For the API, look up ${twin.name}.` : twin ? ` ${twin.name} is a separate way in that registers itself.` : ''
  return say({ kind: 'app', app: app.name, site, logo: app.page, known: KNOWN[situation](app.name), title: words.title, text: words.text + sibling + (found.how === 'label' ? ` We matched ${site} by its name only, so check that it is the same company.` : ''), run: { label: words.run, query: situation === 'self_registering' ? app.name.replace(/ mcp$/i, '') : query }, options: twin && situation === 'self_registering' ? [twin.name] : [], link: onComposio(app) })
}
