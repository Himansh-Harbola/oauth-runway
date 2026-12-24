'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Answer } from '@/lib/answer.ts'
import { Airfield } from '../ui/Airfield.tsx'
import { Icon } from '../ui/Icon.tsx'
import { nearest } from '../ui/scale.ts'
import { Logo } from '../ui/Logo.tsx'
import { Legend, Panel, rowsOf } from './Panel.tsx'

type Found = Answer & { names?: { name: string; logo: string; ready: boolean }[] }
/** An answer to a press that starts nothing has to be seen, also by someone with a mouse. */
const flash = (list: Iterable<Element>) => { for (const el of list) el.animate([{ outline: '3px solid #ffc92e', outlineOffset: '-3px' }, { outline: '3px solid #ffc92e', outlineOffset: '-3px', offset: .5 }, { outline: '3px solid #ffc92e00', outlineOffset: '-3px' }], 1800) }
const clock = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
/** Perhaps half a name, such as "goo", while apps that begin with it stand below. The first press asks whether one of them is meant, the next one investigates. */
const half = (a: Found | null) => a?.kind === 'unknown' && !a.site && !!a.names?.length
const ask = (q: string, signal?: AbortSignal) => fetch(`/api/lookup?q=${encodeURIComponent(q.slice(0, 400))}`, { signal }).then(r => r.json()) as Promise<Found>

/** One box for a name or a website. The answer appears while you type; Enter does what the yellow button says. */
export function Finder({ start = null, tries = [] }: { start?: Answer | null; tries?: { name: string; logo: string | null }[] }) {
  const router = useRouter(), panel = useRef<HTMLDivElement>(null), fits = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null), [flat, setFlat] = useState(false), [point, setPoint] = useState<number | null>(null), [hot, setHot] = useState<number | null>(null)
  const [text, setText] = useState(''), [found, setFound] = useState<{ q: string; answer: Found } | null>(null)
  const [asked, setAsked] = useState({ q: '', at: 0 }), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null)
  const q = text.trim(), answer = found?.q === q ? found.answer : null
  // While the next answer is on its way the last one stays, so nothing jumps.
  const last = q ? answer ?? found?.answer ?? null : null, shown = last && half(last) ? { ...last, text: `Did you mean one of the apps above? If not, an agent can investigate ${last.app} from its own pages.` } : last ?? start
  // While you type, the examples give way to the apps whose names fit. When you press an example, all of them stay.
  const own = tries.some(t => t.name.toLowerCase() === q.toLowerCase()), names = q && !own ? found?.answer.names ?? [] : [], chips = names.length ? names : tries.map(t => ({ ...t, ready: false }))
  // The rows of the answer and the runways of the picture are one list, so they can never tell two stories.
  const lines = shown?.guide?.lines ?? shown?.known, lanes = useMemo(() => rowsOf(lines ?? []), [lines])

  useEffect(() => {
    if (!q) return
    const stop = new AbortController(), timer = setTimeout(() => { ask(q, stop.signal).then(a => setFound({ q, answer: a }), () => {}) }, 120)
    return () => { clearTimeout(timer); stop.abort() }
  }, [q])

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) || (e.key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); box.current?.focus(); box.current?.select() } }
    const pick = (e: Event) => { setText((e as CustomEvent<string>).detail); setProblem(null); scrollTo({ top: 0, behavior: 'smooth' }); box.current?.focus({ preventScroll: true }) }
    addEventListener('keydown', key); addEventListener('pick-app', pick)
    return () => { removeEventListener('keydown', key); removeEventListener('pick-app', pick) }
  }, [])

  async function investigate(query: string) {
    setBusy(true); setProblem(null)
    try {
      const response = await fetch('/api/runs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }), reply = await response.json()
      if (response.ok) return router.push(reply.url + (reply.joined ? '?joined=1' : ''))
      setProblem(response.status === 429 ? `This demo limits how many investigations it runs. ${reply.retryAt ? `Try again at ${clock(reply.retryAt)}. ` : ''}The guides below are always available.`
        : response.status === 503 ? 'Live investigation is paused on this deployment. The guides and the instant answer still work.' : reply.title ?? 'That did not work. Check the name or paste the website.')
    } catch { setProblem('We could not reach our own server. Check your connection and try again.') }
    setBusy(false)
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!q || busy) return
    const now = answer ?? await ask(q).catch(() => null)
    if (!now) return setProblem('We could not reach our own server. Check your connection and try again.')
    setFound({ q, answer: now })
    if (now.guide) router.push(now.guide.href)
    else if (half(now) && asked.q !== q) { setAsked({ q, at: event.timeStamp }); flash(fits.current?.querySelectorAll('button') ?? []) }
    // The second half of a double click is no answer to the question.
    else if (half(now) && event.timeStamp - asked.at < 600) return
    else if (now.kind !== 'suggest' && now.run) investigate(now.run.query)
    else setTimeout(() => { const first = panel.current?.querySelector('button'); if (first) { first.focus(); flash([first]) } })
  }

  return (
    <div className="finder">
      <form className="ask" role="search" onSubmit={submit}>
        <Icon name="search" size={24} line={2.2} />
        <input ref={box} value={text} onChange={e => { setText(e.target.value); setProblem(null) }} name="app" type="text" aria-label="App name or website" placeholder="App name or website" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" />
        <kbd aria-hidden="true">/</kbd>
        <button className="btn main" disabled={busy}>{busy ? 'Starting' : answer?.guide ? 'Open guide' : answer?.run && answer.kind !== 'suggest' && (!half(answer) || asked.q === q) ? 'Investigate' : 'Look up'}</button>
      </form>
      {chips.length > 0 && (
        <div ref={fits} className="tries" role="group" aria-label={names.length ? 'Apps with this name' : 'Examples'}>
          {chips.map(t => <button key={t.name} type="button" aria-pressed={q.toLowerCase() === t.name.toLowerCase()} onClick={() => { setText(t.name); setProblem(null) }}><Logo slug={t.logo} name={t.name} side={26} />{t.name}{t.ready && <i title="A guide is ready" />}</button>)}
        </div>
      )}
      <div className="both" data-flat={flat || undefined}>
        <div ref={panel} className="say" aria-live={point === null ? 'polite' : 'off'} aria-busy={!!q && !answer}>
          {shown && <Panel answer={shown} lanes={lanes} example={shown === start} point={point} setPoint={setPoint} hot={hot} setHot={setHot} busy={busy} problem={problem} pick={setText} investigate={investigate} />}
        </div>
        {!flat && <Legend lanes={lanes} />}
        <Airfield lanes={lanes} logo={shown?.logo ?? null} step={point === null ? null : nearest(point)} links={lanes.map(() => shown?.guide?.href ?? null)} beside={panel} hot={hot} setHot={setHot} onReady={works => setFlat(!works)} />
      </div>
    </div>
  )
}
