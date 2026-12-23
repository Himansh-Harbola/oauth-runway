import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'

/** What comes after the first rows stays on the page, folded. */
export const More = ({ words, children }: { words: string; children: ReactNode }) => <details className="ck-more"><summary><Icon name="chevron" size={17} line={2.3} />{words}</summary><div>{children}</div></details>

export type Pair = { from: string; to: ReactNode; foot?: string }
/** Two sentences side by side: what stood there, and what is true. The words above the columns are repeated for people who listen. */
export function Pairs({ name, heads, rows, wrong = false, numbered = false, shown = rows.length, foot = '', start = 0 }: { name: string; heads: [string, string]; rows: Pair[]; /** The left side is not true. */ wrong?: boolean; numbered?: boolean; shown?: number; foot?: string; start?: number }) {
  const rest = rows.slice(shown), Said = wrong ? 's' : 'span', signs: IconName[] = wrong ? ['cross', 'check'] : ['search', 'right']
  return (
    <>
      <div className="ck-pairs" data-wrong={wrong || undefined} data-numbered={numbered || undefined}>
        <p aria-hidden="true"><span>{heads[0]}</span><span>{heads[1]}</span></p>
        <ol aria-label={name} style={{ counterReset: `row ${start}` }}>
          {rows.slice(0, shown).map((row, i) => (
            <li key={i} className="rise">
              <p className="ck-from"><Icon name={signs[0]} size={17} line={2.4} /><span><span className="hidden">{heads[0]}: </span><Said>{row.from}</Said></span></p>
              <div className="ck-to"><Icon name={signs[1]} size={17} line={2.4} /><div><span className="hidden">{heads[1]}: </span>{row.to}{row.foot && <p className="ck-foot"><b>{foot}</b> {row.foot}</p>}</div></div>
            </li>
          ))}
        </ol>
      </div>
      {rest.length > 0 && <More words={`Show ${rest.length} more`}><Pairs name={`${name}, continued`} heads={heads} rows={rest} wrong={wrong} numbered={numbered} foot={foot} start={start + shown} /></More>}
    </>
  )
}

export type Grade = { name: string; logo: string | null; href?: string; note?: string; first: number | null; grade: number; fault: string }
/** One bar for each app on the full scale from 0 to 10, best first. Every figure also stands there as a number. */
export const Grades = ({ name, rows }: { name: string; rows: Grade[] }) => (
  <div className="ck-grades card glow ck-draw">
    <p className="ck-ruler" aria-hidden="true"><span>App</span><span><i>0</i><i>5</i><i>10</i></span><span>Grade</span><span>Biggest fault left</span></p>
    <ol aria-label={name}>
      {[...rows].sort((a, b) => b.grade - a.grade).map((r, i) => (
        <li key={r.name + (r.note ?? '')} style={{ '--i': i, '--grade': `${r.grade * 10}%`, '--first': `${(r.first ?? 0) * 10}%` } as React.CSSProperties}>
          <p className="ck-app"><Logo slug={r.logo} name={r.name} side={36} /><span>{r.href ? <Link href={r.href} prefetch={false}>{r.name}</Link> : <b>{r.name}</b>}{r.note && <small>{r.note}</small>}</span></p>
          <span className="ck-track" aria-hidden="true"><i className="ck-bar" />{r.first !== null && <i className="ck-first" />}</span>
          <p className="ck-grade num"><span className="hidden">Grade: </span><b>{r.grade}</b><span className="hidden"> out of 10. </span>{r.first !== null && <small>first {r.first}</small>}</p>
          <p className="ck-fault"><span className="hidden">Biggest fault left: </span>{r.fault}</p>
        </li>
      ))}
    </ol>
  </div>
)
