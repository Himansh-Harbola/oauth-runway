import { randomUUID } from 'node:crypto'
import type { CatalogApp, Situation } from '../catalog.ts'
import { compute, outcomeOf, type Hint } from '../compute.ts'
import type { RunNews } from '../events.ts'
import { consoleOf } from '../console.ts'
import { decides } from '../levels.ts'
import type { Llm } from '../llm.ts'
import { docsSite, siteOf } from '../official.ts'
import { Guide, type Claim, type DraftRoutes, type DraftSteps, type Observation } from '../schema.ts'
import type { SearchService } from '../search.ts'
import type { Removed } from '../guard.ts'
import { makerOf } from '../products.ts'
import { routesMissing } from '../prompts.ts'
import { canThink, emptyCoverage, noteSearches, restOver, stage, type ReadPage, type Run } from './context.ts'
import { discover } from './discover.ts'
import { byRules, findFacts, readAgain, type Facts, type Rejected } from './facts.ts'
import { planGap, verdictOpen, whatIsLeft, worthAsking } from './gap.ts'
import { identify, type Unsure } from './identify.ts'
import { authorizeUrlIn, read } from './read.ts'
import { select } from './select.ts'
import { writeRoutes, writeSteps } from './write.ts'

/** One app, from a name to a saved guide. Code runs the plan; the model only ever fills in one form at a time. */

export type Job = { id: string; name: string; site: string | null; app: CatalogApp | null; situation: Situation | null; twin: string | null; perCustomer: boolean; guideUrl: string | null }
export type Tools = { models: Llm[]; services: SearchService[]; hardStopSeconds: number; tell: (news: RunNews) => void; signal?: AbortSignal }
export type Result = { kind: 'guide'; guide: Guide } | { kind: 'needs_site'; reason: Exclude<Unsure['reason'], 'nothing_found'>; options: string[] }

/** Shares of the whole time. No further look starts after the first, and all reading ends at the second, so the writing always has almost half for itself. */
const LAST_START = 0.4, LAST_END = 0.52, MOST_LOOKS = 2
const BY_CATALOG: Partial<Record<Situation, Hint['outcome']>> = { oauth_managed: 'own_app', oauth_own: 'own_app', oauth1: 'own_app', self_registering: 'self_registering', key_only: 'api_key_only', open: 'api_key_only', server_to_server: 'server_to_server' }
export const slugOf = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'app'

