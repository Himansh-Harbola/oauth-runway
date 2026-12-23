import type { providerEmail } from '@/lib/handoff.ts'
import { lowerStart } from '@/lib/pick.ts'
import type { GuideView } from '@/lib/view.ts'
import { Cited } from './Cited.tsx'
import { CopyButton } from './Copy.tsx'

type Email = ReturnType<typeof providerEmail>
export const hasDoubts = (view: GuideView, email: Email) => !!view.graded || view.unknown.length > 0 || view.unconfirmed.length > 0 || view.conflicts.length > 0 || view.unread.length > 0 || !!email

/** Open points stand in the open. An empty answer is better than a guess. */
export function Doubts({ view, email }: { view: GuideView; email: Email }) {
  return (
    <section id="doubts" className="g-part" aria-labelledby="doubts-title">
      <h2 id="doubts-title">What we could not confirm</h2>
      <div className="g-doubts">
        <ul>
          {view.graded && <li><h3>Another model found this fault</h3><p>{view.graded.fault}. It opened {view.name}&apos;s own pages and gave this guide {view.graded.grade} out of 10. <a href="/checked#trials">How the grades work</a></p></li>}
          {view.unconfirmed.map(l => <li key={l.text}><Cited ids={l.proof}>{l.text}</Cited></li>)}
          {view.conflicts.map(c => <li key={c.topic}><h3>Sources disagree: {lowerStart(c.topic)}</h3><ul className="g-lines">{c.proof.map(id => <li key={id}><Cited ids={[id]}>{view.proofs[id].statement}</Cited></li>)}</ul></li>)}
          {view.unknown.map(u => (
            <li key={u.question}><h3>{u.words}</h3>
              {u.seenOn.length ? <><p>We found no clear answer. These sentences come close:</p><ul className="g-lines">{u.seenOn.map(s => <li key={s.url + s.sentence}><q>{s.sentence}</q> <a className="small" href={s.url} target="_blank" rel="noreferrer">{new URL(s.url).hostname}</a></li>)}</ul></> : <p>No page we read answers this.</p>}
            </li>
          ))}
          {view.unread.length > 0 && <li><p>We could not read {view.unread.length === 1 ? 'one page' : `${view.unread.length} pages`} that may answer what is missing. Open {view.unread.length === 1 ? 'it' : 'them'} yourself:</p><ul className="g-lines">{view.unread.map(p => <li key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.title}</a> <span className="small soft">{p.reason}</span></li>)}</ul></li>}
        </ul>
        {email && <div className="g-email no-print"><h3>Ask {view.name} directly</h3><p>This email lists only the open questions.</p><CopyButton text={`${email.subject}\n\n${email.body}`} label={`Copy an email to ${view.name}`} className="btn quiet" /></div>}
      </div>
    </section>
  )
}
