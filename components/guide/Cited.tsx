'use client'
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import type { Proof } from '@/lib/view.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'

type Shelf = { all: Record<string, Proof>; number: Map<string, number>; shown: string | null; show: (ids: string[], from: HTMLElement, cite: string) => void; /** The quote beside the pointer, before anybody clicks. */ peek: (id: string | null, from?: HTMLElement) => void }
const Shelf = createContext<Shelf>({ all: {}, number: new Map(), shown: null, show: () => {}, peek: () => {} })

const SIGN: Record<Proof['kind'], IconName> = { says: 'quote', blog: 'quote', composio: 'quote', forum: 'users', tested: 'check', seen: 'search' }
const plain = (quote: string) => quote.replace(/^["“]|["”]$/g, '')
const OURS = (p: Proof) => p.kind === 'tested' || p.kind === 'seen'

/** One source in the list at the end of the page: the exact sentence, where it stands, when it was read. */
export function Source({ proof, no }: { proof: Proof; no: number }) {
  return (
    <figure className="g-source">
      <span className="g-no num" aria-hidden="true">{no}</span>
      <p>{proof.statement}</p>
      <blockquote>{proof.kind === 'tested' ? proof.quote : <q>{plain(proof.quote)}</q>}</blockquote>
      <figcaption>
        {proof.label}. {proof.link ? <a href={proof.link} target="_blank" rel="noreferrer">{proof.page}</a> : proof.page}{proof.host && `, ${proof.host}`}. {proof.kind === 'tested' ? 'Done' : 'Read'} on {proof.read}.{proof.about && ` About: ${proof.about}.`}{proof.note && ` ${proof.note}`}
        {proof.link && <span className="g-print">{proof.link.replace(/#.*$/, '')}</span>}
      </figcaption>
    </figure>
  )
}

/** Holds all sources of a page and the one panel that shows them. `how` is the guide's own sentence about how its quotes were checked. */
export function Proofs({ all, order, how, children }: { all: Record<string, Proof>; order: string[]; how: string; children: ReactNode }) {
  const [open, setOpen] = useState<{ ids: string[]; at: number; cite: string } | null>(null), box = useRef<HTMLDialogElement>(null), from = useRef<HTMLElement | null>(null)
  const number = useMemo(() => new Map(order.map((id, i) => [id, i + 1])), [order])
  const [seen, setSeen] = useState<{ id: string; x: number; y: number; up: boolean } | null>(null), wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const peek = useCallback((id: string | null, source?: HTMLElement) => {
    clearTimeout(wait.current)
    if (!id || !source) return setSeen(null)
    wait.current = setTimeout(() => { const at = source.getClientRects()[0], up = at.top > innerHeight * .55; setSeen({ id, up, x: Math.max(12, Math.min(at.left - 16, innerWidth - 420)), y: up ? at.top - 10 : at.bottom + 10 }) }, 160)
  }, [])
  useEffect(() => { if (!seen) return; const off = () => setSeen(null); addEventListener('scroll', off, { passive: true, once: true }); return () => removeEventListener('scroll', off) }, [seen])
  const show = useCallback((ids: string[], source: HTMLElement, cite: string) => { from.current = source; peek(null); setOpen({ ids, at: 0, cite }) }, [peek])
  const shelf = useMemo(() => ({ all, number, show, peek, shown: open?.cite ?? null }), [all, number, show, peek, open?.cite])
  const isOpen = open !== null
  useEffect(() => { if (isOpen && !box.current?.open) box.current?.showModal() }, [isOpen])
  function closed() { setOpen(null); from.current?.focus({ preventScroll: true }) }
  const turn = (by: number) => setOpen(o => o && { ...o, at: Math.min(Math.max(o.at + by, 0), o.ids.length - 1) })
  const keys = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1) }
  const p = open && all[open.ids[open.at]]
  return (
    <Shelf value={shelf}>
      {children}
      {seen && !open && all[seen.id] && <div className="g-peek" aria-hidden="true" data-up={seen.up || undefined} style={{ left: seen.x, top: seen.y }}><q>{(q => q.length > 230 ? `${q.slice(0, 215).replace(/\s+\S*$/, '')} …` : q)(plain(all[seen.id].quote))}</q><span>{all[seen.id].page}{all[seen.id].host && `, ${all[seen.id].host}`}. Click for the details.</span></div>}
      <dialog ref={box} className="g-panel" aria-labelledby="g-panel-title" onClose={closed} onKeyDown={keys} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        {p && open && (
          <div className="g-panel-in">
            <header>
              <h2 id="g-panel-title"><Icon name={SIGN[p.kind]} size={20} />{p.label}</h2>
              <button type="button" className="g-round" aria-label="Close" onClick={() => box.current?.close()}><Icon name="cross" size={20} /></button>
            </header>
            <div className="g-panel-text" aria-live="polite"><div key={p.id} className="g-sheet-of-paper">
              <blockquote className={plain(p.quote).length > 260 ? 'long' : undefined}>{p.kind === 'tested' ? p.quote : <q>{plain(p.quote)}</q>}</blockquote>
              {p.link && <a className="btn" href={p.link} target="_blank" rel="noreferrer">{p.link.includes(':~:text=') ? 'Open the page at this sentence' : 'Open the page'}<Icon name="out" size={17} /></a>}
              <dl>
                <div><dt>In this guide it says</dt><dd>{p.statement}</dd></div>
                <div><dt>{OURS(p) ? 'Where' : 'Page'}</dt><dd>{p.page}{p.host && <span className="soft"> on {p.host}</span>}</dd></div>
                <div><dt>{p.kind === 'tested' ? 'Done on' : 'Read on'}</dt><dd>{p.read}</dd></div>
                {p.about && <div><dt>About</dt><dd>{p.about}</dd></div>}
                {p.note && <div><dt>Keep in mind</dt><dd>{p.note}</dd></div>}
                {!OURS(p) && <div><dt>How this guide was checked</dt><dd>{how}</dd></div>}
              </dl>
            </div></div>
            {open.ids.length > 1 && (
              <footer>
                <button type="button" className="btn quiet" disabled={open.at === 0} onClick={() => turn(-1)}><span className="g-back"><Icon name="chevron" /></span>Previous</button>
                <span className="num">{open.at + 1} of {open.ids.length}</span>
                <button type="button" className="btn quiet" disabled={open.at === open.ids.length - 1} onClick={() => turn(1)}>Next<Icon name="chevron" /></button>
              </footer>
            )}
          </div>
        )}
      </dialog>
    </Shelf>
  )
}

/** A sentence and its sources. The label opens the panel. Without JavaScript it leads to the same source in the list at the end of the page. */
export function Cited({ ids, children, as: Tag = 'div' }: { ids: string[]; children: ReactNode; as?: 'div' | 'span' | 'p' }) {
  const { all, number, show, peek, shown } = useContext(Shelf), me = useId(), found = [...new Set(ids)].map(id => all[id]).filter(Boolean)
  if (!found.length) return <Tag>{children}</Tag>
  const names = [...new Set(found.map(p => p.label))], label = names.slice(0, 2).join(', ') + (names.length > 2 ? ' and more' : '') + (found.length > names.length ? ` (${found.length})` : '')
  function open(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault(); show(found.map(p => p.id), e.currentTarget, me)
  }
  return (
    <Tag>
      {children}{' '}
      <a href={`#${found[0].id}`} className="g-cite" data-on={shown === me || undefined} aria-haspopup="dialog" aria-label={`${label}. Source for: ${found[0].statement}`} onClick={open} onPointerEnter={e => { if (e.pointerType === 'mouse') peek(found[0].id, e.currentTarget) }} onPointerLeave={() => peek(null)}>
        <Icon name={SIGN[found[0].kind]} size={13} line={2.2} /><span>{label}</span><span className="g-print" aria-hidden="true">[{found.map(p => number.get(p.id)).filter(Boolean).join(', ')}]</span>
      </a>
    </Tag>
  )
}
