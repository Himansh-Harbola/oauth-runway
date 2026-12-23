'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Answer } from '@/lib/answer.ts'
import type { Run, RunEvent, StageName } from '@/lib/events.ts'
import type { Question } from '@/lib/schema.ts'
import { Nav } from '../Nav.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { Sky } from '../ui/Sky.tsx'
import { Facts, labelOf, Outs } from './Facts.tsx'
import { Goals } from './Goals.tsx'
import { Log } from './Log.tsx'
import { Problem, SiteForm, useTry } from './SiteForm.tsx'
import { many, story, type Stop, type Story } from './story.ts'
import { clock, Deck, Funnel, Lights, Radar, Runway, spell } from './Tower.tsx'
import { send, useAway, useNow, usePlayed, useRun } from './useRun.ts'
import './live.css'

const READY: Record<NonNullable<Story['result']>, string> = { library: 'Cleared: the guide is ready', live: 'Cleared: the guide is ready', recorded: 'Cleared: the guide is ready', partial: 'A partial guide is ready', rules_only: 'The findings are ready', not_found: 'The answer is ready' }
const ASKS: Record<NonNullable<Story['asks']>['reason'], (name: string) => { title: string; text: string }> = {
  ambiguous: name => ({ title: `Which ${name} do you mean?`, text: 'More than one company uses this name. Nothing is researched until you choose.' }),
  one_hint: () => ({ title: 'We are not sure which product you mean', text: 'Nothing is researched until we know its website.' }),
  search_failed: name => ({ title: 'Search did not answer', text: `So we could not look up the website of ${name}. That is a failed search, not a finding. Paste the website and the work goes on.` }),
}
/** What the agent does now, as the headline of the page. */
const NOW: Record<StageName, (name: string) => string> = {
  identify: name => `Finding the right ${name}`, discover: name => `Finding ${name}${/s$/i.test(name) ? '’' : '’s'} developer pages`, read: () => 'Reading the pages', extract: () => 'Pulling out facts, quote by quote',
  gap: () => 'Looking again for what is missing', judge: () => 'Challenging the facts that matter', write: () => 'Writing the guide', compute: () => 'Working out effort, waits and limits',
}
/** After this many seconds without news we say so. Asking a model is silent for longer than that, so it is not yet a sign of trouble. */
const QUIET = 45

