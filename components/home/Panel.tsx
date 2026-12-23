import type { CSSProperties } from 'react'
import type { Answer, AnswerLine } from '@/lib/answer.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { Moment, SAYS, standOf } from '../ui/Moment.tsx'
import { parts, spoken, Strip } from '../ui/Runway.tsx'
import { MOMENTS, nearest } from '../ui/scale.ts'

const PLAN: [IconName, string][] = [
  ['search', 'Finds the provider\'s own pages'], ['page', 'Copies the exact sentences'], ['shield', 'A second model tries to disprove them'], ['clock', 'Code adds up work and wait'], ['link', 'You get a guide with its own link'],
]
const PEOPLE: [RegExp, IconName][] = [[/^just me/i, 'you'], [/^first customers/i, 'users'], [/^anyone/i, 'globe'], [/administrator/i, 'building'], [/mcp|your server/i, 'agent']]
const pictureOf = (who: string): IconName => PEOPLE.find(([test]) => test.test(who))?.[1] ?? 'key'

/** One row and one runway. `head`: with two choices for every group, the choice comes first and its groups stand below it. */
export type Row = AnswerLine & { name: string; head: string | null }
export function rowsOf(lines: AnswerLine[]): Row[] {
  const cut = lines.map(l => { const at = l.who.indexOf(', '); return { ...l, name: at < 0 ? l.who : l.who.slice(0, at), choice: at < 0 ? '' : l.who.slice(at + 2) } }), choices = [...new Set(cut.map(l => l.choice))]
  if (lines.length < 5 || choices.length < 2 || choices.includes('')) return lines.slice(0, 6).map(l => ({ ...l, name: l.who, head: null }))
  return choices.flatMap(c => cut.filter(l => l.choice === c).map((l, i) => ({ ...l, head: i ? null : c.charAt(0).toUpperCase() + c.slice(1) }))).slice(0, 6)
}

