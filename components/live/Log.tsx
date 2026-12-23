import { useState } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { HostLogo } from './Facts.tsx'
import { FEW, many, pageKey, type Detail, type Reading, type Stop, type Story } from './story.ts'
import { Lamp, spell } from './Tower.tsx'

function timeOf(stop: Stop, now: number): string {
  if (stop.state === 'done') return stop.seconds === null ? 'done' : stop.seconds < 1 ? 'under 1 s' : spell(stop.seconds)
  if (stop.state === 'now') return stop.since ? `now, ${spell(Math.max(0, Math.round((now - Date.parse(stop.since)) / 1000)))}` : 'waiting'
  return stop.state === 'skipped' ? 'skipped' : stop.state === 'failed' ? 'not finished' : ''
}

/** What happened at each stage, in the order of the work. The pages stay open, because the facts come from them; of the rest only the latest news is open. */
export function Log({ stops, now, factsOn, site, logo }: Pick<Story, 'stops' | 'factsOn' | 'site'> & { now: number; logo: string | null }) {
  const latest = stops.findLast(s => s.details.length || s.readings.length)
  return (
    <ol className="live-log">
      {stops.map(stop => (
        <li key={stop.stage} data-state={stop.state} aria-current={stop.state === 'now' ? 'step' : undefined}>
          <Lamp state={stop.state} />
          <div className="live-line"><h3>{stop.title}</h3><span className="num">{timeOf(stop, now)}{stop.state === 'later' && <span className="hidden">not started</span>}</span></div>
          <About stop={stop} open={stop === latest || stop.stage === 'read'} factsOn={factsOn} site={site} logo={logo} />
        </li>
      ))}
    </ol>
  )
}

/** A search that was refused and asked again elsewhere is one line too many, unless everything is shown. */
const calm = (details: Detail[]) => { const good = details.filter(d => !(d.bad && (d.kind === 'search' || d.kind === 'switch'))); return good.length ? good : details }

function About({ stop: { stage, title, sum, trouble, details, readings }, open, factsOn, site, logo }: { stop: Stop; open: boolean } & Pick<Story, 'factsOn' | 'site'> & { logo: string | null }) {
  const [all, setAll] = useState(false), few = stage === 'read' ? 6 : FEW, some = open ? calm(details).slice(0, few) : [], shown = all ? details : some
  if (!sum && !trouble && !details.length && !readings.length) return null
  return (
    <>
      {(sum || trouble) && <p>{sum} {trouble && <b className="live-bad">{trouble}</b>}</p>}
      {(open || all) && readings.length > 0 && <ul className="live-rows">{(all ? readings : readings.slice(0, few)).map(r => <Read key={r.seq} reading={r} />)}</ul>}
      {shown.length > 0 && <ul className={all ? 'live-rows live-all' : 'live-rows'}>{shown.map(d => <Row key={d.seq} detail={d} all={all} facts={d.kind === 'page' && d.href ? factsOn.get(pageKey(d.href)) ?? 0 : 0} site={site} logo={logo} />)}</ul>}
      {(details.length > some.length || (!open && readings.length > 0) || readings.length > few) && <button type="button" className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : details.length + readings.length > FEW ? `Show all ${details.length + readings.length}` : 'Show details'}<span className="hidden">: {title}</span></button>}
    </>
  )
}

const Read = ({ reading: { kept, out, pages } }: { reading: Reading }) => (
  <li className="live-read"><Icon name="quote" size={18} /><p>{many(kept, 'fact')} kept{out > 0 && <>, <b className="live-bad">{out} thrown out</b></>}{pages.length > 0 && <span>{pages.slice(0, 2).join(', ')}{pages.length > 2 && ` and ${pages.length - 2} more`}</span>}</p></li>
)

const ICON = { search: 'search', page: 'page', probe: 'shield', pause: 'clock', switch: 'again' } as const
function Row({ detail: { kind, text, href, where, side, bad }, all, facts, site, logo }: { detail: Detail; all: boolean; facts: number; site: string | null; logo: string | null }) {
  return (
    <li data-kind={kind}>
      {kind === 'page' && where ? <HostLogo host={where} site={site} logo={logo} side={26} /> : <Icon name={ICON[kind]} size={18} />}
      <p>
        {href ? <a href={href} target="_blank" rel="noreferrer">{text}</a> : text}
        <span className={bad ? 'live-bad' : undefined}>{kind === 'page' && where ? `${where}, ` : all && where ? `${where}, ` : ''}{side}</span>
      </p>
      {facts > 0 && <b className="live-count num" title={many(facts, 'fact')}>{many(facts, 'fact')}</b>}
    </li>
  )
}
