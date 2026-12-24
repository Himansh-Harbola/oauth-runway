import type { CSSProperties, ReactNode } from 'react'
import type { Audience } from '@/lib/schema.ts'
import { reaches } from '@/lib/pick.ts'
import type { GuideView, Line, RouteView, Segment } from '@/lib/view.ts'
import { Icon, Plane, type IconName } from '../ui/Icon.tsx'
import { Cited } from './Cited.tsx'

/** Ways around the wait, or around a closed door. */
export const Shortcuts = ({ view }: { view: GuideView }) => <ul>{view.shortcuts.map(s => <li key={s.title}><b>{s.title}.</b> {s.text} {s.link && <a href={s.link.href} target="_blank" rel="noreferrer">{s.link.label}</a>}</li>)}</ul>

/** The first lines at once, the others behind one click. */
export function Lines({ lines, most = 4 }: { lines: Line[]; most?: number }) {
  // One line that hides one line helps nobody.
  const cut = lines.length > most + 1 ? most : lines.length, item = (l: Line) => <li key={l.text}><Cited ids={l.proof}>{l.text}</Cited></li>
  return <><ul className="g-lines">{lines.slice(0, cut).map(item)}</ul>{cut < lines.length && <details className="g-rest"><summary>{lines.length - cut} more</summary><ul className="g-lines">{lines.slice(cut).map(item)}</ul></details>}</>
}

type Tone = 'go' | 'hold' | 'stop' | 'agent' | undefined
const GATE: Record<RouteView['gates'][number]['kind'], [IconName, Tone]> = { payment: ['card', undefined], plan: ['card', undefined], eligibility: ['key', undefined], customer_admin: ['building', undefined], personal: ['closed', 'stop'], ai: ['alert', 'stop'], installs: ['users', 'hold'], unlisted: ['right', 'go'] }
const Tile = ({ icon, tone, title, children }: { icon: IconName; tone?: Tone; title: string; children: ReactNode }) => <div className="g-tile" data-tone={tone}><Icon name={icon} size={22} /><h3>{title}</h3><div>{children}</div></div>

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** Stages share the width by time, but none gets so narrow that its words do not fit. */
const share = (days: number) => Number((1 + Math.log10(1 + days * 24)).toFixed(2))

const grow = (s: Segment, n: number) => ({ flexGrow: s.kind === 'open' ? 2 : share(s.days), '--n': n }) as CSSProperties

