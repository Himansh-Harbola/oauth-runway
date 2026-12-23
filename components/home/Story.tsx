'use client'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Plane } from '../ui/Icon.tsx'
import { Sky } from '../ui/Sky.tsx'
import './lower.css'

export type Step = { title: string; text: string; real: ReactNode }
/** Four stands with the same bend between them, so each step is exactly one third of the way. */
const WAY = 'M470 210 C 543 330, 617 330, 690 210 S 837 90, 910 210 S 1057 330, 1130 210', STANDS = [470, 690, 910, 1130]

/** The steps as one airfield. A plane taxis from stand to stand while you scroll or when you press a step, and the screen behind it shows what really happened there. */
export function Story({ steps }: { steps: Step[] }) {
  const story = useRef<HTMLDivElement>(null), pressed = useRef(false), [now, setNow] = useState(0)
  useEffect(() => {
    const el = story.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const follow = () => {
      frame = 0
      const box = el.getBoundingClientRect(), wide = innerWidth > 1060
      if (box.bottom < 0 || box.top > innerHeight) { pressed.current = false; delete el.dataset.pressed; return }
      if (pressed.current) return
      const way = Math.min(1, Math.max(0, wide ? (innerHeight * .46 - box.top) / (innerHeight * .56) : (innerHeight * .5 - box.top) / box.height))
      el.style.setProperty('--p', way.toFixed(4)); setNow(wide ? Math.round(way * 3) : Math.min(3, Math.floor(way * 4)))
    }
    const ask = () => { frame ||= requestAnimationFrame(follow) }
    ask(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [])
  function go(i: number) { const el = story.current; pressed.current = true; if (el) { el.dataset.pressed = ''; el.style.setProperty('--p', String(i / 3)) } setNow(i) }
  return (
    <div ref={story} className="story">
      <div className="stage" aria-hidden="true">
        <div className="heaven"><Sky /></div>
        <div className="world">
          <svg viewBox="0 0 1600 640" width="1600" height="640" focusable="false">
            <path className="tar" d={`M-80 210 H470 ${WAY.slice(8)} H1680`} /><path className="rim" d={`M-80 210 H470 ${WAY.slice(8)} H1680`} /><path className="tar" d={`M-80 210 H470 ${WAY.slice(8)} H1680`} data-top="" />
            {STANDS.map(x => <path key={x} className="spur" d={`M${x} 210 V124`} />)}
            <path className="line" d={`M-80 210 H470 ${WAY.slice(8)} H1680`} />{STANDS.map(x => <path key={x} className="line" d={`M${x} 210 V140`} />)}
          </svg>
          {STANDS.map((x, i) => <span key={x} className="post num" data-on={now === i || undefined} style={{ left: x }} onClick={() => go(i)}>{i + 1}</span>)}
          <span className="craft" style={{ offsetPath: `path('${WAY}')` }}>{[0, 1, 2, 3, 4, 5].map(i => <i key={i} style={{ '--i': i } as CSSProperties}><Plane size={104} /></i>)}<b /></span>
        </div>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.title} data-on={now === i || undefined} style={{ '--n': i } as CSSProperties}>
            <h3><button type="button" aria-current={now === i ? 'step' : undefined} onClick={() => go(i)}><span className="stand num">{i + 1}</span><span>{s.title}</span></button></h3>
            <p>{s.text}</p>
            <div className="real solid">{s.real}</div>
          </li>
        ))}
      </ol>
      <span className="taxi" aria-hidden="true"><Plane size={26} /></span>
    </div>
  )
}
