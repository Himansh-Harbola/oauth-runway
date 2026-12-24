'use client'
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react'
import './lower.css'

type App = { name: string; logo: string | null }
/** The search box at the top listens to this and looks the app up. */
const pick = (name: string) => { dispatchEvent(new CustomEvent('pick-app', { detail: name })); scrollTo({ top: 0 }) }

/** As `Logo`, but the picture waits until the wall is near. So many pictures at once would hold up the rest of the page. */
const Sign = ({ logo, name }: App) => <span className="logo" style={{ '--side': '46px' } as CSSProperties} aria-hidden="true">{logo ? <img src={`/api/logo/${logo}`} alt="" width={46} height={46} loading="lazy" decoding="async" fetchPriority="low" /> : <b>{name.charAt(0)}</b>}</span>

/** A wall of signs in space: two rows that drift past each other. They stop under the pointer, at the keyboard, and at the button. */
export function Wall({ apps, total }: { apps: App[]; total: string }) {
  const hall = useRef<HTMLDivElement>(null), runs = useRef<Animation[]>([]), over = useRef(false), [stopped, setStopped] = useState(false)
  const rows = [apps.filter((_, i) => i % 2 === 0), apps.filter((_, i) => i % 2 === 1)]
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    runs.current = [...hall.current!.querySelectorAll<HTMLElement>('.belt')].map((belt, i) => { const long = (belt.firstElementChild as HTMLElement).offsetWidth; return belt.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-long}px)` }], { duration: long * 34, iterations: Infinity, direction: i ? 'reverse' : 'normal' }) })
    return () => runs.current.forEach(r => r.cancel())
  }, [apps])
  const run = (on: boolean) => runs.current.forEach(r => on ? r.play() : r.pause())
  const hold = (on: boolean) => { over.current = on; run(!on && !stopped) }
  /** The keyboard goes from sign to sign, so the wall brings the next one to the middle. */
  function bring(e: FocusEvent<HTMLElement>) {
    hold(true)
    const tile = e.target.closest<HTMLElement>('li'), belt = e.target.closest<HTMLElement>('.belt'), anim = belt && runs.current[[...hall.current!.querySelectorAll('.belt')].indexOf(belt)]
    if (!tile || !belt || !anim || !e.target.matches(':focus-visible')) return
    const long = (belt.firstElementChild as HTMLElement).offsetWidth, middle = hall.current!.offsetWidth / 2 - belt.offsetLeft - (belt.offsetParent as HTMLElement).offsetLeft, back = (((tile.offsetLeft + tile.offsetWidth / 2 - middle) % long) + long) % long
    anim.currentTime = (anim.effect!.getTiming().direction === 'reverse' ? 1 - back / long : back / long) * long * 34
  }
  return (
    <section className="wall" aria-labelledby="wall-title">
      <div className="top">
        <h2 id="wall-title">How {total} apps connect, from Composio&apos;s catalog</h2>
        <p className="soft">Here are {apps.length} of them. Press one to look it up. An agent can investigate any of them live.</p>
        <button type="button" className="btn quiet" aria-pressed={stopped} onClick={() => { setStopped(!stopped); run(stopped) }}>{stopped ? 'Move the wall' : 'Stop the wall'}</button>
      </div>
      <div ref={hall} className="hall" onPointerEnter={() => hold(true)} onPointerLeave={() => hold(false)} onFocus={bring} onBlur={() => hold(false)}>
        <div className="face">
          {rows.map((row, i) => (
            <div key={i} className="belt">
              {[false, true].map(again => <ul key={String(again)} inert={again} aria-hidden={again || undefined}>{row.map(a => <li key={a.name}><button type="button" className="plate" onClick={() => pick(a.name)}><Sign logo={a.logo} name={a.name} />{a.name}</button></li>)}</ul>)}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
