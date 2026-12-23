import { useEffect } from 'react'

/** Things with the class g-tilt lean towards the pointer by a few degrees, as if they lay loose on the page. */
export function useTilt() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let last: HTMLElement | null = null
    const rest = () => { last?.style.removeProperty('--rx'); last?.style.removeProperty('--ry'); last = null }
    const move = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>('.g-tilt') : null
      if (el !== last) rest()
      if (!el) return
      const box = el.getBoundingClientRect(), most = Number(el.dataset.tilt ?? 2)
      last = el
      el.style.setProperty('--rx', `${((.5 - (e.clientY - box.top) / box.height) * 2 * most).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - .5) * 2 * most).toFixed(2)}deg`)
    }
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', rest)
    return () => { rest(); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', rest) }
  }, [])
}
/** True if things may move. */
export const lively = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
