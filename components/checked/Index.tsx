'use client'
import { useEffect, useRef, useState } from 'react'
import { Plane } from '../ui/Icon.tsx'

/** The parts of the page. A plane stands beside the one that is being read; on a phone the row moves along instead. */
export function Index({ parts }: { parts: [id: string, words: string][] }) {
  const [now, setNow] = useState(parts[0][0]), [at, setAt] = useState<number | null>(null), list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const places = parts.flatMap(([id]) => document.getElementById(id) ?? [])
    const look = () => { const passed = places.filter(p => p.getBoundingClientRect().top < innerHeight * .34); setNow((innerHeight + scrollY > document.documentElement.scrollHeight - 40 ? places.at(-1) : passed.at(-1) ?? places[0])?.id ?? '') }
    look(); addEventListener('scroll', look, { passive: true }); addEventListener('resize', look)
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look) }
  }, [parts])
  useEffect(() => {
    const ul = list.current, item = ul?.querySelector<HTMLElement>('[aria-current]')
    if (!ul || !item) return
    setAt(item.offsetTop + item.offsetHeight / 2)
    if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: item.offsetLeft - 20 })
  }, [now])
  return (
    <nav className="ck-index" aria-label="Parts of this page">
      <ul ref={list}>{parts.map(([id, words]) => <li key={id}><a href={`#${id}`} aria-current={now === id ? 'true' : undefined}>{words}</a></li>)}</ul>
      {at !== null && <span className="ck-here" style={{ translate: `0 ${at}px` }} aria-hidden="true"><Plane size={22} /></span>}
    </nav>
  )
}
