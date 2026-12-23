'use client'
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { BoardCell } from '@/lib/view.ts'
import type { IconName } from './Icon.tsx'
import { Axis, type Lane } from './Runway.tsx'
import { at, MOMENTS, nearest } from './scale.ts'

/** Where one kind of user stands at a moment. A wait that nobody published never ends here, and a closed route never opens. */
type Stand = 'on' | 'work' | 'wait' | 'undated' | 'some' | 'closed' | 'unknown'
export const SAYS: Record<Stand, [IconName, string]> = { on: ['check', 'can connect'], work: ['you', 'you are still setting up'], wait: ['wait', 'waiting for the provider'], undated: ['wait', 'waiting, no date published'], some: ['key', 'open to some only'], closed: ['closed', 'not open'], unknown: ['search', 'not looked at yet'] }
export const standOf = (cell: BoardCell | null, days: number): Stand => !cell || cell.state === 'unknown' ? 'unknown' : cell.state === 'stop' ? 'closed' : /\bonly$|^Not open/.test(cell.big) ? 'some' : days < cell.work ? 'work' : cell.state === 'open' ? 'undated' : days >= cell.work + (cell.wait ?? 0) ? 'on' : 'wait'

const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -99, End: 99 }

/** One clock for the rows and the runways, by hand or as a film of three months. `point` is a place on the scale in percent, null until somebody touches it. */
export function Moment({ point, set, lanes }: { point: number | null; set: (point: number) => void; lanes: Lane[] }) {
  const run = useRef(0), [plays, setPlays] = useState(false), step = point === null ? null : nearest(point), words = step === null ? null : MOMENTS[step][1], on = step === null ? 0 : lanes.filter(l => standOf(l.cell, MOMENTS[step][0]) === 'on').length
  useEffect(() => () => cancelAnimationFrame(run.current), [])
  function pause() { cancelAnimationFrame(run.current); setPlays(false) }
  function play() {
    if (plays) return pause()
    const from = point === null || point > 97 ? 0 : point, start = performance.now()
    setPlays(true)
    const go = (now: number) => { const p = Math.min(100, from + (now - start) / 105); set(p); if (p < 100) run.current = requestAnimationFrame(go); else setPlays(false) }
    run.current = requestAnimationFrame(go)
  }
  function keys(e: KeyboardEvent) {
    const by = KEYS[e.key]
    if (by === undefined) return
    e.preventDefault(); pause(); set(at(MOMENTS[Math.min(MOMENTS.length - 1, Math.max(0, (step ?? -1) + by))][0]))
  }
  return (
    <div className="moment" style={{ '--at': `${point ?? 0}%` } as CSSProperties} data-new={point === null || undefined}>
      <input type="range" min={0} max={100} step={.5} value={point ?? 0} onChange={e => { pause(); set(+e.target.value) }} onKeyDown={keys} aria-label="Time since you start" aria-valuetext={step === null ? 'Not started' : `${words}. ${lanes.map(l => `${l.who}: ${SAYS[standOf(l.cell, MOMENTS[step][0])][1]}`).join('. ')}`} />
      <Axis />
      <div>
        <button type="button" onClick={play} aria-label={plays ? 'Pause' : 'Play three months'}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={plays ? 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z' : 'M8 4.8v14.4a.8.8 0 0 0 1.2.7l11.3-7.2a.8.8 0 0 0 0-1.4L9.2 4.1A.8.8 0 0 0 8 4.8z'} /></svg></button>
        <output>{words ? <>After <b>{words}</b><span>{lanes.length === 1 ? on ? 'they can connect' : 'they cannot connect yet' : `${on} of ${lanes.length} can connect`}</span></> : <><b>Play three months</b><span>and watch who can connect when</span></>}</output>
      </div>
    </div>
  )
}
