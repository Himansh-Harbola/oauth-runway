import type { CSSProperties } from 'react'
import { library } from '@/lib/library.ts'
import { plain } from '@/lib/normalize.ts'
import { boardRows, readable, viewOf } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { Strip } from '../ui/Runway.tsx'
import { Story, type Step } from './Story.tsx'
import './lower.css'

/** The four steps behind every answer, each shown with what really happened in one run. All of it is read from that run's own record. */
export function How() {
  const guide = library().get('salesforce'), kept = guide?.claims.find(c => c.question === 'review_time' && c.quantity?.max === 4 && c.quantity.unit === 'week' && c.sourceKind === 'official'), out = guide?.rejected.find(r => /application store approval/.test(r.statement))
  if (!guide || !kept || !out) return null
  const pages = guide.coverage.pages.filter(p => p.via !== 'unreadable'), hosts = [...new Set(pages.map(p => new URL(p.url).hostname))].filter(h => h.endsWith('salesforce.com')).slice(0, 3), view = viewOf(guide), cell = boardRows(view)[0].cells.everyone, grade = view.graded?.grade
  // The page as the agent kept it, with the sentence found in it.
  const words = plain(kept.quote.replace(/\s*\|\s*/g, ' ')), page = plain(kept.context ?? ''), from = page.indexOf(words), before = page.slice(0, from).replace(/^[-\s]+/, '').slice(-150).replace(/^\S*\s/, ''), after = page.slice(from + words.length).trim().slice(0, 130).replace(/\s\S*$/, '')
  const steps: Step[] = [
    { title: 'It reads the provider\'s own pages', text: 'The agent searches, opens the pages and keeps their text.', real: (
      <div className="reads">
        <div><p><b className="num">{pages.length}</b> pages read after <b className="num">{guide.coverage.searches.length}</b> searches</p><ul>{hosts.map(h => <li key={h}><Icon name="globe" size={17} />{h}</li>)}</ul></div>
        <span className="sheets" aria-hidden="true">{pages.map((p, i) => <i key={p.url} style={{ '--i': i } as CSSProperties} />)}</span>
      </div>
    ) },
    { title: 'Every fact brings its sentence', text: 'Code looks for the sentence on the page. No match, no fact.', real: (
      <>
        <blockquote>{readable(kept.quote).replace(/\s*\|\s*/g, ' … ')}</blockquote>
        {from >= 0 && <p className="leaf">… {before}{words.split(' ').map((w, i) => <span key={i}><mark style={{ '--i': i } as CSSProperties}>{w}</mark> </span>)}{after} …</p>}
        <p className="verdict go"><Icon name="check" size={18} line={2.6} />Found on the page, word for word</p>
      </>
    ) },
    { title: 'A second model tries to disprove it', text: 'It sees the sentence and the text around it, not the first model\'s reasons.', real: (
      <>
        <blockquote><s>{out.statement}</s></blockquote>
        <p className="verdict stop"><Icon name="cross" size={18} line={2.6} />Thrown out: that is Google Play and the App Store</p>
      </>
    ) },
    { title: 'Code adds up the answer', text: 'Fixed rules turn the facts into work, wait and verdict. No model writes a number.', real: (
      <>
        <p className="sum" aria-hidden="true">{cell.waits.split(', then ').map((w, i) => <span key={w} style={{ '--i': i } as CSSProperties}>{w}</span>)}<b>{cell.big.charAt(0).toLowerCase() + cell.big.slice(1)}</b></p>
        <Strip cell={cell} />
        <p>{cell.waits.charAt(0).toUpperCase() + cell.waits.slice(1)}: <b>{cell.big.charAt(0).toLowerCase() + cell.big.slice(1)}</b>, after {cell.hands} of work</p>
      </>
    ) },
  ]
  return (
    <section id="how" className="how" aria-labelledby="how-title">
      <div className="top"><h2 id="how-title">How an answer is made</h2><p className="soft"><Logo slug={guide.app.composio?.page ?? null} name={guide.app.name} side={26} />Shown with a recorded run{grade ? ` that got ${grade} out of 10` : ''}: {guide.claims.length} facts kept, {guide.rejected.length} thrown out. <a href={`/g/${guide.id}`}>Open that guide</a></p></div>
      <Story steps={steps} />
    </section>
  )
}
