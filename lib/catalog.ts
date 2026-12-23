import { getDomain, getDomainWithoutSuffix, parse } from 'tldts'
import rows from '../data/catalog.json' with { type: 'json' }
import guides from '../data/composio-guides.json' with { type: 'json' }
import known from '../data/families.json' with { type: 'json' }
import { checkUrl } from './safe-fetch.ts'

/** The first answer to anything a person types: from Composio's public catalog, with no network and no model. */

export type CatalogApp = { name: string; page: string; auth: string[]; managed: boolean }
export const CATALOG: CatalogApp[] = (rows as [string, string, string[], number][]).map(([name, page, auth, managed]) => ({ name, page, auth, managed: managed === 1 }))

export type Situation = 'oauth_managed' | 'oauth_own' | 'oauth1' | 'self_registering' | 'server_to_server' | 'key_only' | 'open'
export type Lookup =
  | { kind: 'message'; reason: 'empty' | 'too_long' | 'not_a_name' }
  | { kind: 'refused' }
  | { kind: 'app'; app: CatalogApp; situation: Situation; /** `label`: only the first word of the address fits the name of the app. */ how: 'name' | 'alias' | 'address' | 'label'; site: string | null; twin: CatalogApp | null; perCustomer: boolean }
  | { kind: 'choose'; family: string; options: string[]; total: number }
  | { kind: 'suggest'; typed: string; options: string[] }
  | { kind: 'unknown'; name: string; site: string | null }

const key = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')
const byKey = new Map<string, CatalogApp>()
for (const app of CATALOG) for (const k of [key(app.name), key(app.page)]) if (k && !byKey.has(k)) byKey.set(k, app)
export const inCatalog = (name: string) => byKey.get(key(name)) ?? null

/** Names that begin with what was typed, then names in which a later word does. Shorter names first: they are what people mean. */
export function matching(typed: string): CatalogApp[] {
  const q = typed.trim().toLowerCase(), first: CatalogApp[] = [], later: CatalogApp[] = []
  if (!q || q.length > 40 || /[/:]/.test(q)) return []
  for (const app of CATALOG) { const name = app.name.toLowerCase(); if (name.startsWith(q)) first.push(app); else if (name.includes(` ${q}`)) later.push(app) }
  return [first, later].flatMap(list => list.sort((a, b) => a.name.length - b.name.length))
}

/** Composio's own click-by-click guide to creating this app, where there is one. */
export const guideFor = (app: CatalogApp) => { const slug = (guides as Record<string, string>)[app.page]; return slug ? `https://composio.dev/auth/${slug}` : null }

export function situationOf(app: CatalogApp): Situation {
  const has = (type: string) => app.auth.includes(type)
  return has('OAUTH2') ? (app.managed ? 'oauth_managed' : 'oauth_own') : has('OAUTH1') ? 'oauth1' : has('DCR_OAUTH') ? 'self_registering' : has('S2S_OAUTH2') ? 'server_to_server' : has('NO_AUTH') ? 'open' : 'key_only'
}

/** Notion's MCP server registers each client when it connects. GitHub's asks for an OAuth app like any other API. */
export const registersItself = (name: string) => !!inCatalog(name)?.auth.includes('DCR_OAUTH')
/** "Notion" and "Notion MCP" are two ways into one product. The second is a way out of an approval only if it registers clients by itself. */
function twinOf(app: CatalogApp): CatalogApp | null {
  const twin = inCatalog(/ mcp$/i.test(app.name) ? app.name.replace(/ mcp$/i, '') : `${app.name} MCP`)
  return twin && (/ mcp$/i.test(app.name) || registersItself(twin.name)) ? twin : null
}
const found = (app: CatalogApp, how: 'name' | 'alias' | 'address' | 'label', site: string | null): Lookup =>
  ({ kind: 'app', app, situation: situationOf(app), how, site, twin: twinOf(app), perCustomer: known.perCustomer.some(n => key(n) === key(app.name)) })