export async function research(job: Job, tools: Tools): Promise<Result> {
  const { tell } = tools, coverage = emptyCoverage(), boundary = randomUUID().slice(0, 8), started = new Date()
  const found = await stage({ tell }, 'identify', async () => {
    const who = await identify(job, tools.services, { sessionId: boundary, signal: tools.signal }, () => restOver(tools))
    for (const s of who.searches) noteSearches({ coverage, tell }, s)
    return who
  })
  const hint: Hint | null = job.perCustomer ? { outcome: 'per_customer', basis: 'families' } : job.situation && BY_CATALOG[job.situation] ? { outcome: BY_CATALOG[job.situation]!, basis: 'catalog' } : null
  const composio = job.app && { page: job.app.page, auth: job.app.auth, managed: job.app.managed, guideUrl: job.guideUrl, mcpTwin: job.twin }
  const blank = { id: job.id, slug: slugOf(job.name), version: 1 as const, createdAt: started.toISOString(), quotesMatchedAt: null, challengedBy: null, personReadAt: null, notes: null }

  if ('reason' in found) {
    if (found.reason !== 'nothing_found' || job.app) return { kind: 'needs_site', reason: found.reason === 'nothing_found' ? 'one_hint' : found.reason, options: found.options }
    return { kind: 'guide', guide: { ...blank, status: 'live', producer: 'search', outcome: 'not_found', outcomeBasis: 'identity', outcomeClaimIds: [], claims: [], observations: [], draft: null, computed: null, coverage, openQuestions: [], rejected: [],
      app: { name: job.name, site: null, identity: 'unconfirmed', officialSites: [], composio: null, oauth: { authorizeUrl: null, tokenUrl: null, pkce: [], registers: false }, console: null } } }
  }

  tell({ type: 'identity', name: found.name, site: found.site, how: found.how })
  const begun = started.getTime(), limit = AbortSignal.timeout(Math.max(1, begun + tools.hardStopSeconds * 1000 - Date.now()))
  const run: Run = { subject: { name: found.name, site: found.site, sites: found.sites, docs: docsSite(found.searches.flatMap(s => s.hits.map(h => h.url)), found.sites, found.site) }, models: tools.models, services: tools.services, tell, boundary, coverage, opened: new Map(), usedModels: new Set(),
    signal: tools.signal ? AbortSignal.any([tools.signal, limit]) : limit, seconds: () => (Date.now() - begun) / 1000 }

  // Filled in as the run goes, so that stopping at any moment still leaves something true to show.
  const so_far = { oauth: { authorizeUrl: null, tokenUrl: null, pkce: [], registers: false } as Guide['app']['oauth'], observations: [] as Observation[], claims: [] as Claim[], rejected: [] as Rejected[], heard: false, pages: [] as ReadPage[], routes: null as DraftRoutes | null, steps: null as DraftSteps | null, removed: [] as Removed[] }

  const work = async () => {
    const places = await stage(run, 'discover', async () => { const d = await discover(run); return { ...d, chosen: await select(run, d.candidates) } })
    so_far.oauth = places.oauth; so_far.observations = places.observations
    so_far.pages = await stage(run, 'read', () => read(run, places.chosen))
    so_far.oauth.authorizeUrl ??= authorizeUrlIn(so_far.pages, run)
    const clock = AbortSignal.timeout(Math.max(1, Math.round((tools.hardStopSeconds * LAST_END - run.seconds()) * 1000))), reading: Run = { ...run, signal: AbortSignal.any([run.signal, clock]) }
    const facts = await stage(run, 'extract', () => findFacts(reading, so_far.pages))
    so_far.claims = facts.claims; so_far.rejected = facts.rejected; so_far.heard = !!facts.heard

    const open = worthAsking(so_far.claims), early = () => run.seconds() < tools.hardStopSeconds * LAST_START
    if (open.length) tell({ type: 'open', questions: open })
    if (canThink(run) && so_far.pages.length && early()) await stage(run, 'gap', async () => {
      let over = false
      // What arrives while the guide is being written would be in none of its sentences, so it is left out.
      const keep = (more: Facts, pages: ReadPage[] = []) => { if (over) return; so_far.heard ||= !!more.heard; so_far.pages.push(...pages); so_far.claims.push(...more.claims); so_far.rejected.push(...more.rejected) }
      const looks = async () => {
        let unreadTwice = [...so_far.pages]
        for (let look = 1; look <= MOST_LOOKS && early(); look++) {
          // New pages, and a second reading of the last ones, at the same time.
          const before = [...so_far.claims], had = [...so_far.pages]
          const [extra] = await Promise.all([
            planGap(reading, before, had, places.candidates).then(async plan => { const pages = await read(reading, plan, had); keep(await findFacts(reading, pages), pages); return pages }),
            readAgain(reading, unreadTwice, before).then(more => keep(more)),
          ])
          unreadTwice = extra
          if (!extra.length || !verdictOpen(so_far.claims)) break
        }
      }
      // When the time is up, calls under way get a moment to hand over what they have.
      await Promise.race([looks(), new Promise<void>(done => reading.signal.addEventListener('abort', () => setTimeout(done, tools.hardStopSeconds * 4), { once: true }))])
      over = true
    }); else if (open.length) { tell({ type: 'stage', stage: 'gap', state: 'skipped' }); coverage.skipped.push('second look') }

    if (!canThink(run) || !so_far.claims.length) return
    await stage(run, 'write', async () => {
      const input = { catalog: job.app ? `${job.app.name}: ${job.app.auth.join(', ')}${job.app.managed ? '; Composio offers a managed app' : ''}` : 'not in the catalog', observations: so_far.observations, claims: so_far.claims }
      so_far.routes = await writeRoutes(run, input)
      if (!so_far.routes) return
      const settled = outcomeOf(so_far.routes, so_far.claims, hint)
      if (settled.outcome === 'own_app' && !so_far.routes.routes.length) so_far.routes = await writeRoutes(run, input, routesMissing(so_far.routes.outcome, settled.outcomeClaimIds)) ?? so_far.routes
      const written = await writeSteps(run, input, so_far.routes, outcomeOf(so_far.routes, so_far.claims, hint).outcome)
      Object.assign(so_far, written)
    })
  }
  const stopped = new Promise<void>(resolve => run.signal.addEventListener('abort', () => setTimeout(resolve, 1500), { once: true }))
  await Promise.race([work().catch(error => { if (!run.signal.aborted) coverage.skipped.push(`stopped early: ${error instanceof Error ? error.message.slice(0, 120) : 'error'}`) }), stopped])

  // A free key can be over its limit for the day. When no model answered about a single page, the sentences that rules find are better than an empty guide.
  const mute = canThink(run) && !so_far.heard && so_far.pages.length > 0, raw = mute || !canThink(run)
  if (mute) so_far.claims = byRules(run, so_far.pages).claims

  coverage.createAppSourced = so_far.claims.some(c => c.question === 'create_app' && decides(c)); coverage.seconds = Math.round(run.seconds())
  const officialSites = found.sites.list().filter(s => s.standing !== 'reported').map(({ site, signals }) => ({ site, signals }))
  const outcome = outcomeOf(so_far.routes, so_far.claims, hint), complete = so_far.routes && (outcome.outcome !== 'own_app' || so_far.steps)
  const guide: Guide = { ...blank, ...outcome,
    status: raw ? 'rules_only' : !complete ? 'partial' : tools.models.every(m => m.live) ? 'live' : 'recorded',
    producer: raw ? 'word rules' : [...run.usedModels].sort().join(' + ') || 'word rules', quotesMatchedAt: so_far.claims.length ? started.toISOString() : null,
    app: { name: found.name, site: found.site, identity: found.how, officialSites, composio, oauth: so_far.oauth, console: consoleOf(so_far.pages, url => { const site = siteOf(url); return !!site && found.sites.standing(site) !== 'reported' }) },
    claims: so_far.claims, observations: so_far.observations, draft: so_far.routes ? { routes: so_far.routes, steps: so_far.steps } : null,
    computed: so_far.routes ? compute({ routes: so_far.routes, steps: so_far.steps }, so_far.claims, so_far.observations, coverage, so_far.removed, undefined, makerOf({ name: found.name, officialSites })) : null,
    coverage, openQuestions: whatIsLeft(so_far.claims, so_far.pages), rejected: [...new Map(so_far.rejected.map(r => [`${r.reason}|${r.statement}`, r])).values()] }
  tell({ type: 'stage', stage: 'compute', state: 'done' })
  // The format is checked to tell us about a slip of our own. It must never cost a visitor a finished guide.
  const fits = Guide.safeParse(guide)
  if (!fits.success) console.error(`The guide for ${job.id} does not fit its format: ${fits.error.issues.slice(0, 3).map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}`)
  return { kind: 'guide', guide: fits.data ?? guide }
}
