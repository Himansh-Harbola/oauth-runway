export const SKIES = ['dawn', 'day', 'dusk', 'night'] as const
/** The same rule as below, for a page that React builds in the browser, such as "not found": there the script in the head does not run. */
export function skyNow(): string {
  let kept: string | null = null
  try { kept = localStorage.getItem('sky') } catch { /* Then the clock decides. */ }
  if (SKIES.includes(kept as 'day')) return kept!
  const hour = new Date().getHours()
  return matchMedia('(prefers-color-scheme: dark)').matches ? hour > 15 && hour < 20 ? 'dusk' : 'night' : hour > 4 && hour < 9 ? 'dawn' : 'day'
}
/** Runs before the first paint, so a page never flashes in the wrong colours. Without a choice, the sky follows the system's light or dark and the clock. */
export const KEEP_LOOK = `(function(){var d=document.documentElement,s;try{s=localStorage.getItem('sky')}catch(e){}if(!/^(dawn|day|dusk|night)$/.test(s||'')){var h=new Date().getHours();s=matchMedia('(prefers-color-scheme: dark)').matches?(h>15&&h<20?'dusk':'night'):(h>4&&h<9?'dawn':'day')}d.dataset.sky=s})()`
