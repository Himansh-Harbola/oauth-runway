// Writes guides/<slug>.json from the researched facts in library/<slug>.json, with the same prompts, guard and rules as a live run.
// node scripts/library.ts [slug ...]   Uses the saved model answers in recordings/library. Set LLM_PROVIDER=auto to ask the model in .env instead, GUIDES_DIR to write somewhere else.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { guideFor, inCatalog, lookup } from '../lib/catalog.ts'
import { compute, outcomeOf } from '../lib/compute.ts'
import { guard } from '../lib/guard.ts'
import { LEVEL_WORDS, Guide, type Audience, type Claim, type DraftRoutes, type DraftSteps, type Observation, type WorkItem } from '../lib/schema.ts'
import { decides, type Timed } from '../lib/levels.ts'
import { modelsFrom } from '../lib/llm.ts'
import { OfficialSites } from '../lib/official.ts'
import { emptyCoverage, type Run } from '../lib/pipeline/context.ts'
import { writeRoutes, writeSteps } from '../lib/pipeline/write.ts'
import { makerOf } from '../lib/products.ts'

/** What a review found missing after the guide was written: new facts, sentences for a step that exists, new steps, and conditions for the top of a route. The writer never saw them, so its saved answers still fit. */
type Added = { claims: Claim[]; edits: { step: string; add: string; claimIds: string[]; doneWhen?: string; title?: string; /** The step moves to the place in front of this one. */ before?: string }[]; /** More words for the way out of a known problem. */ fixes?: { symptom: string; add: string; claimIds: string[] }[]; steps: { before: string; step: DraftSteps['steps'][number] }[]; /** The provider's own words in place of a sentence that said less than they do. */ aiRules?: DraftSteps['aiRules']; conditions: { audience: Audience; claimIds: string[] }[]; /** Kinds of work the new steps ask for, so the estimate counts them. */ work?: { audience: Audience; items: WorkItem[] }[]; /** Problems the writer did not know. */ blockers?: DraftSteps['blockers']; /** Rules for AI products that came later. */ rules?: DraftSteps['aiRules']; /** Other ways in, told first. */ otherRoutes?: DraftRoutes['otherRoutes']; conflicts?: DraftRoutes['conflicts']; /** A summary or an early hint that said too much or too little, in better words. */ reworded?: { was: string; now: string; claimIds: string[] }[] }
type Source = { added?: Added; console?: Guide['app']['console']; slug: string; name: string; site: string; toolkit?: string; timed?: Timed; authorizeUrl: string; tokenUrl: string; quotesMatchedAt: string; challengedBy: string; personReadAt: string | null; notes: Guide['notes']; observations: Observation[]; claims: Claim[] }
function withAdded(slug: string, routes: DraftRoutes, steps: DraftSteps, added: Added, claims: Claim[], observations: Observation[]): { routes: DraftRoutes; steps: DraftSteps } {
  const list = steps.steps.map(s => ({ ...s })), at = (title: string) => { const i = list.findIndex(s => s.title === title); if (i < 0) throw new Error(`${slug}: no step is called "${title}"`); return i }
  for (const e of added.edits) { const i = at(e.step); list[i] = { ...list[i], detail: `${list[i].detail} ${e.add}`, claimIds: [...new Set([...list[i].claimIds, ...e.claimIds])], ...(e.doneWhen && { doneWhen: e.doneWhen }), ...(e.title && { title: e.title }) }; if (e.before) { const [moved] = list.splice(i, 1); list.splice(at(e.before), 0, moved) } }
  const blockers = steps.blockers.map(b => { const f = added.fixes?.find(f => f.symptom === b.symptom); return f ? { ...b, fix: `${b.fix} ${f.add}`, claimIds: [...new Set([...b.claimIds, ...f.claimIds])] } : b })
  for (const f of added.fixes ?? []) if (!steps.blockers.some(b => b.symptom === f.symptom)) throw new Error(`${slug}: no problem is called "${f.symptom}"`)
  for (const s of added.steps) list.splice(at(s.before), 0, s.step)
  // The costliest problem stands first.
  const COST = ['dead_end', 'weeks', 'hours', 'minutes'], problems = added.blockers ? [...blockers, ...added.blockers].sort((a, b) => COST.indexOf(a.cost) - COST.indexOf(b.cost)) : blockers
  const better = (text: string) => added.reworded?.find(r => r.was === text), startEarly = routes.startEarly.map(l => { const r = better(l.text); return r ? { ...l, text: r.now, claimIds: r.claimIds } : l })
  for (const r of added.reworded ?? []) if (![...routes.startEarly.map(l => l.text), ...routes.routes.map(x => x.summary)].includes(r.was)) throw new Error(`${slug}: no sentence says "${r.was}"`)
  const opened = routes.routes.map(r => {
    const ids = added.conditions.filter(c => c.audience === r.audience).flatMap(c => c.claimIds), had = r.gates.find(g => g.kind === 'eligibility')
    const workItems = [...new Set([...r.workItems, ...(added.work ?? []).filter(w => w.audience === r.audience).flatMap(w => w.items)])]
    const said = better(r.summary)
    return { ...r, ...(said && { summary: said.now, summaryClaimIds: said.claimIds }), workItems, gates: ids.length ? [...r.gates.filter(g => g !== had), { kind: 'eligibility' as const, claimIds: [...ids, ...had?.claimIds ?? []] }] : r.gates }
  })
  // The same guard as for a model: a sentence with a number that none of its sources contain does not get in.
  const checked = guard({ ...routes, routes: opened, startEarly, otherRoutes: [...added.otherRoutes ?? [], ...routes.otherRoutes], conflicts: [...routes.conflicts, ...added.conflicts ?? []] }, { ...steps, steps: list, blockers: problems, aiRules: [...steps.aiRules.map(r => added.aiRules?.find(a => a.claimIds.join() === r.claimIds.join()) ?? r), ...added.rules ?? []] }, new Map(claims.map(c => [c.id, c])), observations)
  if (checked.removed.length) throw new Error(`${slug}: ${JSON.stringify(checked.removed[0])}`)
  return checked
}
const wanted = process.argv.slice(2), slugs = readdirSync('library').map(f => f.replace('.json', '')).filter(s => !wanted.length || wanted.includes(s))
const out = process.env.GUIDES_DIR || 'guides'
mkdirSync(out, { recursive: true })

