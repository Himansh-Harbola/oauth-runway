'use client'
import { useEffect } from 'react'

/** One helper for the whole site. It tells the card under the pointer where the pointer is, and lets every runway roll out when it is first seen. */
export function Motion() {
  useEffect(() => {
    const move = (e: PointerEvent) => { const card = e.target instanceof Element ? e.target.closest<HTMLElement>('.glow') : null; if (!card) return; const box = card.getBoundingClientRect(); card.style.setProperty('--mx', `${e.clientX - box.left}px`); card.style.setProperty('--my', `${e.clientY - box.top}px`) }
    addEventListener('pointermove', move, { passive: true })
    const view = new IntersectionObserver(all => { for (const e of all) if (e.isIntersecting) { e.target.classList.add('seen'); view.unobserve(e.target) } }), find = () => document.querySelectorAll('.strip:not(.seen)').forEach(s => view.observe(s))
    const news = new MutationObserver(find)
    find(); news.observe(document.body, { childList: true, subtree: true })
    return () => { removeEventListener('pointermove', move); view.disconnect(); news.disconnect() }
  }, [])
  return null
}
