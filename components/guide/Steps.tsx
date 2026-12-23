'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { lowerStart, routeFor } from '@/lib/pick.ts'
import type { Audience, Owner } from '@/lib/schema.ts'
import type { GuideView, RouteView, StepView } from '@/lib/view.ts'
import { Icon, Plane, type IconName } from '../ui/Icon.tsx'
import { Cited } from './Cited.tsx'
import { Value } from './Copy.tsx'
import { fly } from './fly.ts'
import { lively } from './tilt.ts'
import { after, longDay, type Progress } from './progress.ts'

const LEGS: Record<Audience, string> = { me: 'Set up', pilot: 'Let your first customers connect', everyone: 'Open it to anyone' }
const CONNECT: Record<Audience, string> = { me: 'you can connect', pilot: 'first customers can connect', everyone: 'any customer can connect' }
const ACTS: Record<Owner, { icon: IconName; tone: string; words: (app: string) => string }> = {
  you: { icon: 'you', tone: 'go', words: () => 'You' }, agent: { icon: 'agent', tone: 'agent', words: () => 'Your agent' }, agent_prepares: { icon: 'agent', tone: 'agent', words: () => 'Your agent prepares, you finish' },
  provider: { icon: 'wait', tone: 'hold', words: app => app }, customer: { icon: 'building', tone: '', words: () => 'Your customer' },
}
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** The published figures that belong to this very step. A figure that no step names is not guessed here. */
const waitOf = (s: StepView, route: RouteView | null) => s.owner !== 'provider' ? [] : route?.wait.stages.filter(w => s.proof.includes(w.proof)) ?? []

function Submitted({ app, route, sent, setSent }: { app: string; route: RouteView | null; sent: string | null; setSent: (day: string | null) => void }) {
  const stages = route?.wait.stages.filter(s => s.most !== null) ?? []
  let from = sent ? new Date(sent + 'T12:00:00') : null
  const dates = from ? stages.map(s => { from = after(from!, s.most!, s.unit); return { words: s.words, by: from } }) : []
  return (
    <div className="g-sent no-print">
      <label>When did you submit? <input className="field" type="date" value={sent ?? ''} onChange={e => setSent(e.target.value || null)} /></label>
      <div aria-live="polite">
        {dates.length > 0 && <ul>{dates.map((d, n) => <li key={n}>{n ? 'Then ' : `${app} says `}{d.words}: by <b>{longDay(d.by)}</b>.</li>)}<li className="tiny soft">Weekdays are counted, public holidays are not. {app} can take longer.</li></ul>}
        {sent && !dates.length && <p className="small soft">{app} publishes no firm time, so we cannot give you a date.</p>}
      </div>
    </div>
  )
}

