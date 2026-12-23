'use client'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon, Plane, type IconName } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'

export type Test = { provider: string; logo: string | null; made: string; time: string; happened: string; stopped: string }
/** How long the plane of a test rolls. Times in seconds are shown as they were, longer ones are cut short. */
const roll = (time: string) => { const seconds = /^([\d.]+) seconds?$/.exec(time)?.[1]; return seconds ? Number(seconds) : /minute/.test(time) ? 3.4 : .55 }
/** The plane, cut out several times and stacked, so that it has a body. */
const Jet = () => <span className="ck-jet">{[0, 1, 2, 3, 4, 5].map(n => <i key={n} style={{ '--n': n } as CSSProperties}><Plane size={46} /></i>)}</span>

/**
 * The real tests as a small landscape: one runway for each provider, all of them ending at the same yellow line. What lies behind it is in fog,
 * because nobody has been there. Pointing at a runway or at its card lets that plane roll again.
 */
export function Tests({ tests, done, missing }: { tests: Test[]; done: string[]; missing: [string, IconName][] }) {
  const world = useRef<HTMLDivElement>(null), [at, setAt] = useState<number | null>(null), [turns, setTurns] = useState<number[]>(() => tests.map(() => 0))
  useEffect(() => {
    const el = world.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const view = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTurns(all => all.map(n => n + 1)); view.disconnect() } }, { threshold: .45 })
    view.observe(el)
    return () => view.disconnect()
  }, [])
  const point = (i: number) => { if (at !== i) { setAt(i); setTurns(all => all.map((n, k) => k === i ? n + 1 : n)) } }
  const tilt = (e: PointerEvent<HTMLDivElement>) => { const box = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--tx', String((e.clientX - box.left) / box.width * 2 - 1)); e.currentTarget.style.setProperty('--ty', String((e.clientY - box.top) / box.height * 2 - 1)) }
  const level = () => { setAt(null); world.current?.style.setProperty('--tx', '0'); world.current?.style.setProperty('--ty', '0') }
  return (
    <>
      <figure className="ck-far ck-draw">
        <figcaption><b><Icon name="check" size={18} line={2.6} />Tested</b><b><Icon name="closed" size={18} line={2.2} />Nobody has tested this part</b></figcaption>
        <div ref={world} className="ck-world" aria-hidden="true" onPointerMove={tilt} onPointerLeave={level}>
          <div className="ck-ground">
            {tests.map((t, i) => (
              <div key={t.provider} className="ck-runway" data-at={at === i || undefined} style={{ '--row': i } as CSSProperties} onPointerEnter={() => point(i)}>
                <i className="ck-green" /><i className="ck-line" /><i className="ck-bars" />
                <span className="ck-stand"><Logo slug={t.logo} name={t.provider} side={40} /></span>
                <b className="ck-clock">{t.time}</b>
                <span key={turns[i]} className={turns[i] ? 'ck-taxi ck-rolling' : 'ck-taxi'} style={{ '--roll': `${roll(t.time)}s` } as CSSProperties}><Jet /></span>
              </div>
            ))}
            {missing.map(([words, icon], i) => <span key={words} className="ck-post" style={{ '--i': i } as CSSProperties}><i><Icon name={icon} size={24} line={2.1} /></i></span>)}
          </div>
        </div>
        <span className="ck-asphalt" aria-hidden="true"><i className="ck-rolled" /><i className="ck-hold" /><i className="ck-plane"><Plane size={30} /></i></span>
        <ol>{[...done, ...missing.map(m => m[0])].map((s, i) => <li key={s} data-done={i < done.length || undefined}><span className="hidden">{i < done.length ? 'Tested: ' : 'Not tested: '}</span>{s}</li>)}</ol>
      </figure>
      <ul className="ck-tries">
        {tests.map((t, i) => (
          <li key={t.provider} className="card glow" data-at={at === i || undefined} onPointerEnter={() => point(i)} onPointerLeave={() => setAt(null)}>
            <div><Logo slug={t.logo} name={t.provider} side={46} /><div><h3>{t.provider}</h3><p>{t.made}</p></div></div>
            <p className="ck-time num"><span className="hidden">Time: </span>{t.time}</p>
            <p>{t.happened}</p>
            <p className="ck-stop"><b>We stopped</b> {t.stopped.charAt(0).toLowerCase() + t.stopped.slice(1)}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
