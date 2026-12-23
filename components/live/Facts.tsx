import { memo, useRef, useState } from 'react'
import { HEADINGS } from '@/lib/pick.ts'
import { quoteLink, readable } from '@/lib/quote.ts'
import type { Question, SourceKind } from '@/lib/schema.ts'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { hostOf, many, type Fact, type Story } from './story.ts'

/** Said only when it is not simply the provider's own documentation. */
export const WHO_SAYS: Partial<Record<SourceKind, string>> = { official_blog: ', their blog', official_forum: ', their forum', official_unconfirmed: ', perhaps not their own site', composio: ', Composio', reported: ', reported by others' }
export const words = (quote: string) => readable(quote).replace(/^["“|\s]+|["”|\s]+$/g, '')

/** "docs.stripe.com" shows the picture of Stripe. A site that Composio's collection does not know gets its first letter. */
export const labelOf = (host: string) => { const parts = host.split('.'), last = /^(?:co|com|org|net|ac|gov|edu)$/.test(parts.at(-2) ?? '') && parts.length > 2 ? parts.at(-3) : parts.at(-2); return (last ?? host).toLowerCase() }
export const HostLogo = ({ host, site, logo, side = 22 }: { host: string; site: string | null; logo: string | null; side?: number }) =>
  <Logo slug={logo && site && (host === site || host.endsWith(`.${site}`)) ? logo : labelOf(host)} name={labelOf(host)} side={side} />


/** Every fact as soon as its quote was found on its page, newest first. */
export const Facts = memo(function Facts({ s, thinks, only, choose, logo, played, playAll, held, hold }: { s: Story; thinks: boolean; only: Question | null; choose: (question: Question | null) => void; logo: string | null; played: number; playAll: () => void; held: boolean; hold: (why: 'over' | 'down', on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), opened = useRef(s.stream[0]?.seq ?? 0), group = s.groups.find(g => g.question === only) ?? null
  const left = group ? 0 : s.stream.filter(f => f.seq > played).length, list = group ? group.facts.toReversed() : s.stream.slice(left)
  function showAll() { playAll(); hold('down', false); box.current?.scrollTo({ top: 0 }) }
  return (
    <div className="card glow live-facts">
      <header>
        <div>
          <h3>{group ? group.heading : 'Every fact, newest first'}</h3>
          <p className="small soft">{known(s, thinks)}</p>
        </div>
        {s.groups.length > 1 && <label><span className="hidden">Show facts about</span>
          <select className="field" value={group ? only! : ''} onChange={e => choose((e.target.value || null) as Question | null)}>
            <option value="">All questions ({s.facts})</option>
            {s.groups.map(g => <option key={g.question} value={g.question}>{g.heading} ({g.facts.length})</option>)}
          </select>
        </label>}
      </header>
      {left > 0 && <p className="live-more"><span className="num">{many(left, 'more fact')}, {held ? 'waiting while you read.' : 'shown one after another.'}</span> <button type="button" className="link" onClick={showAll}>Show all now</button></p>}
      {list.length > 0 && (
        <div ref={box} className="live-scroll" tabIndex={0} role="region" aria-label="Facts" onScroll={e => hold('down', e.currentTarget.scrollTop > 12)} onPointerEnter={e => e.pointerType === 'mouse' && hold('over', true)} onPointerLeave={() => hold('over', false)} onFocus={e => e.target.matches(':focus-visible') && hold('over', true)} onBlur={() => hold('over', false)}>
          <ul>{list.map(f => <Row key={f.seq} fact={f} fresh={!group && f.seq > opened.current} plain={!!group} site={s.site} logo={logo} />)}</ul>
        </div>
      )}
      {!list.length && s.probes.length === 0 && s.phase === 'working' && thinks && <div className="live-wait" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} />)}</div>}
      {s.probes.length > 0 && !group && <div className="live-probes"><h4>Checked at the source</h4><ul>{s.probes.map(p => <li key={p.seq}><Icon name="shield" size={18} /><p>{p.note} <span className="soft">{p.what}</span></p></li>)}</ul></div>}
    </div>
  )
})

const Row = memo(function Row({ fact: f, fresh, plain, site, logo }: { fact: Fact; fresh: boolean; plain: boolean; site: string | null; logo: string | null }) {
  return (
    <li className={fresh ? 'live-fact live-new' : 'live-fact'}><div>
      {f.statement !== f.quote && <p className="live-says">{f.statement}</p>}
      <blockquote>{words(f.quote)}</blockquote>
      <p className="live-src"><HostLogo host={hostOf(f.url)} site={site} logo={logo} /><a href={quoteLink(f.url, f.quote)} target="_blank" rel="noreferrer">{hostOf(f.url)}</a>{WHO_SAYS[f.sourceKind]}{!plain && <span className="live-about">{HEADINGS[f.question]}</span>}</p>
    </div></li>
  )
})

/** What was thrown out or could not be read, and why. */
export const Outs = memo(function Outs({ outs, pages, facts, phase, thinks }: Pick<Story, 'outs' | 'pages' | 'facts' | 'phase'> & { thinks: boolean }) {
  const [all, setAll] = useState(false), few = 5, ICON = { fact: 'cross', page: 'page', search: 'search' } as const
  return (
    <div className="card glow live-outs" id="out">
      <h3>Thrown out or not read, and why</h3>
      <p className="small soft">{thinks ? 'A fact stays only if code finds its sentence on the page, and every number in it stands in that sentence.' : 'Without a model nothing is claimed, so there is nothing to throw out. Pages and searches can still fail.'}</p>
      {outs.length ? <ul>{(all ? outs : outs.slice(0, few)).map(o => <li key={`${o.kind}${o.seq}${o.text}`} data-kind={o.kind}>
        <Icon name={ICON[o.kind]} size={18} line={o.kind === 'fact' ? 2.8 : 1.9} />
        {o.kind === 'fact' && <i className="live-stamp" aria-hidden="true">Thrown out</i>}
        <p>{o.kind === 'fact' ? o.href ? <s>{o.text}</s> : <b>{o.text}</b> : o.href ? <a href={o.href} target="_blank" rel="noreferrer">{o.text}</a> : <b>{o.text}</b>} <span>{o.why}{o.times > 1 && `, ${o.times} times`}</span></p>
      </li>)}</ul> : <p className="live-none"><Icon name="check" size={17} />{facts || pages ? 'Nothing so far.' : phase === 'working' ? 'Nothing to check yet.' : 'Nothing.'}</p>}
      {outs.length > few && <button type="button" className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${outs.length}`}<span className="hidden">: thrown out or not read</span></button>}
    </div>
  )
})

function known(s: Story, thinks: boolean): string {
  if (s.facts) return thinks ? 'Every quote was found word for word on its page. A second check follows, so the finished guide may drop or reword some.' : 'Picked by fixed rules and not read by a model.'
  if (s.phase === 'which_site') return 'Nothing yet. The research starts when we know the website.'
  if (s.phase === 'ready' && !thinks) return 'The sentences this run found are shown with the findings.'
  if (s.phase !== 'working') return 'No quote was confirmed.'
  return `${s.probes.length ? 'No quotes yet.' : 'Nothing yet.'} ${thinks ? 'A fact shows up here as soon as its quote is found on the page.' : 'The sentences this run finds are shown together when it ends.'}`
}
