'use client'
import { useLayoutEffect, useSyncExternalStore } from 'react'
import { SKIES, skyNow } from './look.ts'

const listeners = new Set<() => void>()
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

/** Four times of day. The new sky opens as a circle from the button. On a phone only the present one shows, and a tap goes to the next. */
export function ThemeSwitch() {
  const now = useSyncExternalStore(listen, () => document.documentElement.dataset.sky ?? null, () => null)
  useLayoutEffect(() => { const root = document.documentElement; if (!root.dataset.sky) { root.dataset.sky = skyNow(); listeners.forEach(f => f()) } }, [])
  function turn(name: string, at: DOMRect) {
    const root = document.documentElement, next = name === root.dataset.sky ? SKIES[(SKIES.indexOf(name as 'day') + 1) % 4] : name
    const change = () => { root.dataset.sky = next; try { localStorage.setItem('sky', next) } catch { /* The choice then lasts for this page only. */ } listeners.forEach(f => f()) }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
    root.classList.add('turning')
    const x = at.x + at.width / 2, y = at.y + at.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), move = document.startViewTransition(change)
    move.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.5, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {})
    move.finished.finally(() => root.classList.remove('turning'))
  }
  return (
    <div className="skies" role="group" aria-label="Time of day: the colours of this site">
      {SKIES.map(name => { const label = name[0].toUpperCase() + name.slice(1); return <button key={name} type="button" value={name} aria-label={label} title={label} aria-pressed={now === name} onClick={e => turn(name, e.currentTarget.getBoundingClientRect())} /> })}
    </div>
  )
}
