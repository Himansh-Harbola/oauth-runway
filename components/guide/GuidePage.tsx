'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { agentPrompt, providerEmail } from '@/lib/handoff.ts'
import { reaches, routeFor, stepsFor, whoActs } from '@/lib/pick.ts'
import type { Audience } from '@/lib/schema.ts'
import type { BoardRow, GuideView } from '@/lib/view.ts'
import { Icon, Plane } from '../ui/Icon.tsx'
import { smooth } from '../ui/smooth.ts'
import { Bar, type Part } from './Bar.tsx'
import { Cited, Proofs } from './Cited.tsx'
import { CopyButton } from './Copy.tsx'
import { Doubts, hasDoubts } from './Doubts.tsx'
import { Evidence, shelves } from './Evidence.tsx'
import { Header } from './Header.tsx'
import { useProgress } from './progress.ts'
import { hasRules, Rules } from './Rules.tsx'
import { Setup } from './Setup.tsx'
import { Steps } from './Steps.tsx'
import { Stuck } from './Stuck.tsx'
import { Shortcuts, Time } from './Time.tsx'
import { useTilt } from './tilt.ts'
import { Trouble } from './Trouble.tsx'
import './guide.css'

type Props = { view: GuideView; title: string; logo: string | null; rows: BoardRow[]; start: { who: Audience; variant: string | null }; /** For somebody who looked up another product of the same provider, such as Google Drive on the Gmail guide. */ sibling?: { name: string; note: string } | null }

export function GuidePage({ view, title, logo, rows, start, sibling = null }: Props) {
  const [pick, setPick] = useState(start), { who, variant } = pick, [away, setAway] = useState(false), top = useRef<HTMLElement>(null)
  const [progress, save] = useProgress(`runway:${view.id}:${view.date}`), order = useMemo(() => shelves(view).flatMap(g => g.facts.map(p => p.id)), [view])
  useTilt()
  const route = routeFor(view, who, variant), steps = stepsFor(view, who, variant), early = view.startEarly.filter(l => reaches(l.who, who))
  const queryOf = (p: typeof pick) => `?who=${p.who}${p.variant ? `&path=${p.variant}` : ''}${sibling ? `&for=${encodeURIComponent(sibling.name)}` : ''}`
  const query = queryOf(pick), email = providerEmail(view, title, who, variant), address = () => `${location.origin}/g/${view.id}`
  /** The choice is part of the address, so a shared link opens on the right path. */
  function go(next: Partial<typeof pick>) {
    const to = { ...pick, ...next }
    history.replaceState(null, '', queryOf(to)); smooth(() => setPick(to))
  }
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: '-70px 0px 0px' })
    if (top.current) seen.observe(top.current)
    return () => seen.disconnect()
  }, [])
  const wrong = view.blockers.length > 0 || view.outdated.length > 0
  const parts: Part[] = [route && { id: 'time', label: 'Time' }, steps.length > 0 && { id: 'steps', label: 'Steps' }, wrong && { id: 'wrong', label: 'What goes wrong' }, hasRules(view) && { id: 'rules', label: 'Rules' }, hasDoubts(view, email) && { id: 'doubts', label: 'Open questions' }, { id: 'evidence', label: 'Sources' }].filter(p => !!p)
  const prompt = () => agentPrompt(view, title, who, variant, address() + query)

  return (
    <Proofs all={view.proofs} order={order} how={view.markDetail}>
      <Header view={view} title={title} logo={logo} rows={rows} pick={pick} go={go} queryOf={queryOf} sees={top} sibling={sibling} first={steps[0] ?? null} verdict={route?.summary.text ?? view.outcomeWords?.title ?? view.markDetail}>
        <div className="g-hand no-print">
          {steps.length > 0 && <><CopyButton className="btn main" icon="agent" size={20} text={prompt} label="Copy prompt for my agent" then="Copied. Paste it to your agent" takesOff /><p>{whoActs(steps, view.name)} The prompt tells it to stop wherever you are needed.</p></>}
          <div>
            <CopyButton className="btn bare" icon="link" text={() => address() + query} label="Copy link" />
            <a className="btn bare" href={`/g/${view.id}.md${view.routes.length ? query : ''}`}><Icon name="page" />Markdown</a>
            <button type="button" className="btn bare" onClick={() => print()}><Icon name="download" />Print</button>
          </div>
        </div>
      </Header>
      <Bar parts={parts} title={title} logo={logo} done={steps.filter(s => progress.done.includes(s.key)).length} total={steps.length} away={away}>
        {steps.length > 0 && <CopyButton className="btn main" icon="agent" text={prompt} label="Copy prompt for my agent" takesOff />}
      </Bar>

      <main id="content" className="wrap g-main">
        {view.closing.length > 0 && <section className="g-closing" aria-labelledby="closing"><h2 id="closing"><Icon name="alert" size={26} line={2.2} />Read this first</h2><ul>{view.closing.map(l => <li key={l.text}><Cited ids={l.proof}>{l.text}</Cited></li>)}</ul></section>}
        {!steps.length && <Unwritten view={view} />}
        {route && <Time key={`${who} ${route.variant}`} view={view} route={route} who={who} />}
        {steps.length > 0 && (
          <Steps view={view} steps={steps} route={route} progress={progress} save={save}>
            {early.length > 0 && <section className="g-box g-early"><h3><Icon name="clock" size={20} />Start these today</h3><p>They take calendar time, so do not leave them for last.</p><ul>{early.map(l => <li key={l.text}><Cited ids={l.proof}>{l.text}</Cited></li>)}</ul></section>}
            {view.shortcuts.length > 0 && !route?.stopped && <section className="g-box glow"><h3><Plane size={20} />Need it sooner?</h3><Shortcuts view={view} /></section>}
            {view.blockers.length > 0 && <Stuck view={view} />}
          </Steps>
        )}
        {steps.length > 0 && <Setup view={view} />}
        {wrong && <Trouble view={view} />}
        {hasRules(view) && <Rules view={view} />}
        {hasDoubts(view, email) && <Doubts view={view} email={email} />}
        <Evidence view={view} order={order} />
      </main>
    </Proofs>
  )
}

/** A guide without steps still has something to show: why there are none, what was found, and what to do with it. */
function Unwritten({ view }: { view: GuideView }) {
  return (
    <section className="g-part g-plain" aria-labelledby="now">
      <h2 id="now">{view.outcomeWords ? 'What to do now' : 'No steps yet'}</h2>
      {view.outcomeWords
        ? <Cited ids={view.outcomeProof}>{view.outcomeWords.text}</Cited>
        : <p>Nobody has turned these findings into steps. Read the facts below in this order: creating the app, who can connect before a review, how long it takes.</p>}
      {view.consoleGuide && <p><a href={view.consoleGuide} target="_blank" rel="noreferrer">Composio&apos;s click-by-click guide for {view.name}</a></p>}
      {!view.routes.length && view.shortcuts.length > 0 && <div className="g-box glow"><h3><Plane size={20} />{view.outcomeWords ? 'What you can use' : 'Need it sooner?'}</h3><Shortcuts view={view} /></div>}
    </section>
  )
}