/** The answer in words. Each of its rows is one runway of the picture beside it: same order, same colours, same scale of time. */
export function Panel({ answer, lanes, example, point, setPoint, hot, setHot, busy, problem, pick, investigate }: { answer: Answer; lanes: Row[]; example: boolean; point: number | null; setPoint: (point: number) => void; /** The row and runway under the pointer. */ hot: number | null; setHot: (lane: number | null) => void; busy: boolean; problem: string | null; pick: (name: string) => void; investigate: (query: string) => void }) {
  const run = answer.run, name = answer.app ?? answer.options[0] ?? answer.title, days = point === null ? null : MOMENTS[nearest(point)][0]
  // How a finished guide was checked stands in the guide itself. Here only what is special about this answer is said.
  const plain = !!answer.guide && answer.title.endsWith(': guide ready') && !answer.guide.href.includes('?for=')
  return (
    <section className="panel solid glow" data-many={lanes.length > 3 || undefined} aria-label={example ? 'An example' : 'Answer'}>
      <header>
        {answer.logo || answer.app ? <Logo slug={answer.logo} name={name} side={46} /> : <span className="logo none"><Icon name={answer.kind === 'message' ? 'alert' : 'search'} size={22} /></span>}
        <div>
          <h2>{plain ? answer.title.replace(': guide ready', '') : answer.title}{example ? <span className="sign">Example</span> : plain && <span className="chip go"><Icon name="check" size={14} line={3} />Guide ready</span>}</h2>
          {plain ? <p>How soon can each group connect?</p> : answer.text && <p>{answer.text}</p>}
        </div>
      </header>
      {problem && <p className="problem" role="alert"><Icon name="alert" size={20} /><span>{problem}</span></p>}
      {lanes.length > 0 && (
        <ul className="groups" data-at={point === null ? undefined : ''} style={{ '--at': `${point ?? 0}%` } as CSSProperties}>
          {lanes.map((lane, i) => {
            const now = days === null || !lane.cell ? null : standOf(lane.cell, days)
            return (
              <li key={i} data-hot={hot === i || undefined} data-now={now ?? undefined} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)}>
                {lane.head && <span className="head">{lane.head}</span>}
                <span className="who"><Icon name={pictureOf(lane.who)} size={18} />{lane.name}</span><b>{lane.big}</b>
                <Strip cell={lane.cell} thin />
                {now ? <span className="why" data-now={now}><Icon name={SAYS[now][0]} size={15} line={now === 'on' ? 3.2 : 2} />{SAYS[now][1]}</span> : <span className="why">{parts(lane.small).first}</span>}
                <span className="hidden">{spoken(lane.cell)}</span>
              </li>
            )
          })}
        </ul>
      )}
      {answer.guide && lanes.some(l => l.cell) && <Moment point={point} set={setPoint} lanes={lanes} />}
      {answer.options.length > 0 && (
        <div className="options">
          {answer.options.map((o, i) => <button key={o} type="button" className="btn quiet" onClick={() => pick(o)}><Logo slug={answer.optionLogos[i]} name={o} side={24} />{answer.kind === 'suggest' ? `Yes, ${o}` : o}</button>)}
          {answer.kind === 'suggest' && run && <button type="button" className="btn bare" disabled={busy} onClick={() => investigate(run.query)}>{busy ? 'Starting the investigation' : run.label}</button>}
          {answer.more > 0 && <span className="small soft">Something else? Type its full name.</span>}
        </div>
      )}
      {answer.guide && <div className="acts">
        <a className="btn" href={answer.guide.href}>{example ? `Open the ${answer.app} guide` : 'Open the guide'}<Icon name="right" /></a>
        {run && !example && <button type="button" className="btn quiet" disabled={busy} onClick={() => investigate(run.query)}><Icon name="again" />{busy ? 'Starting the investigation' : run.label}</button>}
      </div>}
      {!answer.guide && run && answer.kind !== 'suggest' && (
        <div className="offer">
          <button type="button" className="btn" disabled={busy} onClick={() => investigate(run.query)}><Icon name="agent" size={20} />{busy ? 'Starting the investigation' : run.label}</button>
          <ol>{PLAN.map(([icon, words]) => <li key={words}><Icon name={icon} size={18} />{words}</li>)}</ol>
          {answer.link && <a className="small" href={answer.link.href} target="_blank" rel="noreferrer">{answer.link.label}<Icon name="out" size={15} /></a>}
        </div>
      )}
    </section>
  )
}

/** What the picture means, in the picture's own colours. Only what can be seen in it is explained. */
export function Legend({ lanes }: { lanes: AnswerLine[] }) {
  const cells = lanes.map(l => l.cell).filter(c => c && c.state !== 'unknown'), fog = cells.length < lanes.length, has = (test: (c: NonNullable<AnswerLine['cell']>) => boolean) => cells.some(c => test(c!))
  return (
    <div className="legend">
      <p>{!lanes.length ? <b>Pick an app and its runways appear here.</b> : cells.some(c => c!.state !== 'bar' || c!.work > 0 || c!.wait) ? <><b>The same {lanes.length === 1 ? 'answer' : 'answers'}, as {lanes.length === 1 ? 'a runway' : `${['two', 'three', 'four', 'five', 'six'][Math.min(lanes.length, 6) - 2]} runways`}.</b> {lanes.length === 1 ? 'The plane takes off once they' : 'Each plane takes off once its group'} can connect.</> : <><b>Fog: nobody has looked yet.</b> The agent can find out now and clear it.</>}</p>
      <ul>
        {has(c => c.work > 0) && <li><i className="is-work" />Your work</li>}
        {has(c => c.state === 'open' || (c.wait ?? 0) > 0) && <li><i className="is-wait" />Waiting for approval</li>}
        {has(c => c.state === 'open') && <li><i className="is-open" />Fades out: nobody says how long</li>}
        {has(c => c.state === 'stop') && <li><i className="is-shut"><Icon name="cross" size={13} line={4} /></i>Closed</li>}
        {fog && cells.length > 0 && <li><i className="is-fog" />Fog: not looked at yet</li>}
      </ul>
    </div>
  )
}
