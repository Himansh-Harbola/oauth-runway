'use client'
import Link from 'next/link'
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import type { BoardEntry } from '@/lib/library.ts'
import type { Audience } from '@/lib/schema.ts'
import type { BoardCell } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { Axis, Conditions, Keys, parts, spoken, Strip } from '../ui/Runway.tsx'
import { at } from '../ui/scale.ts'
import { smooth } from '../ui/smooth.ts'
import './lower.css'

const WHO: [Audience, string, string][] = [['me', 'Just me', 'you'], ['pilot', 'First customers', 'your first customers'], ['everyone', 'Anyone', 'anyone']]
type Kind = 'free' | 'dated' | 'undated' | 'some'
const KINDS: [Kind, string][] = [['free', 'No review'], ['dated', 'Review, wait published'], ['undated', 'Review, no date'], ['some', 'Not for everyone']]
const kindOf = (c: BoardCell): Kind | null => c.state === 'unknown' ? null : /\bonly$|^Not open/.test(c.big) || c.state === 'stop' ? 'some' : c.state === 'open' ? 'undated' : c.wait === null ? 'free' : 'dated'
const short = (text: string) => text.length > 190 ? text.slice(0, 180).replace(/\s+\S*$/, '') + ' …' : text

/** The moments the slider can stand on. The words, the date, the line and the count all come from the same one. */
const STOPS: [number, string][] = [
  [15 / 1440, '15 minutes'], [30 / 1440, '30 minutes'], [45 / 1440, '45 minutes'], [1 / 24, '1 hour'], [2 / 24, '2 hours'], [3 / 24, '3 hours'], [4 / 24, '4 hours'], [6 / 24, '6 hours'], [8 / 24, '8 hours'], [12 / 24, '12 hours'], [18 / 24, '18 hours'],
  [1, '1 day'], [2, '2 days'], [3, '3 days'], [4, '4 days'], [5, '5 days'], [6, '6 days'], [7, '1 week'], [10, '10 days'], [14, '2 weeks'], [17, '17 days'], [21, '3 weeks'], [25, '25 days'],
  [30.4, '1 month'], [35, '5 weeks'], [42, '6 weeks'], [49, '7 weeks'], [56, '8 weeks'], [63, '9 weeks'], [70, '10 weeks'], [77, '11 weeks'], [84, '12 weeks'], [91.3, '3 months'],
]
const START = STOPS.findIndex(s => s[0] === 14), KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -99, End: 99 }
const nearest = (percent: number) => STOPS.reduce((best, s, i) => Math.abs(at(s[0]) - percent) < Math.abs(at(STOPS[best][0]) - percent) ? i : best, 0)

/** What a moment means for one row. A wait that nobody published never counts as reached, and neither does an app that is open to some only. */
type Stand = 'on' | 'later' | 'undated' | 'some' | 'unknown'
const STANDS: Stand[] = ['on', 'later', 'undated', 'some', 'unknown'], total = (c: BoardCell) => c.work + (c.wait ?? 0)
const standOf = (c: BoardCell, days: number): Stand => c.state === 'unknown' ? 'unknown' : kindOf(c) === 'some' ? 'some' : c.state !== 'bar' ? 'undated' : total(c) <= days ? 'on' : 'later'
const soon = (c: BoardCell) => ({ on: 0, later: 0, undated: 1e4, some: 2e4, unknown: 3e4 })[standOf(c, Infinity)] + total(c) + (c.state === 'stop' ? 1e5 : 0)

function Row({ row, who, stand }: { row: BoardEntry; who: Audience; stand: Stand }) {
  const cell = row.cells[who], option = row.split.includes(who) ? row.option : null, { first, rest } = parts(cell.small)
  return (
    <li className="row" data-stand={stand} style={{ '--name': `row-${row.id}-${row.path ?? 'one'}`.replace(/[^\w-]/g, '_') } as CSSProperties}>
      <Link href={`/g/${row.id}?who=${who}${option ? `&path=${row.path}` : ''}`} prefetch={false}>
        <Logo slug={row.logo} name={row.name} side={42} />
        <span className="name"><b>{row.name}</b>{option && <span>{option}</span>}{row.grade !== null && <span>Graded {row.grade} of 10</span>}</span>
        <span className="track"><Strip cell={cell} thin />{rest.length > 0 && <span className="conds"><Conditions list={rest} /></span>}<span className="hidden">{spoken(cell)}</span></span>
        <span className="time"><b>{cell.big}</b><span>{first}</span></span>
        <Icon name="chevron" size={20} />
      </Link>
      {cell.proof && <p className="proof" aria-hidden="true"><Icon name="quote" size={18} /><span><q>{short(cell.proof.quote)}</q> {cell.proof.host}</span></p>}
    </li>
  )
}

