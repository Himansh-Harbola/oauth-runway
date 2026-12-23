'use client'
import { useEffect } from 'react'

/** Marks a drawing the first time it is seen, so that it draws itself then. Without scripts it simply stands there finished. */
export function Draw() {
  useEffect(() => {
    const view = new IntersectionObserver(all => { for (const e of all) if (e.isIntersecting) { e.target.classList.add('on'); view.unobserve(e.target) } }, { threshold: .25 })
    document.querySelectorAll('.ck-draw').forEach(e => view.observe(e))
    return () => view.disconnect()
  }, [])
  return null
}
