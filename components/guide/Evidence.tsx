import { HEADINGS } from '@/lib/pick.ts'
import type { Question } from '@/lib/schema.ts'
import type { GuideView, Proof } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { Source } from './Cited.tsx'

/** Every fact, grouped by the question it answers, in the order of the list below. */
export function shelves(view: Pick<GuideView, 'proofs'>): { title: string; facts: Proof[] }[] {
  const all = Object.values(view.proofs)
  return [{ title: 'What we tried or saw ourselves', facts: all.filter(p => !p.question) }, ...(Object.keys(HEADINGS) as Question[]).map(q => ({ title: HEADINGS[q], facts: all.filter(p => p.question === q) }))].filter(g => g.facts.length)
}

export function Evidence({ view, order }: { view: GuideView; order: string[] }) {
  const { searches } = view, at = new Map(order.map((id, i) => [id, i + 1])), quoted = order.filter(id => view.proofs[id]?.question).length, own = order.length - quoted
  return (
    <section id="evidence" className="g-part" aria-labelledby="evidence-title">
      <h2 id="evidence-title">Where every fact comes from</h2>
      <p className="g-lead">All {quoted} facts with their exact quotes{own > 0 && `, and ${own === 1 ? 'one thing' : `${own} things`} we tried or saw ourselves`}. {view.markDetail} {searches.copied > 0 && `${searches.copied} of the ${searches.pages} pages did not open for our software, so it read the search service's copy of ${searches.copied === 1 ? 'that one' : 'them'}. `}{searches.rejected > 0 && `${searches.rejected === 1 ? '1 statement was' : `${searches.rejected} statements were`} thrown out, because the quote check or a second model did not accept ${searches.rejected === 1 ? 'it' : 'them'}.`}</p>
      <div className="g-shelves">
        {shelves(view).map(g => (
          <details key={g.title} open={view.routes.length === 0}>
            <summary><h3>{g.title}</h3><span className="num">{g.facts.length} {(g.facts[0].question ? 'fact' : 'note') + (g.facts.length === 1 ? '' : 's')}</span><Icon name="down" size={20} /></summary>
            <ol>{g.facts.map(p => <li key={p.id} id={p.id}><Source proof={p} no={at.get(p.id) ?? 0} /></li>)}</ol>
          </details>
        ))}
      </div>
    </section>
  )
}
