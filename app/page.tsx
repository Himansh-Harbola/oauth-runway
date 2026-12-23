import { HomePage } from '@/components/home/HomePage.tsx'
import { answer } from '@/lib/answer.ts'
import { CATALOG, inCatalog, lookup } from '@/lib/catalog.ts'
import numbers from '@/data/counts.json' with { type: 'json' }
import { board } from '@/lib/library.ts'
import { day } from '@/lib/view.ts'

/** One name for each kind of answer: long, open to some, no wait, no date, and one that nobody has investigated. */
const TRIES = ['Slack', 'Gmail', 'LinkedIn', 'GitHub', 'Shopify', 'Asana']

export default function Home() {
  const { library: ours, trials, setups, outdated, second } = numbers, span = (rows: { grade: number }[]) => `${Math.min(...rows.map(r => r.grade))} to ${Math.max(...rows.map(r => r.grade))}`
  return <HomePage rows={board()} apps={CATALOG.length.toLocaleString('en')} grades={{ recorded: span(trials.graded.rows), real: span(trials.real.rows), runs: trials.real.rows.length }}
    start={answer(lookup('Slack'), 'Slack')} tries={TRIES.map(name => ({ name, logo: inCatalog(name)?.page ?? null }))}
    proof={[[String(ours.facts), `facts in ${ours.guides} library guides, each matched to its page on ${day(ours.matchedOn)}`], [String(second.changed), 'facts corrected after a second model opened their pages'], [String(outdated.length), 'pieces of advice still found online that are no longer true'], [String(setups.length), 'real setups, none past the consent screen']]}
    open={`${ours.open} questions in those guides are still open${ours.byPerson ? '' : ', and no person has read the facts yet'}.`} />
}
