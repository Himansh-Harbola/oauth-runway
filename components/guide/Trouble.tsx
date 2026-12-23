import type { GuideView } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { Cited } from './Cited.tsx'

const TONE = { dead_end: 'stop', weeks: 'hold', hours: '', minutes: '' } as const

/** The symptom first, because that is what the reader sees. Cause and fix open with a click. */
export function Trouble({ view }: { view: GuideView }) {
  return (
    <section id="wrong" className="g-part" aria-labelledby="wrong-title">
      {view.blockers.length > 0 && (
        <>
          <div className="g-top"><h2 id="wrong-title">What usually goes wrong</h2><p>Open a line for its cause and the fix.</p></div>
          <ul className="g-trouble card">
            {view.blockers.map(b => (
              <li key={b.symptom}>
                <details>
                  <summary><h3>{b.symptom}</h3><span className={`chip ${TONE[b.cost]}`}>{b.costWords}</span><Icon name="down" size={20} /></summary>
                  <div>
                    {b.errorText && <p className="g-exact">{b.errorText}</p>}
                    <p><b>Why:</b> {b.cause}</p>
                    <Cited ids={b.proof}><b>Fix:</b> {b.fix}</Cited>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
      {view.outdated.length > 0 && (
        <div className="g-old">
          {view.blockers.length > 0 ? <h3>Advice you may find that is out of date</h3> : <h2 id="wrong-title">Advice you may find that is out of date</h2>}
          <ul>{view.outdated.map(o => <li key={o.old}><p><Icon name="cross" size={18} line={2.6} /><q>{o.old}</q></p><div><Icon name="check" size={18} line={2.6} /><Cited ids={o.proof}>{o.now}</Cited></div></li>)}</ul>
        </div>
      )}
    </section>
  )
}