/** A run from its first second to the finished guide, which takes over at the same address. */
export function Live({ run: opened, events: told, first, now: served, thinks, hardStop, joined }: { run: Run; events: RunEvent[]; first: Answer; now: number; thinks: boolean; hardStop: number; /** Somebody else started this run. */ joined: boolean }) {
  const [nudge, setNudge] = useState(0), { run, events, offline } = useRun(opened, told, nudge)
  const s = useMemo(() => story(run, events, thinks), [run, events, thinks]), working = s.phase === 'working', now = useNow(served, working)
  const [other, setOther] = useState(false), [wanted, setWanted] = useState<string | null>(null), heading = useRef<HTMLHeadingElement>(null)
  const [only, setOnly] = useState<Question | null>(null), facts = useRef<HTMLElement>(null), tower = useRef<HTMLDivElement>(null), away = useAway(tower)
  const name = first.app ?? run.name, since = (at: number) => Math.max(0, Math.round((at - Date.parse(run.startedAt)) / 1000)), seconds = since(now), quiet = Math.round((now - Date.parse(s.lastNews)) / 1000)
  // Opened when the run was over and still no guide: loading the page again would change nothing.
  const lost = s.phase === 'ready' && opened.status === 'done', opening = s.phase === 'ready' && !lost

  async function begin(query: string): Promise<string | null> {
    const reply = await send('/api/runs', { query })
    if ('problem' in reply) return reply.problem
    if (reply.id !== run.id) { location.assign(reply.url); return null }
    // Runs are kept one per name, and a wrong company usually has the same name. So the right one waits its turn.
    if (working) { setWanted(query); return null }
    return 'The run on this page still holds this name. Try again in a minute.'
  }
  async function giveSite(site: string): Promise<string | null> {
    if (run.jobs >= 3) return begin(site)
    const reply = await send(`/api/runs/${run.id}/site`, { site })
    if ('problem' in reply) return reply.problem
    setNudge(n => n + 1); heading.current?.focus()
    return null
  }
  const again = useTry(begin), start = again.go
  // A website that was given later says more than what was typed first.
  const subject = run.jobs > 1 && run.site ? run.site : run.query
  function openGuide() { scrollTo({ top: 0, behavior: 'instant' }); location.reload() }

  // A new load, not a refresh in place: the guide starts at its top, with a new title for the tab and for screen readers.
  useEffect(() => {
    if (!opening || other || wanted) return
    const timer = setTimeout(openGuide, 2200)
    return () => clearTimeout(timer)
  }, [opening, other, wanted])
  useEffect(() => {
    if (!wanted || working) return
    const timer = setTimeout(() => { start(wanted); setWanted(null) }, 1000)
    return () => clearTimeout(timer)
  }, [wanted, working])

  const current = s.stops.find(stop => stop.state === 'now'), asking = s.phase === 'which_site', over = s.phase === 'failed' || s.phase === 'interrupted' || lost
  const { title, text } = headline(s, current, { name, thinks, lost, held: other || !!wanted })
  // Without a model a run is short, so the runway shows a minute until it takes longer than that.
  const spent = working ? seconds : since(Date.parse(s.lastNews)), limit = thinks || spent > 60 ? hardStop : 60, left = limit - spent
  const next = s.stops.slice(current ? s.stops.indexOf(current) + 1 : 0).find(stop => stop.state === 'later')
  const said = !working ? title : offline ? 'Connection lost. Still trying.' : quiet >= QUIET ? 'No news for a while. Still waiting.' : `${title}.`
  useEffect(() => { document.title = `${asking ? 'Needs a website: ' : opening ? 'Ready: ' : over ? 'Stopped: ' : 'Investigating '}${name} | OAuth Runway` }, [asking, opening, over, name])
  const [reads, setReads] = useState({ over: false, down: false }), hold = useCallback((why: 'over' | 'down', on: boolean) => setReads(r => r[why] === on ? r : { ...r, [why]: on }), []), held = reads.over || reads.down
  // An app that is not in the catalog may still have its picture in the collection, under the name of its website.
  const logo = first.logo ?? (s.site ? labelOf(s.site) : null)
  const [played, playAll] = usePlayed(s.news, held, working)
  // The moment the whole wait was for: a plane takes off in the sky, too.
  useEffect(() => { if (opening) window.dispatchEvent(new Event('takeoff')) }, [opening])
  const show = useCallback((question: Question) => { setOnly(question); facts.current?.scrollIntoView({ block: 'start' }) }, [])

  return (
    <>
      <header className="band live-band" data-phase={lost ? 'lost' : s.phase}>
        <Sky open />
        <div className="wrap">
          <Nav />
          <div className="live-tower glow" onPointerMove={lean}>
            <div className="live-top-row">
              <div className="live-say">
                <div className="live-who">
                  <Logo slug={logo} name={name} side={42} />
                  <p><b>{name}</b>{s.site ? <a href={`https://${s.site}`} target="_blank" rel="noreferrer">{s.site}</a> : <span>Website not known yet</span>}</p>
                  {!asking && <button type="button" className="link" aria-expanded={other} onClick={() => setOther(!other)}>Not this app?</button>}
                </div>
                {other && !asking && <div className="live-other">{wanted
                  ? <p ref={focusOn} tabIndex={-1}>This run has the same name, and only one can work at a time. Keep this page open and we start on <b>{wanted}</b> as soon as it ends. <button type="button" className="link" onClick={() => setWanted(null)}>Never mind</button></p>
                  : <SiteForm label="Paste the right website. It gets a run and an address of its own." button="Look at this one" focus action={begin} />}</div>}
                <div className="live-now" ref={tower}>
                  <h1 ref={heading} tabIndex={-1}><span className="hidden">{name}: </span><span key={title} className="live-in">{title}</span></h1>
                  {text && <p className="live-text">{text}</p>}
                  {joined && working && <p className="live-text">Somebody asked for this app shortly before you. You are watching the same run.</p>}
                  {working && <p className="live-next">Next: {next ? lower(next.title) : thinks ? 'the guide opens here by itself' : 'what it found opens here by itself'}.</p>}
                </div>
                {asking && <SiteForm main label={s.asks?.options.length ? 'None of these? Paste its website' : 'Paste its website'} button="Use this website" options={s.asks?.options} action={giveSite} />}
                {opening && (other || wanted) && <div className="live-acts"><button type="button" className="btn main" onClick={openGuide}>Open the guide</button></div>}
                {over && <div className="live-acts"><button type="button" className="btn main" onClick={() => again.go(subject)}><Icon name="again" />{again.busy ? 'Starting' : 'Try again'}</button><a className="btn quiet" href="/#library">Open the library</a></div>}
                {again.problem && <Problem text={again.problem} />}
                {!asking && <Funnel s={s} thinks={thinks} />}
                {!asking && !over && <Deck news={s.news} played={played} site={s.site} logo={logo} lost={offline && working} note={!working ? null : offline ? 'We lost the connection and keep trying. The work does not depend on this page.'
                  : quiet >= QUIET ? <>No news for <span className="num">{spell(quiet)}</span>. {thinks ? 'Some steps are silent for more than a minute, so we are still waiting.' : 'That is longer than usual. We are still waiting.'} If the run has stopped, this page says so within {many(Math.max(1, Math.ceil((hardStop + 60 - seconds) / 60)), 'minute')}.</> : null} />}
              </div>
              <div className="live-watch">
                <Radar s={s} played={played} name={name} logo={logo} />
                {!asking && <p className="live-clock"><b className="num" aria-hidden="true">{clock(spent)}</b><span className="hidden">{spell(spent)} so far.</span><span className="num">{working ? left > 0 ? thinks ? `${clock(left)} left at most` : 'usually under a minute' : 'past the limit, finishing now' : opening ? 'from your question to the answer' : 'when the last news came'}</span></p>}
              </div>
            </div>
            {!asking && <><Lights stops={s.stops} /><Runway stops={s.stops} start={run.startedAt} seconds={spent} limit={limit} end={thinks || limit > 60 ? `${clock(limit)} at the latest` : 'usually over by now'} phase={s.phase} /></>}
            <div className="live-known">
              <p><b>{first.guide ? 'There is already a guide' : first.title}.</b> {first.kind === 'unknown' ? `${sentences(first.text)[0]} The agent works from the open web instead.` : first.text}{first.known.filter(l => l.cell).map(l => <span key={l.who}> {l.who}: <b>{lower(l.big)}</b>, {l.small}.</span>)}</p>
              <p>
                {first.kind === 'app' && <span>From {first.link ? <a href={first.link.href} target="_blank" rel="noreferrer">Composio&apos;s catalog</a> : <>Composio&apos;s catalog</>}</span>}
                {first.guide && <a href={first.guide.href}>Read that guide meanwhile</a>}
                {working && <span>You can share this address now, and the work goes on if you close the page.</span>}
              </p>
            </div>
          </div>
        </div>
      </header>
      <div className={away && working ? 'live-mini live-seen' : 'live-mini'} aria-hidden="true" style={{ '--here': `${Math.min(100, spent / limit * 100)}%` } as React.CSSProperties}><div className="wrap"><Logo slug={logo} name={name} side={26} /><b>{title}</b><span className="num">{clock(spent)}</span></div></div>

      <main id="content" className="wrap">
        <p className="hidden" role="status">{said}</p>
        <section className="live-answers" aria-labelledby="answers">
          <div className="live-top"><h2 id="answers">When can they connect?</h2><p className="soft">The guide answers this for three kinds of users. Until then, these are the sentences that decide it.</p></div>
          <Goals groups={s.groups} phase={s.phase} thinks={thinks} looking={looking(s, current)} lost={lost} site={s.site} logo={logo} show={show} />
        </section>
        <div className="live-cols">
          <section aria-labelledby="progress">
            <h2 id="progress">What the agent did</h2>
            <Log stops={s.stops} now={now} factsOn={s.factsOn} site={s.site} logo={logo} />
          </section>
          <section aria-labelledby="known" ref={facts}>
            <h2 id="known">What it found</h2>
            <Facts s={s} thinks={thinks} only={only} choose={setOnly} logo={logo} played={played} playAll={playAll} held={held} hold={hold} />
            <Outs outs={s.outs} pages={s.pages} facts={s.facts} phase={s.phase} thinks={thinks} />
          </section>
        </div>
      </main>
    </>
  )
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
/** The questions of the second look, while it goes on. */
const looking = (s: Story, current: Stop | undefined) => current?.stage === 'gap' ? s.open as Question[] : NOTHING
const NOTHING: Question[] = []
const sentences = (text: string | null | undefined) => (text ?? '').split(/(?<=\.) /)

/** What is going on in a few words, and the sentence under it. `held` keeps the finished guide back while the visitor is doing something else here. */
function headline(s: Story, current: Stop | undefined, { name, thinks, lost, held }: { name: string; thinks: boolean; lost: boolean; held: boolean }): { title: string; text: string | null } {
  if (s.phase === 'which_site') return ASKS[s.asks?.reason ?? 'one_hint'](name)
  if (s.phase === 'failed') return { title: 'This run failed', text: s.facts ? `${sentences(s.message)[0]} No guide was written, but ${s.facts === 1 ? 'the fact' : `the ${many(s.facts, 'fact')}`} found until then ${s.facts === 1 ? 'is' : 'are'} still here.` : s.message }
  if (s.phase === 'interrupted') return { title: 'This run was interrupted', text: `It stopped before a guide was written. That says nothing about ${name}.` }
  if (lost) return { title: 'The guide of this run is gone', text: 'It finished, but what it wrote cannot be found.' }
  if (s.phase === 'ready') return { title: READY[s.result ?? 'live'], text: held ? null : 'Opening now.' }
  const model = thinks ? '' : ' No model is set up on this server, so this run collects sentences and does not write a guide.'
  const sum = current?.stage === 'gap' ? sentences(current.sum)[0] : current?.sum
  return { title: current ? NOW[current.stage]?.(name) ?? current.title : 'Finishing', text: `${sum ?? ''}${model}`.trim() || null }
}

/** The instruments lean a little towards the pointer, so that one sees their depth. The words stay where they are. */
function lean(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = e.currentTarget.getBoundingClientRect(), of = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1)).toFixed(3)
  e.currentTarget.style.setProperty('--px', of((e.clientX - box.left) / box.width)); e.currentTarget.style.setProperty('--py', of((e.clientY - box.top) / box.height))
}

/** The field that had the focus is gone, so what took its place gets it. */
const focusOn = (element: HTMLElement | null) => element?.focus()
