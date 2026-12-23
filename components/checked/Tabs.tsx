'use client'
import { useState, type ReactNode } from 'react'
import { smooth } from '../ui/smooth.ts'

/** One of several views at a time. All of them are in the page, and all of them are printed. */
export function Tabs({ label, tabs }: { label: string; tabs: { name: string; view: ReactNode }[] }) {
  const [at, setAt] = useState(0)
  return (
    <div className="ck-tabs">
      <div className="seg" role="group" aria-label={label}>{tabs.map((t, i) => <button key={t.name} type="button" aria-pressed={at === i} onClick={() => smooth(() => setAt(i))}>{t.name}</button>)}</div>
      {tabs.map((t, i) => <div key={t.name} className="ck-view" hidden={at !== i}>{t.view}</div>)}
    </div>
  )
}
