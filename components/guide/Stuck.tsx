'use client'
import { useState } from 'react'
import { explain } from '@/lib/stuck.ts'
import type { GuideView } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { Cited } from './Cited.tsx'

/** "What does the screen say?" The pasted text never leaves the page. */
export function Stuck({ view }: { view: GuideView }) {
  const [text, setText] = useState(''), help = explain(text, view.blockers)
  return (
    <section className="g-box g-stuck no-print" aria-labelledby="stuck">
      <h3 id="stuck"><Icon name="search" size={20} />Stuck on a screen?</h3>
      <p>Paste what it says. It stays in your browser.</p>
      <textarea className="field" rows={2} aria-label="What the screen says" placeholder="For example: redirect_uri_mismatch" value={text} onChange={e => setText(e.target.value)} />
      <div aria-live="polite">
        {help.map(h => <div key={h.title} className="g-help"><p><b>{h.title}</b></p><p>{h.cause}</p><Cited ids={h.proof}><b>Fix:</b> {h.fix}</Cited>{h.general && <p className="tiny soft">General OAuth advice, not from {view.name}&apos;s pages.</p>}</div>)}
        {text.trim().length > 7 && !help.length && <p>We do not know this one. <a href="#wrong">What usually goes wrong</a> covers what {view.name} documents, or ask them by email.</p>}
      </div>
    </section>
  )
}