await Promise.all(slugs.map(async slug => {
  const source = JSON.parse(readFileSync(`library/${slug}.json`, 'utf8')) as Source, { claims, observations } = source, app = inCatalog(source.toolkit ?? source.name), found = app && lookup(app.name), sites = new OfficialSites(source.site)
  const coverage = { ...emptyCoverage(), createAppSourced: claims.some(c => c.question === 'create_app' && decides(c)), reviewSearchSucceeded: true, judged: true,
    pages: [...new Map(claims.map(c => [c.finalUrl, { url: c.finalUrl, title: c.pageTitle, status: 200, via: c.via, sourceKind: c.sourceKind, words: 0, reason: null }])).values()] }
  const run: Run = { subject: { name: source.name, site: source.site, sites, docs: source.site }, models: modelsFrom({ LLM_PROVIDER: 'replay', REPLAY_DIR: 'recordings/library', ...process.env }), services: [], signal: AbortSignal.timeout(3_600_000), seconds: () => 0, tell: () => {}, boundary: slug, coverage, opened: new Map(), usedModels: new Set() }
  const input = { catalog: app ? `${app.name}: ${app.auth.join(', ')}${app.managed ? '; Composio offers a managed app' : ''}` : 'not in the catalog', observations, claims }
  const hint = found?.kind === 'app' && found.situation.startsWith('oauth') ? { outcome: 'own_app' as const, basis: 'catalog' as const } : null
  const drafted = await writeRoutes(run, input)
  if (!drafted) return console.log(slug, 'no routes:', coverage.skipped.join('; ') || 'no answer')
  const written = await writeSteps(run, input, drafted, outcomeOf(drafted, claims, hint).outcome), { removed } = written
  if (!written.steps) return console.log(slug, 'no steps:', coverage.skipped.join('; ') || 'no answer')
  const all = [...claims, ...source.added?.claims ?? []], { routes, steps } = source.added ? withAdded(slug, written.routes, written.steps, source.added, all, observations) : { routes: written.routes, steps: written.steps }
  const guide = Guide.parse({ id: slug, slug, version: 1, status: 'library', producer: [...run.usedModels].join(' + '), createdAt: `${source.quotesMatchedAt}T00:00:00.000Z`, quotesMatchedAt: source.quotesMatchedAt, challengedBy: source.challengedBy, personReadAt: source.personReadAt,
    ...outcomeOf(routes, claims, hint), claims: all, observations, draft: { routes, steps }, computed: compute({ routes, steps }, all, observations, coverage, removed, source.timed, makerOf({ name: source.name, officialSites: [{ site: source.site, signals: [] }] })), coverage, openQuestions: [], rejected: [], notes: source.notes,
    app: { name: source.name, site: source.site, identity: 'library', officialSites: [{ site: source.site, signals: ['library'] }], oauth: { authorizeUrl: source.authorizeUrl, tokenUrl: source.tokenUrl, pkce: [], registers: false }, console: source.console ?? null,
      composio: app && { page: app.page, auth: app.auth, managed: app.managed, guideUrl: guideFor(app), mcpTwin: found?.kind === 'app' ? found.twin?.name ?? null : null } } })
  writeFileSync(`${out}/${slug}.json`, JSON.stringify(guide, null, 1))
  console.log(`${slug}: ${all.length} facts, ${removed.length} sentences removed, by ${guide.producer}\n${guide.computed!.routes.map(r => `   ${r.audience}${r.variant ? '/' + r.variant : ''}: ${LEVEL_WORDS[r.level]} | ${r.signLine}`).join('\n')}`)
}))