export function Steps({ view, steps, route, progress, save, children }: { view: GuideView; steps: StepView[]; route: RouteView | null; progress: Progress; save: (next: Progress) => void; children: ReactNode }) {
  const [turned, turn] = useState<Record<string, boolean>>({}), [all, setAll] = useState(false)
  const left = steps.filter(s => !progress.done.includes(s.key)), next = left[0]?.key, count = steps.length - left.length
  /** The first step that happens on the provider's own page for apps. */
  const inConsole = steps.find(s => (s.kind === 'console_form' || s.kind === 'api_create') && !s.ours)?.key
  const handIn = steps.findIndex(s => s.kind === 'submit_review'), asksDay = handIn < 0 ? undefined : (steps.slice(handIn).find(s => s.kind === 'provider_review') ?? steps[handIn]).key
  const legs = (['me', 'pilot', 'everyone'] as const).map(who => ({ who, steps: steps.filter(s => s.who === who) })).filter(l => l.steps.length)
  const road = useRef<HTMLDivElement>(null)
  /** The plane stands where you are, and the line behind it is green. It follows while a step opens or closes. */
  useEffect(() => {
    const el = road.current
    if (!el) return
    const place = () => { const now = el.querySelector('[data-now]') ?? el.querySelector('.g-end'); if (now) el.style.setProperty('--at', `${Math.round(now.getBoundingClientRect().top - el.getBoundingClientRect().top + (now.matches('.g-end') ? 0 : 58))}px`) }
    const watch = new ResizeObserver(place)
    place(); watch.observe(el)
    return () => watch.disconnect()
  }, [next])
  async function mark(key: string, on: boolean, from: Element) {
    const card = from.closest('.g-step')?.querySelector('details[open]')
    // The finished step folds away like a flap on a departure board, then the next one drops down.
    if (on && card && lively()) await card.animate([{ transform: 'perspective(1500px) rotateX(0)' }, { transform: 'perspective(1500px) rotateX(-84deg)', opacity: .3 }], { duration: 240, easing: 'cubic-bezier(.5, 0, .9, .5)' }).finished.catch(() => null)
    const done = on ? [...progress.done, key] : progress.done.filter(k => k !== key), leg = legs.find(l => l.steps.some(s => s.key === key))
    save({ ...progress, done }); turn({ ...turned, [key]: false })
    // A finished leg is worth a take-off.
    if (on && leg?.steps.every(s => done.includes(s.key))) fly(document.getElementById(`leg-${leg.who}`))
  }
  const unclear = (who: Audience) => routeFor(view, who, route?.variant ?? null)?.level === 'unclear', last = legs.at(-1)?.who
  const tally = (Object.keys(ACTS) as Owner[]).map(o => ({ o, n: steps.filter(s => s.owner === o).length })).filter(t => t.n)
  return (
    <section id="steps" className="g-part" aria-labelledby="steps-title">
      <div className="g-top">
        <h2 id="steps-title">{steps.length === 1 ? 'One step' : `${steps.length} steps, in order`}</h2>
        <p className="num">{count} done, kept in this browser. <button type="button" className="link no-print" onClick={() => { setAll(!all); turn({}) }}>{all ? 'Close all' : 'Open all'}</button></p>
      </div>
      <ul className="g-tally" aria-label="Who acts">{tally.map(({ o, n }) => <li key={o} data-owner={o}><Node owner={o} /><span><b className="num">{n}</b> {ACTS[o].words(view.name)}</span></li>)}</ul>
      <div className="g-cols">
        <div className="g-route" ref={road} data-moved={Object.keys(turned).length > 0 || undefined}>
          <i className="g-fill" aria-hidden="true" />{left.length > 0 && <span className="g-plane" aria-hidden="true"><Plane size={24} /></span>}
          {legs.map(leg => (
            <div key={leg.who} className="g-leg">
              <h3><span id={`leg-${leg.who}`} className="sign g-post" data-done={leg.steps.every(s => progress.done.includes(s.key)) || undefined}>{LEGS[leg.who]}{leg.steps.every(s => progress.done.includes(s.key)) && <Icon name="check" size={19} line={3} />}</span></h3>
              {unclear(leg.who) && <p className="g-unsure">We could not confirm that {CONNECT[leg.who]} this way. Ask {view.name} before you promise a date.</p>}
              <ol>
                {leg.steps.map(s => {
                  const done = progress.done.includes(s.key), now = s.key === next, open = turned[s.key] ?? (all || now), act = ACTS[s.owner], waits = waitOf(s, route)
                  return (
                    <li key={s.key} className="g-step" data-owner={s.owner} data-done={done || undefined} data-now={now || undefined} data-open={open || undefined}>
                      <label className="g-node" data-owner={s.owner} data-done={done || undefined} title={done ? 'Mark as not done' : 'Mark as done'}><input type="checkbox" checked={done} onChange={e => mark(s.key, e.target.checked, e.target)} aria-label={`Done: ${s.title}`} /><Icon name={act.icon} size={21} line={2.1} /><span className="g-check"><Icon name="check" size={24} line={3} /></span>{s.owner === 'agent_prepares' && !done && <i><Icon name="you" size={12} line={3.2} /></i>}</label>
                      <details open={open} className={now ? 'g-tilt' : undefined} data-tilt="1.6">
                        <summary onClick={e => { e.preventDefault(); turn({ ...turned, [s.key]: !open }) }}>
                          <span className="g-by" data-tone={act.tone}>{now && <b className="g-now">{count ? 'Do this next' : 'Do this first'}</b>}<span>{act.words(view.name)}{s.reason ? `: ${s.reason}` : ''}{waits.length > 0 && `, ${waits.map(w => w.words).join(', then ')}`}</span></span>
                          <h4><span className="num" aria-hidden="true">{steps.indexOf(s) + 1}</span>{s.title}</h4>
                          <Icon name="down" size={20} />
                        </summary>
                        <div className="g-body">
                          {s.relief && <p className="g-relief"><Icon name="check" size={20} line={2.4} /><span>{s.relief}</span></p>}
                          {waits.map(w => <p key={w.proof} className="g-wait"><i className="is-wait" aria-hidden="true" /><span><b>{upper(w.words)}</b> is the time {view.name} publishes for this.</span></p>)}
                          <Cited ids={s.proof}>{s.detail}</Cited>
                          {s.copy.map(c => <Value key={c.label} {...c} />)}
                          {s.also.length > 0 && <div className="g-also"><p><b>{view.name} also asks for this, and no step covers it:</b></p><ul className="g-lines">{s.also.map(l => <li key={l.text}><Cited ids={l.proof}>{l.text}</Cited></li>)}</ul></div>}
                          {(s.links.length > 0 || s.key === inConsole) && (
                            <ul className="g-links">
                              {view.madeAt && s.key === inConsole && <li>The place: <a href={view.madeAt.url} target="_blank" rel="noreferrer">{view.madeAt.words}</a></li>}
                              {view.consoleGuide && s.key === inConsole && <li>Need every click? <a href={view.consoleGuide} target="_blank" rel="noreferrer">Composio&apos;s guide has the screens</a>. This page covers what it leaves out.</li>}
                              {s.links.map(l => <li key={l.href}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>)}
                            </ul>
                          )}
                          {s.key === asksDay && <Submitted app={view.name} route={route} sent={progress.sent} setSent={sent => save({ ...progress, sent })} />}
                          <div className="g-finish">
                            {s.doneWhen && <p><b>Done when:</b> {lowerStart(s.doneWhen)}</p>}
                            {!done && <button type="button" className="btn no-print" onClick={e => mark(s.key, true, e.currentTarget)}><Icon name="check" line={2.4} />{now && left.length > 1 ? 'Done, next step' : 'Mark as done'}</button>}
                          </div>
                        </div>
                      </details>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
          {route && last && !route.stopped && !unclear(route.who) && <p className="g-end" data-reached={!left.length || undefined}><span><Plane size={24} /></span><b>{route.level === 'gated' ? `If ${view.name} lets you in, ${CONNECT[route.who]}` : upper(CONNECT[route.who])}</b></p>}
        </div>
        <aside className="g-side">{children}</aside>
      </div>
    </section>
  )
}

const Node = ({ owner }: { owner: Owner }) => <span className="g-node small" data-owner={owner} aria-hidden="true"><Icon name={ACTS[owner].icon} size={16} line={2.2} />{owner === 'agent_prepares' && <i><Icon name="you" size={9} line={3.4} /></i>}</span>
