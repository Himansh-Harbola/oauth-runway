'use client'
import { useId, useState } from 'react'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { fly } from './fly.ts'

export function CopyButton({ text, label, className = 'btn', icon = 'copy', size = 18, then = 'Copied', takesOff = false }: { text: string | (() => string); label: string; className?: string; icon?: IconName; size?: number; /** What it says once it worked. */ then?: string; takesOff?: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function copy(from: Element) {
    try { await navigator.clipboard.writeText(typeof text === 'string' ? text : text()); setState('copied'); if (takesOff) fly(from) } catch { setState('failed') }
    setTimeout(() => setState('idle'), 2200)
  }
  return <button type="button" className={className} data-state={state} onClick={e => copy(e.currentTarget)}><Icon name={state === 'copied' ? 'check' : state === 'failed' ? 'alert' : icon} size={size} /><span aria-live="polite">{state === 'copied' ? then : state === 'failed' ? 'Copy failed: select the text' : label}</span></button>
}

/** A value to paste somewhere else, exactly as it must be. */
export function Value({ label, value, code }: { label: string; value: string; code?: boolean }) {
  const id = useId()
  return (
    <div className="g-value" data-code={code || undefined} role="group" aria-labelledby={id}>
      <p id={id}>{label}</p>
      <CopyButton text={value} label="Copy" className="btn" size={16} />
      {code ? <pre tabIndex={0}>{value}</pre> : <code>{value}</code>}
    </div>
  )
}
