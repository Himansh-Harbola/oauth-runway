'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { Logo } from '../ui/Logo.tsx'

export type Part = { id: string; label: string }

/** Stays at the top while you read: where you are, how far you are, and the main button once the header is gone. */
export function Bar({ parts, title, logo, done, total, away, children }: { parts: Part[]; title: string; logo: string | null; done: number; total: number; away: boolean; children: ReactNode }) {
  const [here, setHere] = useState<string | null>(null), ids = parts.map(p => p.id).join(' ')
  useEffect(() => {
    let asked = 0
    const look = () => {
      asked = 0
      const list = ids.split(' '), end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      setHere(end ? list.at(-1)! : list.findLast(id => (document.getElementById(id)?.getBoundingClientRect().top ?? 1e6) < 150) ?? null)
    }
    const soon = () => { asked ||= requestAnimationFrame(look) }
    look(); addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon)
    return () => { cancelAnimationFrame(asked); removeEventListener('scroll', soon); removeEventListener('resize', soon) }
  }, [ids])
  return (
    <div className="g-bar" data-away={away || undefined}>
      <div className="wrap">
        <a className="g-bar-app" href="#" tabIndex={away ? undefined : -1} aria-hidden={!away || undefined}><Logo slug={logo} name={title} side={28} /><b>{title}</b></a>
        <nav aria-label="On this page"><ul>{parts.map(p => <li key={p.id}><a href={`#${p.id}`} aria-current={here === p.id || undefined}>{p.label}</a></li>)}</ul></nav>
        {total > 0 && <a className="g-count num" href="#steps"><svg className="g-ring" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="9.5" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - (done / total) * 100} /></svg><span>{done} of {total}<span className="g-wide"> done</span></span></a>}
        {away && children}
      </div>
    </div>
  )
}
