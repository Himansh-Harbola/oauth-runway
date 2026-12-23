import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CATALOG } from '../lib/catalog.ts'
import type { Guide } from '../lib/schema.ts'

/**
 * node scripts/counts.ts
 * Counts every number this project publishes about itself and writes data/counts.json. The numbers come from the files in this folder:
 * the guides, the catalog, and the tables in docs/. A typed number is wrong a day later; a test fails when this file is old.
 */

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const text = (path: string) => readFileSync(at(path), 'utf8')
const guides = () => readdirSync(at('guides')).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(text(`guides/${f}`)) as Guide)

/** The rows of a table in docs/, found by the heading it stands under. The first row names the columns and is left out. */
export function table(file: string, heading: string, nth = 0): string[][] {
  const lines = text(`docs/${file}`).split(/\r?\n/), start = lines.findIndex(l => l.replace(/^#+ /, '') === heading && l.startsWith('#'))
  if (start < 0) throw new Error(`docs/${file} has no heading "${heading}"`)
  const rest = lines.slice(start + 1), end = rest.findIndex(l => l.startsWith('#')), part = end < 0 ? rest : rest.slice(0, end), tables: string[][] = []
  part.forEach((l, i) => { if (l.startsWith('|')) { if (part[i - 1]?.startsWith('|')) tables.at(-1)!.push(l); else tables.push([l]) } })
  if (!tables[nth]) throw new Error(`docs/${file} has no table ${nth + 1} under "${heading}"`)
  return tables[nth].slice(2).map(l => l.split('|').slice(1, -1).map(c => c.trim().replace(/`/g, '')))
}
/** "slack-29 to slack-33, slack-p3" names six facts. */
const ids = (cell: string) => cell === 'none' ? [] : cell.split(', ').flatMap(part => { const [from, to = from] = part.split(' to '), stem = from.replace(/\d+$/, ''), n = (id: string) => Number(id.slice(stem.length)); return Array.from({ length: n(to) - n(from) + 1 }, (_, i) => stem + (n(from) + i)) })
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
const named = <K extends string>(rows: string[][], ...keys: K[]) => rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i]])) as Record<K, string>)

export function count() {
  // Recorded runs of the live agent stand in the same folder and are not counted.
  const all = guides().filter(g => g.status === 'library'), facts = all.flatMap(g => g.claims)

  const shown = facts.find(c => c.id === 'docusign-11')
  if (!shown) throw new Error('The example on /checked needs the fact docusign-11')
  const second = table('corrections.md', 'What the second model did').map(([provider, total, opened, changed, added, left]) => ({ provider, facts: Number(total), opened: Number(opened), changed: Number(changed), added: ids(added), left: ids(left) }))
  // Every fact stands in that table once: opened by the second model, added by it, or left.
  for (const g of all) {
    const r = second.find(r => r.provider === g.app.name), own = new Set(g.claims.map(c => c.id))
    if (r?.facts !== own.size || r.opened + r.added.length + r.left.length !== own.size || ![...r.added, ...r.left].every(id => own.has(id))) throw new Error(`docs/corrections.md: the first table needs a row for ${g.app.name} that fits its ${own.size} facts`)
  }
  const added = second.flatMap(r => r.added), left = second.flatMap(r => r.left), deciding = new Set(all.flatMap(g => g.computed?.routes.flatMap(r => r.because) ?? []))
  const trials = table('trials.md', 'Five apps nobody prepared').map(([app, read, found, kept, , , , grade, fault]) => ({ app, read: Number(read), found: Number(found), kept: Number(kept), grade: Number(grade), fault }))
  // "Not known, though the pages say it" is not a wrong answer, and it is counted. "None": the run ended without a guide.
  const real = table('trials.md', 'The first runs with a real model').map(([run, app, seconds, kept, answers, grade, fault]) => ({ app: app.split(', ')[0], at: app.split(', ')[1], file: /\((real-runs\/[^)]+)\)/.exec(run)?.[1] ?? '', seconds: Number(seconds), kept: Number(kept), wrong: /\bwrong\b/i.test(answers), open: !/\bwrong\b/i.test(answers) && /\bthough\b/i.test(answers), none: /^None\b/.test(answers), grade: Number(grade), fault }))
  if (real.some(r => !r.file || !existsSync(at(`docs/${r.file}`)) || !(r.grade > 0))) throw new Error('docs/trials.md: every real run needs a grade and a link to its file in docs/real-runs')
  const graded = table('trials.md', 'The guides on this site that the agent made').map(([app, kept, first, now, right, mostly, wrong, fault]) => ({ app, kept: Number(kept), first: first === 'new' ? null : Number(first), grade: Number(now), right: Number(right), mostly: Number(mostly), wrong: Number(wrong), fault }))
  const made = guides().filter(g => g.status !== 'library')
  // Every guide on the site that the agent made has its grade, for the facts it has now.
  if (made.length !== graded.length || made.some(g => graded.find(r => r.app === g.app.name)?.kept !== g.claims.length)) throw new Error('docs/trials.md: the table of graded guides does not fit the guides on the site')
  const timed = table('trials.md', 'Runs under the real time limit').map(([app, seconds, kept, before, now, right, mostly, wrong, fault]) => ({ app, seconds: Number(seconds), kept: Number(kept), before: before === 'none' ? null : Number(before), grade: Number(now), right: Number(right), mostly: Number(mostly), wrong: Number(wrong), fault }))
  const [known, typed] = table('trials.md', 'Smaller checks').map(([, tried, right]) => ({ tried: Number(tried), right: Number(right) }))
  const sample = table('corrections.md', 'A last sample of the guidance').map(r => r[2])
  const theirs = table('decisions.md', 'Why this question').map(r => Number(r[1]))

  return {
    library: {
      guides: all.length, facts: facts.length, pages: new Set(facts.map(c => c.finalUrl)).size, copies: facts.filter(c => c.via === 'search_copy').length, reported: facts.filter(c => c.sourceKind === 'official_forum' || c.sourceKind === 'reported').length,
      matchedOn: all.map(g => g.quotesMatchedAt ?? '').sort()[0], byPerson: all.filter(g => g.personReadAt).length, open: sum(all.map(g => g.notes?.unconfirmed.length ?? 0)), disagree: sum(all.map(g => g.computed?.conflicts.length ?? 0)),
      tried: all.filter(g => g.observations.some(o => o.kind === 'attempt')).map(g => g.app.name),
      questions: all.map(g => ({ id: g.id, name: g.app.name, open: g.notes?.unconfirmed.length ?? 0 })),
      noTime: all.filter(g => g.computed?.routes.some(r => r.wait.needed === 'yes' && (!r.wait.published || r.wait.unpublished > 0))).map(g => g.app.name),
    },
    /** One real sentence, followed from the page to the guide on /checked. */
    example: { sentence: shown.quote, now: shown.statement, url: shown.finalUrl },
    second: { opened: sum(second.map(r => r.opened)), changed: sum(second.map(r => r.changed)), added: added.length, addedDeciding: added.filter(id => deciding.has(id)), left: left.length, leftDeciding: left.filter(id => deciding.has(id)),
      rows: second.map(r => ({ ...r, added: r.added.length, left: r.left.length })) },
    setups: named(table('setup-attempts.md', 'Summary'), 'provider', 'made', 'time', 'happened', 'stopped'), learned: named(table('setup-attempts.md', 'What it changed in the guides'), 'saw', 'now'),
    consoles: table('setup-attempts.md', 'How far an agent gets at twelve consoles').length,
    outdated: named(table('corrections.md', 'Advice you may still find that is no longer true'), 'provider', 'old', 'now', 'where').map(({ where, ...r }) => ({ ...r, url: /\((https:[^)]+)\)/.exec(where)?.[1] ?? '' })),
    mistakes: named(table('corrections.md', 'Our own mistakes'), 'had', 'truth', 'how'),
    trials: { read: sum(trials.map(t => t.read)), found: sum(trials.map(t => t.found)), kept: sum(trials.map(t => t.kept)), rows: trials, ruleFaults: named(table('trials.md', 'The writing step alone', 1), 'fault', 'fix'),
      real: { rows: real, apps: new Set(real.map(r => r.app)).size, from: Math.min(...real.map(r => r.seconds)), to: Math.max(...real.map(r => r.seconds)), wrong: real.filter(r => r.wrong).length, open: real.filter(r => r.open).length, none: real.filter(r => r.none).length },
      graded: { rows: graded, answers: sum(graded.map(r => r.right + r.mostly + r.wrong)), right: sum(graded.map(r => r.right)), mostly: sum(graded.map(r => r.mostly)), wrong: sum(graded.map(r => r.wrong)) },
      timed: { rows: timed, from: Math.min(...timed.map(r => r.seconds)), to: Math.max(...timed.map(r => r.seconds)), answers: sum(timed.map(r => r.right + r.mostly + r.wrong)), right: sum(timed.map(r => r.right)), mostly: sum(timed.map(r => r.mostly)), wrong: sum(timed.map(r => r.wrong)) } },
    checks: { known, typed, sample: { statements: sample.length, right: sample.filter(r => r.startsWith('True')).length, incomplete: sample.filter(r => r.startsWith('Incomplete')).length, wrong: sample.filter(r => r.startsWith('Wrong')).length } },
    composio: { guides: theirs[0], redirect: theirs[1], review: theirs[2], caps: theirs[3], waits: theirs[5] },
    catalog: { apps: CATALOG.length },
  }
}
export type Counts = ReturnType<typeof count>

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(at('data/counts.json'), JSON.stringify(count(), null, 1) + '\n')
  console.log('data/counts.json written')
}
