import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { StageName } from '@/lib/events.ts'
import { Icon, Plane } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { HostLogo, words } from './Facts.tsx'
import { hostOf, pageKey, type News, type Stop, type Story } from './story.ts'

/** 84 seconds as 1:24. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
export const spell = (seconds: number) => seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ''}`

/** A number that rolls to its new value instead of jumping there. */
export function Rolling({ to }: { to: number }) {
  const [now, setNow] = useState(to), from = useRef(to)
  useEffect(() => {
    if (from.current === to) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = to; setNow(to); return }
    const start = performance.now(), a = from.current; let frame = 0
    const step = (t: number) => { const k = Math.min(1, (t - start) / 900), v = Math.round(a + (to - a) * (1 - (1 - k) ** 3)); from.current = v; setNow(v); if (k < 1) frame = requestAnimationFrame(step) }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <>{now.toLocaleString('en')}</>
}

/** A stage in a word or two, for its light. */
const SHORT: Partial<Record<StageName, string>> = { identify: 'Right company', discover: 'Its pages', read: 'Reading', extract: 'Facts and quotes', gap: 'Second look', judge: 'Challenge', write: 'Writing', compute: 'Adding up' }

const EVERY = 10, SLICES = [0, 1, 2, 3, 4, 5, 6]
/**
 * The time a run has, as a runway in perspective. The blue part is behind us, the plane is now, and the red lights at the end are the latest
 * moment a run may take. A lamp stands for ten seconds. Where a stage began, its sign stands up.
 */
export function Runway({ stops, start, seconds, limit, end, phase }: { stops: Stop[]; start: string; seconds: number; limit: number; end: string; phase: Story['phase'] }) {
  const at = (s: number) => Math.max(0, Math.min(100, s / limit * 100)), here = phase === 'ready' ? 100 : at(seconds), from = Date.parse(start)
  const begun = stops.filter(s => s.began).map(s => ({ stage: s.stage, title: SHORT[s.stage] ?? s.title, state: s.state, at: at((Date.parse(s.began!) - from) / 1000) }))
  // The first stages take a second each. Of signs that would stand in front of each other, the latest one stays.
  const signs = begun.filter((s, i) => (begun[i + 1]?.at ?? 100) - s.at > 11 || (i === begun.length - 1 && s.at < 86))
  const minutes = Array.from({ length: Math.floor(limit / 60) }, (_, m) => (m + 1) * 60).filter(m => m < limit - 20), lamps = Array.from({ length: Math.round(limit / EVERY) + 1 }, (_, i) => i * EVERY)
  return (
    <div className="live-scene" data-phase={phase} style={{ '--here': `${here.toFixed(2)}%` } as React.CSSProperties} aria-hidden="true">
      <div className="live-slab">
        <i className="live-front" />
        <div className="live-tar">
          <i className="live-roll" />
          {begun.slice(1).map(s => <i key={s.stage} className="live-seam" style={{ left: `${s.at.toFixed(2)}%` }} />)}
          <i className="live-paint" />
          {minutes.map(m => <span key={m} className="live-minute num" data-past={seconds >= m || undefined} style={{ left: `${at(m).toFixed(2)}%` }}>{clock(m)}</span>)}
        </div>
        {(['far', 'near'] as const).map(side => <div key={side} className={`live-row-${side}`}>{lamps.map(l => <i key={l} className="live-post" data-lit={at(l) <= here || undefined} data-end={l >= limit || undefined} style={{ left: `${at(l).toFixed(2)}%` }} />)}</div>)}
        <div className="live-signs">
          {signs.map(s => <span key={s.stage} data-state={s.state} style={{ left: `${s.at.toFixed(2)}%` }}><b>{s.title}</b></span>)}
          <span className="live-last"><b className="num">{end}</b></span>
        </div>
        <div className="live-taxi"><i className="live-shade" /><div className="live-jet">{SLICES.map(z => <i key={z} style={{ transform: `translateZ(${z * 1.7}px)` }}><Plane size={70} /></i>)}</div></div>
      </div>
    </div>
  )
}

const LAMP: Record<Stop['state'], 'check' | 'cross' | null> = { done: 'check', failed: 'cross', now: null, later: null, skipped: null }
export const Lamp = ({ state }: { state: Stop['state'] }) => <i className="live-lamp" data-state={state}>{LAMP[state] && <Icon name={LAMP[state]!} size={13} line={3.4} />}</i>

/** The stages as lights: dim, lit, done. The log below says the same in words, so this row is for the eye only. */
export const Lights = ({ stops }: { stops: Stop[] }) => (
  <ol className="live-lights" aria-hidden="true">
    {stops.map(s => <li key={s.stage} data-state={s.state}><Lamp state={s.state} /><span>{SHORT[s.stage] ?? s.title}</span></li>)}
  </ol>
)

/** From what search found to what is left: each number is smaller, and harder to get. */
export const Funnel = ({ s, thinks }: { s: Story; thinks: boolean }) => (
  <dl className="live-funnel">
    <div><dt>results</dt><dd className="num"><Rolling to={s.results} /></dd></div>
    <div data-tone="agent"><dt>pages read</dt><dd className="num"><Rolling to={s.pages} /></dd></div>
    {thinks && <><div data-tone="go"><dt>facts kept</dt><dd className="num"><Rolling to={s.facts} /></dd></div>
    <div data-tone="stop"><dt><a href="#out">thrown out</a></dt><dd className="num"><Rolling to={s.thrown} /></dd></div></>}
  </dl>
)

/** Where something stands on the radar. Each step turns by the golden angle and changes the distance, so that nothing lies on top of something else. */
const place = (i: number, near: number, far: number, out: number) => { const a = i * 2.39996 + .5, r = near + (far - near) * out; return { x: 50 + Math.cos(a) * r * 50, y: 50 + Math.sin(a) * r * 50 } }

/**
 * What the agent has in sight. Every search result is a faint echo, every page it opened a logo: the provider's own pages near the middle,
 * other sites further out. A page that gave facts carries their number. The beam turns while the agent works.
 */
export function Radar({ s, played, name, logo }: { s: Story; played: number; name: string; logo: string | null }) {
  const pages = s.opened.filter(p => p.seq <= played), own = (host: string) => !!s.site && (host === s.site || host.endsWith(`.${s.site}`))
  return (
    <div className="live-radar" data-on={s.phase === 'working' || undefined} data-phase={s.phase} aria-hidden="true">
      <i className="live-rim" /><i className="live-disc" /><i className="live-beam" />
      <svg viewBox="0 0 100 100">{Array.from({ length: Math.min(160, s.results) }, (_, i) => { const p = place(i, .2, .96, (i * 7 + 3) % 10 / 10); return <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r=".62" style={{ animationDelay: `${i % 10 * 70}ms` }} /> })}</svg>
      <span className="live-hub"><Logo slug={logo} name={name} side={54} /></span>
      {pages.slice(0, 22).map((p, i) => {
        const host = hostOf(p.url), mine = own(host), at = place(i, mine ? .4 : .76, mine ? .72 : .9, i * 3 % 7 / 6), facts = s.factsOn.get(pageKey(p.url)) ?? 0
        return <span key={p.seq} className="live-blip" data-bad={!p.ok || undefined} data-found={facts > 0 || undefined} style={{ left: `${at.x.toFixed(1)}%`, top: `${at.y.toFixed(1)}%` }}><HostLogo host={host} site={s.site} logo={logo} side={30} />{facts > 0 && <b className="num">{facts}</b>}</span>
      })}
    </div>
  )
}

const ICON = { site: 'globe', search: 'search', page: 'page', fact: 'quote', out: 'cross', probe: 'shield', model: 'agent' } as const
/**
 * The last pieces of news as a deck of cards: a new one flies in, the older ones step back. The log and the list of facts hold all of it, so
 * only the note is read out: it lies on top when there is no news or no connection.
 */
export function Deck({ news, played, site, logo, note, lost }: { news: News[]; played: number; site: string | null; logo: string | null; note: ReactNode; lost: boolean }) {
  const opened = useRef(news.at(-1)?.seq ?? 0), cards = news.filter(n => n.seq <= played).slice(note ? -2 : -3), last = cards.length - (note ? 0 : 1)
  return (
    <div className="live-deck">
      {!cards.length && !note && <div className="live-paper" data-depth="0" data-kind="search" aria-hidden="true"><p><Icon name="search" size={18} />Taking off</p><q>Looking up the website</q></div>}
      {cards.map((n, i) => (
        <div key={n.seq} className={n.seq > opened.current ? 'live-paper live-fly' : 'live-paper'} data-kind={n.kind} data-bad={n.bad || undefined} data-depth={last - i} aria-hidden="true">
          <p>{n.host ? <HostLogo host={n.host} site={site} logo={logo} side={22} /> : <Icon name={ICON[n.kind]} size={18} />}{n.host && n.kind !== 'site' && <b>{n.host}</b>}<span>{n.about}</span></p>
          <q>{n.kind === 'fact' ? `“${words(n.text)}”` : n.text}</q>
          {n.kind === 'out' && <i className="live-stamp">Thrown out</i>}
        </div>
      ))}
      {note && <div className="live-paper live-note" data-depth="0" data-tone={lost ? 'hold' : undefined}><Icon name={lost ? 'alert' : 'clock'} size={24} /><span>{note}</span></div>}
    </div>
  )
}
