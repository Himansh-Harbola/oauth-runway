'use client'
import { useState, type MouseEvent } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'

export type Flip = { name: string; logo: string | null; old: string; now: string; url: string; host: string }
/**
 * Old advice, card by card. Each card comes in with the old sentence and turns over to the true one, which also repeats the old one.
 * So nothing has to be touched to read it all. A tap turns a card back, and the switch turns all of them.
 */
export function Flips({ cards }: { cards: Flip[] }) {
  const [back, setBack] = useState<ReadonlySet<number>>(new Set())
  const turn = (i: number) => setBack(was => { const next = new Set(was); if (!next.delete(i)) next.add(i); return next })
  const press = (e: MouseEvent, i: number) => { if (!(e.target as Element).closest('a, button') && !getSelection()?.toString()) turn(i) }
  return (
    <div className="ck-flips">
      <div className="seg" role="group" aria-label="Which side of the cards">
        <button type="button" aria-pressed={back.size === 0} onClick={() => setBack(new Set())}>True now</button>
        <button type="button" aria-pressed={back.size === cards.length} onClick={() => setBack(new Set(cards.keys()))}>What you may read</button>
      </div>
      <ol aria-label="Old advice and what is true now">
        {cards.map((c, i) => {
          const turned = back.has(i), who = <p className="ck-who"><Logo slug={c.logo} name={c.name} side={34} /><b>{c.name}</b></p>
          return (
            <li key={i} className="ck-flip ck-draw" data-old={turned || undefined} style={{ '--i': i % 3 } as React.CSSProperties} onClick={e => press(e, i)}>
              <div className="ck-inner">
                <div className="ck-side ck-true" inert={turned}>{who}<p className="ck-was"><span className="hidden">You may read: </span><s>{c.old}</s></p><p className="ck-is"><span className="chip go"><Icon name="check" size={14} line={2.8} />True now</span><span>{c.now}. <a href={c.url}>{c.host}</a></span></p></div>
                <div className="ck-side ck-false" aria-hidden="true">{who}<p className="ck-is"><span className="chip stop"><Icon name="cross" size={14} line={2.8} />You may read</span><span>{c.old}</span></p></div>
              </div>
              <button type="button" className="ck-turn" onClick={() => turn(i)} aria-pressed={turned} aria-label={`${c.name}: show ${turned ? 'what is true now' : 'the old advice'}`}><Icon name="again" size={17} line={2.2} /></button>
            </li>)
        })}
      </ol>
    </div>
  )
}
