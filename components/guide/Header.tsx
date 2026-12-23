import type { MouseEvent, ReactNode, Ref } from 'react'
import { WHO } from '@/lib/pick.ts'
import type { Audience } from '@/lib/schema.ts'
import type { BoardRow, GuideView, StepView } from '@/lib/view.ts'
import { Nav } from '../Nav.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { Axis, Conditions, Keys, parts, spoken, Strip } from '../ui/Runway.tsx'
import { Sky } from '../ui/Sky.tsx'

type Pick = { who: Audience; variant: string | null }
type Props = {
  view: GuideView; title: string; logo: string | null; rows: BoardRow[]; pick: Pick; go: (next: Partial<Pick>) => void; queryOf: (p: Pick) => string
  verdict: string; first: StepView | null; sibling: { name: string; note: string } | null; children: ReactNode; sees: Ref<HTMLElement>
}

/** The answer: whose app it is, how long it takes for each kind of user, and the first step. */
export function Header({ view, title, logo, rows, pick, go, queryOf, verdict, first, sibling, children, sees }: Props) {
  const note = sibling?.note, stop = note ? note.indexOf('.') + 1 : 0
  return (
    <header className="band" ref={sees}>
      <Sky />
      <div className="wrap">
        <Nav />
        <div className="g-head">
          <div className="g-title">
            <Logo slug={logo} name={title} side={64} />
            <h1 className={title.length > 14 ? 'long' : undefined}>{title}</h1>
            <details className="g-mark"><summary><Icon name="shield" size={17} />{view.mark}<Icon name="down" size={16} /></summary><p>{view.markDetail}</p></details>
          </div>
          <div className="g-say">
            {note && <p className="g-note"><b>{note.slice(0, stop)}</b>{note.slice(stop)}</p>}
            <p className="g-verdict">{verdict}</p>
            {view.graded && <p className="g-note"><b>Known fault in this guide:</b> {view.graded.fault}. An agent made it, and no person has reviewed it.</p>}
          </div>
          {children}
        </div>
        {view.routes.length > 0 || first || view.madeAt ? (
          <div className="g-lanes solid glow">
            {view.routes.length > 0 && <Lanes view={view} rows={rows} pick={pick} go={go} queryOf={queryOf} />}
            {(first || view.madeAt) && (
              <p className="g-first">
                {first && <a href="#steps"><span className="sign">Start here</span><b>{first.title}</b></a>}
                {view.madeAt && <span>The app is made at <a href={view.madeAt.url} target="_blank" rel="noreferrer">{view.madeAt.words}<Icon name="out" size={15} /></a></span>}
              </p>
            )}
          </div>
        ) : <div className="g-no-lanes" />}
      </div>
    </header>
  )
}

/** Three runways that are also the switch. Real links, so they work before and without any script. */
function Lanes({ view, rows, pick, go, queryOf }: Pick_<'view' | 'rows' | 'pick' | 'go' | 'queryOf'>) {
  const row = rows.find(r => r.path === pick.variant) ?? rows[0], option = view.fork?.options.find(o => o.key === pick.variant)
  const choose = (next: Partial<Pick>) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(next) }
  return (
    <>
      {view.fork && (
        <div className="g-fork">
          <h2 id="g-fork">{view.fork.question}</h2>
          <div className="seg" role="group" aria-labelledby="g-fork">{view.fork.options.map(o => <button key={o.key} type="button" aria-pressed={pick.variant === o.key} onClick={() => go({ variant: o.key })}>{o.label}</button>)}</div>
        </div>
      )}
      <nav aria-labelledby="g-who">
        <div className="g-scale"><h2 id="g-who">Who needs to connect?</h2><Axis /></div>
        <ul>
          {WHO.map(([key, words]) => {
            const cell = row.cells[key], { first, rest } = parts(cell.small), on = key === pick.who
            return (
              <li key={key}>
                <a href={queryOf({ who: key, variant: pick.variant })} aria-current={on || undefined} onClick={choose({ who: key })}>
                  {on && <i className="g-chosen" aria-hidden="true" />}<i className="g-dot" aria-hidden="true" />
                  <span className="g-who"><b>{words}</b>{option && row.split.includes(key) && <span>{option.label.replace(/\s*\([^)]*\)$/, '').replace(/:.*$/, '')}</span>}</span>
                  <span className="g-track"><Strip cell={cell} />{rest.length > 0 && <span className="conds"><Conditions list={rest} /></span>}</span>
                  <span className="g-time"><b>{cell.big}</b><span>{first}</span><span className="hidden">{spoken(cell)}</span></span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
      <Keys />
    </>
  )
}
type Pick_<K extends keyof Props> = { [P in K]: Props[P] }