function familyOf(name: string): Lookup | null {
  const family = known.families.find(f => key(f.name) === key(name) || f.aliases.includes(key(name)))
  if (!family) return null
  const others = CATALOG.filter(a => a.name.startsWith(family.prefix) && a.auth.includes('OAUTH2')).map(a => a.name)
  const options = [...new Set([...family.first.filter(n => byKey.has(key(n))), ...others])]
  return options.length > 1 ? { kind: 'choose', family: family.name, options, total: options.length } : null
}

/** Edits needed to turn one word into the other; swapping two neighbours counts as one. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}

/** "docs" for Google Docs, "hubspot crm" for HubSpot: half a name, or a name with a word too many. Asked, never assumed. */
function partly(text: string): string[] {
  const words = text.split(' '), k = key(text)
  for (let n = words.length - 1; n > 0; n--) { const start = key(words.slice(0, n).join(' ')), app = start.length >= 4 ? byKey.get(start) : undefined; if (app) return [app.name] }
  if (words.length > 1 || k.length < 4) return []
  const ends = CATALOG.filter(a => / /.test(a.name) && key(a.name.split(' ').at(-1)!) === k).map(a => a.name), first = known.families.flatMap(f => f.first)
  return [...new Set([...ends.filter(n => first.includes(n)), ...ends.filter(n => known.families.some(f => n.startsWith(f.prefix))), ...ends])].slice(0, 3)
}

export function lookup(input: string, { asTyped = false } = {}): Lookup {
  const text = input.trim().replace(/\s+/g, ' ')
  if (!text) return { kind: 'message', reason: 'empty' }
  // A name is short. An address with campaign parameters is not.
  if (text.length > (/^\S+\.\S+$/.test(text) ? 2000 : 120)) return { kind: 'message', reason: 'too_long' }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text)
  if (hasScheme || /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(text) || /^localhost\b|^\d+(\.\d+){3}/i.test(text)) {
    let host: string
    try { host = checkUrl(hasScheme ? text : 'https://' + text).hostname } catch { return { kind: 'refused' } }
    const site = getDomain(host), label = getDomainWithoutSuffix(host)
    if (!site || !label || !parse(host).isIcann) return { kind: 'refused' }
    const named = (known.addresses as Record<string, string>)[site]
    const app = byKey.get(key(named ?? '')) ?? (named ? null : byKey.get(key(site)) ?? byKey.get(key(label)))
    if (app) return found(app, named || byKey.has(key(site)) ? 'address' : 'label', site)
    return (named && familyOf(named)) || { kind: 'unknown', name: label[0].toUpperCase() + label.slice(1), site }
  }

  const k = key(text)
  if (!k) return { kind: 'message', reason: 'not_a_name' }
  const alias = (known.aliases as Record<string, string>)[k]
  const exact = byKey.get(k) ?? (alias ? byKey.get(key(alias)) : undefined)
  const family = familyOf(text)
  if (family && !exact) return family
  if (exact) return found(exact, byKey.has(k) ? 'name' : 'alias', null)

  // Short names are too close to each other to correct: "Wave" is not a typo for "Tave". Only the few apps that have a guide here are worth the question: "slak", "zom".
  if (!asTyped && k.length >= 3) {
    const most = k.length >= 8 ? 2 : 1
    const names: [string, string][] = k.length < 5 ? known.prepared.map(n => [key(n), n]) : [...known.families.filter(f => familyOf(f.name)).map(f => [key(f.name), f.name] as [string, string]), ...[...byKey].map(([name, app]) => [name, app.name] as [string, string])]
    const near = names.filter(([name]) => Math.abs(name.length - k.length) <= most).map(([name, shown]) => ({ shown, d: distance(k, name) })).filter(x => x.d <= most).sort((a, b) => a.d - b.d)
    const options = [...new Set(near.map(x => x.shown))].slice(0, 3)
    if (options.length) return { kind: 'suggest', typed: text, options }
  }
  if (!asTyped) { const options = partly(text); if (options.length) return { kind: 'suggest', typed: text, options } }
  return { kind: 'unknown', name: text, site: null }
}
