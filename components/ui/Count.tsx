'use client'
import { useEffect, useRef } from 'react'

/** A number that counts up when it comes into view. The final number is in the page from the start. */
export function Count({ to, digits = 0 }: { to: number; digits?: number }) {
  const place = useRef<HTMLSpanElement>(null), final = to.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  useEffect(() => {
    const el = place.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const view = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      view.disconnect()
      const start = performance.now(), step = (now: number) => { const t = Math.min(1, (now - start) / 1100), v = to * (1 - (1 - t) ** 4); el.textContent = t < 1 ? v.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : final; if (t < 1) frame = requestAnimationFrame(step) }
      frame = requestAnimationFrame(step)
    }, { threshold: .6 })
    view.observe(el)
    return () => { view.disconnect(); cancelAnimationFrame(frame); el.textContent = final }
  }, [to, digits, final])
  return <span ref={place} className="num">{final}</span>
}
