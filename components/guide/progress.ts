import { useEffect, useState } from 'react'

export type Progress = { done: string[]; sent: string | null }
/** Kept in this browser only. Nobody else sees how far you are. */
export function useProgress(key: string): [Progress, (next: Progress) => void] {
  const [progress, set] = useState<Progress>({ done: [], sent: null })
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Progress | null; if (saved) set(saved) } catch { /* A blocked or broken store only means a fresh checklist. */ } }, [key])
  return [progress, next => { set(next); try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* As above. */ } }]
}

const PER: Record<string, number> = { day: 1, week: 7, month: 30.4, year: 365 }
/** The last day a stage may take. Weekdays only for business days; public holidays are not known here. */
export function after(start: Date, most: number, unit: string): Date {
  const date = new Date(start)
  if (unit === 'business_day') { for (let left = most; left > 0;) { date.setDate(date.getDate() + 1); if (date.getDay() % 6) left-- } return date }
  date.setDate(date.getDate() + Math.ceil(unit === 'hour' ? most / 24 : unit === 'minute' ? 0 : most * (PER[unit] ?? 1)))
  return date
}
export const longDay = (date: Date) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
