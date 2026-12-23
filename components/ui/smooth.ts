import { flushSync } from 'react-dom'

/** Runs a change so that things glide to their new place. Where the browser cannot do that, or the reader wants no motion, it just happens. */
export function smooth(change: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  document.startViewTransition(() => flushSync(change))
}
