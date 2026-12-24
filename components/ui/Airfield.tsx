'use client'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Field, Track } from './airfield.ts'
import { Icon } from './Icon.tsx'
import { SAYS, standOf } from './Moment.tsx'
import { parts, spoken, type Lane } from './Runway.tsx'
import { at, MOMENTS, reach } from './scale.ts'
import './airfield.css'

/**
 * The lanes of an app as an airfield you can turn. The 3D part loads after the page and only where the browser can draw it; `onReady(false)`
 * tells the page to keep its flat runways. The labels are real text and real links: the picture is never the only source.
 * `step`: a moment from the list in scale.ts. Every plane then stands where it would be at that time.
 * `beside`: the element with the same lanes in words. While it stands next to the picture, a line runs from each of its rows to its runway.
 */
export function Airfield({ lanes, logo, step = null, links = [], beside, hot = null, setHot, onReady }: { lanes: Lane[]; logo: string | null; step?: number | null; links?: (string | null)[]; beside?: RefObject<HTMLElement | null>; hot?: number | null; setHot?: (lane: number | null) => void; onReady?: (works: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), pins = useRef<HTMLUListElement>(null), wires = useRef<SVGSVGElement>(null), field = useRef<Field | null>(null), [on, setOn] = useState(false)
  const tracks = useMemo<Track[]>(() => lanes.map(({ cell }) => cell ? { ...reach(cell), state: cell.state } : { work: 0, end: 0, state: 'unknown' }), [lanes])
  useEffect(() => {
    let gone = false
    const start = () => import('./airfield.ts').then(({ build }) => {
      if (gone || !canvas.current || !pins.current || !wires.current) return
      field.current = build(canvas.current, pins.current, wires.current, () => beside?.current ?? null, matchMedia('(prefers-reduced-motion: reduce)').matches); setOn(true); onReady?.(true)
    }).catch(() => { if (!gone) onReady?.(false) })
    // The words of the page come first, then the picture.
    const wait = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 700 }) : setTimeout(start, 150)
    return () => { gone = true; if ('cancelIdleCallback' in window) cancelIdleCallback(wait as number); clearTimeout(wait as number); field.current?.stop(); field.current = null; setOn(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (on) field.current?.show(tracks, logo) }, [on, tracks, logo])
  useEffect(() => { if (on) field.current?.time(step === null ? null : at(MOMENTS[step][0])) }, [on, step])
  useEffect(() => { if (on) field.current?.point(hot) }, [on, hot])
  return (
    <div className="field3d" data-on={on || undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      <svg ref={wires} className="wires" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <g key={i} data-hot={hot === i || undefined}><path /><path /><circle r="6" /></g>)}</svg>
      <ul ref={pins} className="pins" data-many={lanes.length > 3 || undefined} aria-label="When your users can connect">
        {lanes.slice(0, 6).map((lane, i) => {
          const { first, rest } = parts(lane.small), now = step === null ? null : standOf(lane.cell, MOMENTS[step][0]), hover = { onPointerEnter: () => setHot?.(i), onPointerLeave: () => setHot?.(null), onFocus: () => setHot?.(i), onBlur: () => setHot?.(null) }
          const words = <><span className="who">{lane.who}</span><b>{lane.big}</b>{now && <span className="now"><Icon name={SAYS[now][0]} size={15} line={now === 'on' ? 3.2 : 2} />{SAYS[now][1]}</span>}<span className="more">{[first, ...rest].filter(Boolean).join('; ')}</span><span className="hidden">{spoken(lane.cell)}</span></>
          return <li key={i} data-state={lane.cell?.state ?? 'unknown'} data-now={now ?? undefined} data-hot={hot === i || undefined}>{links[i] ? <a href={links[i]!} {...hover}>{words}</a> : <div {...hover}>{words}</div>}</li>
        })}
      </ul>
      <p className="turnme" aria-hidden="true"><Icon name="again" size={16} />Drag to look around. Click a plane to let it go.</p>
      <button type="button" className="turnback" onClick={() => field.current?.front()}><Icon name="again" size={16} />Back to the front</button>
    </div>
  )
}