export function Time({ view, route, who }: { view: GuideView; route: RouteView; who: Audience }) {
  const clock = view.clock.filter(c => reaches(c.who, who)), tried = view.tried.filter(t => reaches(t.who, who)), works = route.level === 'review_first' && route.cap
  const paid = new Set(route.gates.flatMap(g => g.proof.slice(0, 5))), costs = view.costs.filter(c => reaches(c.who, who) && (!c.variant || !route.variant || c.variant === route.variant) && !paid.has(c.proof[0]))
  const shown = new Set([...clock.flatMap(c => c.proof), ...route.bar.flatMap(s => s.proof)]), timing = route.level === 'review_first' ? view.timing.filter(t => !shown.has(t.proof[0])).slice(0, 6) : []
  const fact = (id: string): Line => ({ text: view.proofs[id].statement, proof: [id] }), said = (ids: string[]) => ids.filter(id => view.proofs[id]).map(fact)
  return (
    <section id="time" className="g-part" aria-labelledby="time-title">
      <div className="g-top"><h2 id="time-title">{route.stopped ? 'Who can use this route' : 'Where the time goes'}</h2><p>{route.name}: {route.levelWords.toLowerCase()}</p></div>
      {route.stopped
        ? <p className="g-stopped"><Icon name="closed" size={34} line={2.4} />{route.closed ? `${view.name} takes no new apps on this route.` : `${view.name} does not open this route to every developer.`}</p>
        : route.bar.length > 0 && (
          <div className="g-time-bar">
            {/* The same stages twice: a runway you can look along, and its words below in the same widths. */}
            <div className="g-slab g-tilt" data-tilt="3" aria-hidden="true"><div>
              {route.bar.map((s, n) => <i key={n} className={`is-${s.kind}`} data-kind={s.kind} style={grow(s, n)} />)}
              <b data-open={route.bar.at(-1)!.kind === 'open' || undefined}>{route.bar.at(-1)!.kind === 'open' ? '?' : <Plane size={46} />}</b>
            </div></div>
          <ol className="g-stages">
            {route.bar.map((s, n) => (
              <li key={n} data-kind={s.kind} style={grow(s, n)}>
                <h3>{s.title}</h3>
                <Cited ids={s.proof}><span>{s.note}</span></Cited>
              </li>
            ))}
          </ol>
          </div>
        )}
      <div className="g-tiles">
        {!route.stopped && route.work.parts.length > 0 && <Tile icon="clock" title={`What the ${route.work.words} consist of`}><Lines lines={route.work.parts.map(text => ({ text, proof: [] }))} most={5} /></Tile>}
        {route.gates.map(g => <Tile key={g.words} icon={GATE[g.kind][0]} tone={GATE[g.kind][1]} title={upper(g.words)}><Lines lines={said(g.proof.slice(0, 5))} most={2} /></Tile>)}
        {route.wait.sum && <Tile icon="wait" tone="hold" title={`${upper(route.wait.words)} in all`}><p>Our sum, if the stages run back to back. {view.name} gives each stage, not the total{route.wait.rough ? ', and guarantees none of them' : ''}.</p></Tile>}
        {route.wait.longer && view.proofs[route.wait.longer] && <Tile icon="wait" tone="hold" title="It can take months"><Cited ids={[route.wait.longer]}>{view.proofs[route.wait.longer].statement}</Cited></Tile>}
        {route.level === 'gated' && route.stopped && !route.closed && <Tile icon="key" title="If you qualify"><p>About {route.work.words} of work, our estimate. Then a review: {route.wait.words}.</p>{route.wait.stages.length > 0 && <Lines lines={said(route.wait.stages.map(s => s.proof))} />}</Tile>}
        {route.limits.length > 0 && <Tile icon="alert" title="What the limits are"><Lines lines={route.limits} /></Tile>}
        {works && <Tile icon="users" title="Until then"><Cited ids={route.cap!.proof}>It works for up to {route.cap!.words}.</Cited></Tile>}
        {route.level === 'no_review_found' && <Tile icon="search" title="Not confirmed"><p>We read {view.searches.pages} pages and found no review for this route. {view.name} does not say in so many words that none is needed.</p></Tile>}
        {route.level === 'unclear' && <Tile icon="search" tone="hold" title="Not enough evidence"><p>The pages we read do not settle this. What is missing is listed under <a href="#doubts">&ldquo;What we could not confirm&rdquo;</a>.</p></Tile>}
        {costs.length > 0 && <Tile icon="card" title="What it costs"><Lines lines={costs} /></Tile>}
        {route.stopped && view.shortcuts.length > 0 && <Tile icon="right" tone="go" title={route.closed ? 'What you can use instead' : 'If you do not qualify'}><Shortcuts view={view} /></Tile>}
        {clock.length > 0 && !route.stopped && route.level !== 'self_serve' && <Tile icon="again" tone="hold" title="What stops or restarts the clock"><Lines lines={clock} most={3} /></Tile>}
        {!route.stopped && tried.length > 0 && <Tile icon="check" tone="go" title="What we tried ourselves"><Lines lines={tried} most={2} />{view.notTried.length > 0 && <ul className="g-lines">{view.notTried.map(t => <li key={t}>{t}</li>)}</ul>}</Tile>}
      </div>
      {!route.stopped && !tried.length && <p className="g-untried"><Icon name="alert" size={20} />We did not create an app with {view.name}. This guide rests on the pages it cites.{view.assumed && ` We found no OAuth app on them. ${view.assumed}`}</p>}
      {timing.length > 0 && <details className="g-more"><summary>Also said about timing<Icon name="down" size={18} /></summary><Lines lines={timing} most={99} /></details>}
      {view.otherRoutes.length > 0 && <details className="g-more"><summary>Other routes, and why they are not the main one<Icon name="down" size={18} /></summary><Lines lines={view.otherRoutes} most={99} /></details>}
    </section>
  )
}
