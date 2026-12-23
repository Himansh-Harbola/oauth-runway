import type { BoardCell } from '@/lib/view.ts'

/** One squeezed scale for every runway on the site: each fifth of the width is a longer stretch than the one before, so an hour and three months both fit. */
const STOPS = [0, 1 / 24, 1, 7, 30.4, 91.3]
export const MARKS = ['1 hour', '1 day', '1 week', '1 month', '3 months']
/** Where a moment falls, in percent of the width. */
export const at = (days: number) => { const i = STOPS.findIndex((s, n) => n > 0 && days <= s); return i < 0 ? 100 : (i - 1 + (days - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1])) * 20 }

/** Moments worth standing on, in days, with their words. */
export const MOMENTS: [number, string][] = [
  [15 / 1440, '15 minutes'], [30 / 1440, '30 minutes'], [45 / 1440, '45 minutes'], [1 / 24, '1 hour'], [2 / 24, '2 hours'], [3 / 24, '3 hours'], [4 / 24, '4 hours'], [6 / 24, '6 hours'], [8 / 24, '8 hours'], [12 / 24, '12 hours'], [18 / 24, '18 hours'],
  [1, '1 day'], [2, '2 days'], [3, '3 days'], [4, '4 days'], [5, '5 days'], [6, '6 days'], [7, '1 week'], [10, '10 days'], [14, '2 weeks'], [17, '17 days'], [21, '3 weeks'], [25, '25 days'],
  [30.4, '1 month'], [35, '5 weeks'], [42, '6 weeks'], [49, '7 weeks'], [56, '8 weeks'], [63, '9 weeks'], [70, '10 weeks'], [77, '11 weeks'], [84, '12 weeks'], [91.3, '3 months'],
]
/** The moment nearest to a point on the scale, as its place in the list above. */
export const nearest = (percent: number) => MOMENTS.reduce((best, m, i) => Math.abs(at(m[0]) - percent) < Math.abs(at(MOMENTS[best][0]) - percent) ? i : best, 0)

/** Where your work ends and where the wait ends. A wait without a published length runs a fixed stretch and fades out. */
export function reach(cell: BoardCell): { work: number; end: number } {
  if (cell.state === 'stop' || cell.state === 'unknown') return { work: 0, end: 0 }
  const work = Math.max(at(cell.work), 3)
  return { work, end: cell.state === 'open' ? Math.min(work + 34, 100) : cell.wait === null ? work : Math.max(at(cell.work + cell.wait), work + 2.5) }
}