/** All apps with a guide, on one scale of time. The slider asks how much time you have, and one line through all rows answers. */
/** What another model gave the agent: the runs on this site, and the first ones through a real model API. */
export type Grades = { recorded: string; real: string; runs: number }
export function Board({ rows, grades }: { rows: BoardEntry[]; grades: Grades }) {
  const board = useRef<HTMLDivElement>(null), timer = useRef(0)
  const [who, setWho] = useState<Audience>('everyone'), [kind, setKind] = useState<Kind | null>(null), [stop, setStop] = useState(START), [today, setToday] = useState<number | null>(null)
  const [days, words] = STOPS[stop], [, , whom] = WHO.find(w => w[0] === who)!
  // Where a choice changes nothing for these users, its rows would say the same thing twice.
  const all = rows.filter(r => r.first || r.split.includes(who)).sort((a, b) => soon(a.cells[who]) - soon(b.cells[who])), count = (k: Kind) => all.filter(r => kindOf(r.cells[who]) === k).length
  const seen = kind && count(kind) ? all.filter(r => kindOf(r.cells[who]) === kind) : all, active = seen === all ? null : kind
  // Counted by app: one with two choices counts from the quicker one. The rows are sorted, so that is the first.
  const apps = [...new Map(seen.toReversed().map(r => [r.id, r])).values()], stands = apps.map(r => standOf(r.cells[who], days)), many = (s: Stand) => stands.filter(x => x === s).length
  const on = many('on'), undated = many('undated'), some = many('some'), unknown = many('unknown'), next = seen.find(r => standOf(r.cells[who], days) === 'later' && apps.includes(r))
  const reached = on === apps.length ? `all ${on}` : `${on} of ${apps.length}`, noun = apps.length === 1 ? 'app' : 'apps'
  const date = today !== null && days >= 1 ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(today + days * 864e5) : null

  /** Rows glide to their new place. They have names only while they move, so the change of the sky does not cut them out of the page. */
  function glide(change: () => void) {
    const el = board.current
    if (el) { el.dataset.moving = ''; clearTimeout(timer.current); timer.current = window.setTimeout(() => { delete el.dataset.moving }, 1100) }
    smooth(change)
  }
  function go(to: number) { setStop(Math.min(STOPS.length - 1, Math.max(0, to))); setToday(d => d ?? Date.now()) }
  function keys(e: KeyboardEvent) { const by = KEYS[e.key]; if (by === undefined) return; e.preventDefault(); go(stop + by) }

  const groups: [string, ReactNode, BoardEntry[]][] = [
    ['Library guides', 'Every quote was matched to its live page, and a second model tried to disprove most of the facts.', seen.filter(r => r.checked)],
    ['Investigated by the agent', <>Real searches and real pages, made with the same steps a new app goes through. Another model compared each one with the provider&apos;s own pages and gave {grades.recorded} out of 10. The first {grades.runs} live runs with a free model key got {grades.real}. <Link href="/checked#trials">What it found</Link></>, seen.filter(r => !r.checked)],
  ]
  return (
    <div ref={board} className="board" style={{ '--now': `${at(days)}%` } as CSSProperties}>
      <div className="controls">
        <div className="seg" role="group" aria-label="Who needs to connect?">
          {WHO.map(([key, label]) => <button key={key} type="button" aria-pressed={who === key} onClick={() => glide(() => setWho(key))}>{label}</button>)}
        </div>
        <div className="filters" role="group" aria-label="Show only">
          {KINDS.map(([key, label]) => <button key={key} type="button" aria-pressed={active === key} disabled={!count(key)} onClick={() => glide(() => setKind(active === key ? null : key))}>{label}<b className="num">{count(key)}</b></button>)}
        </div>
      </div>
      <div className="says">
        <p>In <b>{words}</b>{date && <>, by {date}</>}, {whom} can connect to <b className="num">{on ? reached : `none of the ${apps.length}`}</b> {noun}.</p>
        <p>
          {next && `Next is ${next.name}, within ${STOPS.find(s => s[0] >= total(next.cells[who]))?.[1] ?? 'more than 3 months'}. `}
          {undated > 0 && `${undated} ${undated === 1 ? 'publishes' : 'publish'} no wait, so no amount of time counts for ${undated === 1 ? 'it' : 'them'}. `}
          {some > 0 && `${some} ${some === 1 ? 'is' : 'are'} not open to everyone. `}
          {unknown > 0 && `${unknown} ${unknown === 1 ? 'is' : 'are'} not known. `}
          Counted with our estimate of your work and the waits the providers publish. Where an app has two choices, the quicker one counts here; the buttons above count both.
        </p>
      </div>
      <div className="scale">
        <label htmlFor="time">How much time do you have?</label>
        <div className="clock">
          <span className="flag" aria-hidden="true"><b>{words}</b></span>
          <input id="time" type="range" min={0} max={100} step="any" value={at(days)} aria-valuetext={`${words}: ${whom} can connect to ${reached} ${noun}`} onChange={e => go(nearest(Number(e.target.value)))} onKeyDown={keys} />
          <Axis />
        </div>
        <p className="tally" aria-hidden="true"><b className="num">{reached}</b> {noun} by then</p>
      </div>
      {groups.filter(g => g[2].length).map(([title, text, list]) => (
        <section key={title} className="group">
          <div><h3>{title}</h3><p>{text}</p></div>
          <ol className="card">{list.map(row => <Row key={row.id + row.path} row={row} who={who} stand={standOf(row.cells[who], days)} />)}</ol>
        </section>
      ))}
      <Keys />
    </div>
  )
}
