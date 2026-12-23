import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Run, RunEvent } from '@/lib/events.ts'

/** Follows a run by asking for its news, every second at first and less often later. Stops when the run has ended. A new `nudge` asks at once. */
export function useRun(opened: Run, told: RunEvent[], nudge: number) {
  const [seen, setSeen] = useState({ run: opened, events: told }), [offline, setOffline] = useState(false), last = useRef(told.at(-1)?.seq ?? 0)
  const { id, status } = seen.run, ended = status === 'done' || status === 'failed'
  useEffect(() => {
    if (ended) return
    const leave = new AbortController(), began = Date.now()
    let timer: ReturnType<typeof setTimeout>
    async function ask() {
      try {
        const reply = await fetch(`/api/runs/${id}?after=${last.current}`, { signal: AbortSignal.any([leave.signal, AbortSignal.timeout(15_000)]) })
        if (!reply.ok) throw new Error(`answered ${reply.status}`)
        const news = await reply.json() as { run: Run; events: RunEvent[] }
        last.current = news.events.at(-1)?.seq ?? last.current
        setSeen(before => ({ run: news.run, events: news.events.length ? [...before.events, ...news.events] : before.events })); setOffline(false)
      } catch { if (!leave.signal.aborted) setOffline(true) }
      if (!leave.signal.aborted) timer = setTimeout(ask, status === 'needs_site' ? 5000 : Date.now() - began > 60_000 ? 2500 : 1000)
    }
    ask()
    return () => { leave.abort(); clearTimeout(timer) }
  }, [id, status, ended, nudge])
  return { ...seen, offline }
}

/** The server's time, ticking. A visitor's clock that is wrong does not matter: how far it is off is measured once, when the page opens. */
export function useNow(served: number, ticking: boolean): number {
  const [now, setNow] = useState(served), ahead = useRef<number | null>(null)
  useEffect(() => {
    const off = ahead.current ??= Date.now() - served, tick = () => setNow(Date.now() - off)
    if (!ticking) return
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [served, ticking])
  return now
}

const clock = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

/** Asks the server to start something. The reply is an address, or a sentence that says why not. */
export async function send(path: string, body: Record<string, string>): Promise<{ id: string; url: string } | { problem: string }> {
  try {
    const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), reply = await response.json()
    if (response.ok) return reply
    return { problem: response.status === 429 ? `This demo limits how many investigations it runs. ${reply.retryAt ? `Try again at ${clock(reply.retryAt)}. ` : ''}Library guides are always available.`
      : response.status === 503 ? 'Live investigation is paused on this deployment. Library guides and the instant answer still work.' : reply.title ?? 'That did not work. Try again in a minute.' }
  } catch { return { problem: 'We could not reach our own server. Check your connection and try again.' } }
}

/**
 * News comes twenty pieces at a time and then none for a minute. Played one after another, each can be read.
 * What was there when the page opened is not played again. `hold` waits while somebody reads. Answers with the number of the last piece that was played.
 */
export function usePlayed(news: { seq: number; kind: string }[], hold: boolean, going: boolean): [number, () => void] {
  const last = news.at(-1)?.seq ?? 0, [played, setPlayed] = useState(last)
  const next = news.find(n => n.seq > played), left = news.length - news.findIndex(n => n.seq > played)
  useEffect(() => {
    // A second pass begins with an empty list. When the run is over, everything is shown.
    if (!next) { if (played > last) setPlayed(last); return }
    if (!going || matchMedia('(prefers-reduced-motion: reduce)').matches) { setPlayed(last); return }
    if (hold) return
    const timer = setTimeout(() => setPlayed(next.seq), next.kind === 'fact' ? Math.max(420, Math.min(1700, 45_000 / left)) : 420)
    return () => clearTimeout(timer)
  }, [next?.seq, played, last, hold, going])
  return [played, () => setPlayed(last)]
}

/** Is this part of the page scrolled out of sight? */
export function useAway(part: RefObject<HTMLElement | null>): boolean {
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!part.current) return
    const watch = new IntersectionObserver(([seen]) => setAway(!seen.isIntersecting && seen.boundingClientRect.top < 0))
    watch.observe(part.current)
    return () => watch.disconnect()
  }, [part])
  return away
}
