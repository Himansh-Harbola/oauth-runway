import type { ReactNode } from 'react'
import type { BoardCell } from '@/lib/view.ts'
import { Icon, Plane, type IconName } from './Icon.tsx'
import { MARKS, reach } from './scale.ts'
import './runway.css'

/**
 * The one picture this site is built around. A runway for each kind of user: green is the part you roll on your own,
 * the yellow line is where you hold, the hatched part is the provider's wait, and the plane stands where they can connect.
 */
export type Lane = { who: string; big: string; small: string; cell: BoardCell | null }

export function Strip({ cell, thin = false }: { cell: BoardCell | null; thin?: boolean }) {
  const { work, end } = cell ? reach(cell) : { work: 0, end: 0 }, state = cell?.state ?? 'unknown', waits = !!cell && state !== 'unknown' && state !== 'stop' && (state === 'open' || cell.wait !== null)
  return (
    <span className={thin ? 'strip thin' : 'strip'} data-state={state} style={{ '--work': `${work}%`, '--end': `${end}%` } as React.CSSProperties}>
      <i className="roll" /><i className="paint" />
      <i className="held" />{waits && <i className="line" />}
      {state === 'stop' ? <i className="shut"><Icon name="cross" size={thin ? 14 : 22} line={3.4} /></i> : state === 'unknown' ? null : state === 'open' ? <i className="at">?</i> : <i className="at"><Plane size={thin ? 16 : 22} /></i>}
    </span>
  )
}

/** What the picture says, for people who listen to the page. */
export const spoken = (cell: BoardCell | null) => !cell ? '' : [cell.hands ? `Your work: ${cell.hands}, our estimate.` : cell.state === 'stop' ? 'Closed to most developers.' : '', cell.waits ? `The provider's wait: ${cell.waits}.` : ''].join(' ').trim()

export const Axis = () => <span className="axis" aria-hidden="true">{MARKS.map((m, i) => <i key={m} style={{ left: `${(i + 1) * 20}%` }}>{m}</i>)}</span>

/** The conditions that stand behind an answer, each with its own sign. */
const SIGNS: [RegExp, IconName, string][] = [
  [/^their check|review|months/, 'wait', 'hold'], [/administrator/, 'building', ''], [/AI rule|automated/, 'alert', 'stop'], [/AI agents/, 'agent', 'hold'], [/fee|paid plan/, 'card', ''], [/active/, 'users', 'hold'], [/entry conditions/, 'key', ''], [/registered|partner|company|personal/i, 'building', 'hold'],
]
export const parts = (small: string) => { const [first, ...rest] = small.split('; '); return { first, rest } }
export const Conditions = ({ list }: { list: string[] }): ReactNode => list.map(words => {
  const [, icon, tone] = SIGNS.find(([test]) => test.test(words)) ?? [null, 'key' as IconName, '']
  return <span key={words} className="cond" data-tone={tone || undefined}><Icon name={icon} size={15} />{words}</span>
})

/** All lanes of one app, with one scale above them. */
export function Runway({ lanes }: { lanes: Lane[] }) {
  return (
    <div className="runway">
      <Axis />
      <ul>
        {lanes.map((lane, i) => {
          const { first, rest } = parts(lane.small)
          return (
            <li key={i}>
              <h3>{lane.who}</h3>
              <Strip cell={lane.cell} />
              <p><b>{lane.big}</b><span>{first}</span><span className="hidden">{spoken(lane.cell)}</span></p>
              {rest.length > 0 && <div className="conds"><Conditions list={rest} /></div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
export const Keys = () => <p className="keys"><span><i className="key is-work" />Your work</span><span><i className="key is-wait" />Provider&apos;s wait</span><span><i className="key is-open" />Wait not published</span></p>
