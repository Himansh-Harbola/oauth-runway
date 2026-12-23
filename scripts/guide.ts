// One guide from the command line: node scripts/guide.ts <name or address>. Uses whatever keys are set, or none.
import { mkdirSync, writeFileSync } from 'node:fs'
import { guideFor, lookup } from '../lib/catalog.ts'
import { modelsFrom } from '../lib/llm.ts'
import { research, type Job } from '../lib/pipeline/research.ts'
import { LEVEL_WORDS } from '../lib/schema.ts'
import { servicesFrom } from '../lib/search.ts'

const typed = process.argv.slice(2).join(' '), env = process.env, first = lookup(typed, { asTyped: true })
if (first.kind !== 'app' && first.kind !== 'unknown') { console.log(first); process.exit(1) }
const job: Job = first.kind === 'app' ? { id: 'try', name: first.app.name, site: first.site, app: first.app, situation: first.situation, twin: first.twin?.name ?? null, perCustomer: first.perCustomer, guideUrl: guideFor(first.app) }
  : { id: 'try', name: first.name, site: first.site, app: null, situation: null, twin: null, perCustomer: false, guideUrl: null }
const t0 = Date.now(), quiet = env.QUIET === '1'
const result = await research(job, { models: modelsFrom(env), services: servicesFrom(env), hardStopSeconds: Number(env.RUN_HARD_STOP_SECONDS) || 270,
  tell: n => { if (!quiet || n.type === 'stage') console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), n.type === 'claim' ? `claim ${n.claim.id} ${n.claim.question}: ${n.claim.statement.slice(0, 110)}` : JSON.stringify(n).slice(0, 210)) } })
if (result.kind === 'needs_site') console.log('NEEDS SITE', result)
else {
  const g = result.guide; mkdirSync('out', { recursive: true }); writeFileSync(`out/${g.slug}.json`, JSON.stringify(g, null, 1))
  console.log(`\n${g.app.name} (${g.app.site}) ${g.status}, outcome ${g.outcome} from ${g.outcomeBasis}, ${g.claims.length} facts, ${g.rejected.length} thrown out, ${g.coverage.pages.filter(p => p.via !== 'unreadable').length}/${g.coverage.pages.length} pages, ${g.coverage.seconds} s`)
  for (const r of g.computed?.routes ?? []) console.log(`  ${r.audience}${r.variant ? '/' + r.variant : ''}: ${LEVEL_WORDS[r.level]} | ${r.signLine}`)
  console.log('  open:', g.openQuestions.map(o => `${o.question}${o.seenOn.length ? ' (words seen)' : ''}`).join(', ') || 'none', '| skipped:', g.coverage.skipped.join('; ') || 'none')
}
// A connection to an overloaded model can stay open for minutes after the guide is done.
process.stdout.write('', () => process.exit(0))
