const PLANE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M22.8 12c0 .9-1.6 1.6-3.5 1.6h-4.2l-5 7.9H7.8l2.2-7.9H5.7L4 15.9H2.2L3.3 12 2.2 8.1H4l1.7 2.3H10L7.8 2.5h2.3l5 7.9h4.2c1.9 0 3.5.7 3.5 1.6z"/></svg>'

/** Something succeeded: a plane rolls away from it and climbs out of the page, and one more leaves in the sky at the top. */
export function fly(from: Element | null | undefined) {
  dispatchEvent(new Event('takeoff'))
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const at = from.getBoundingClientRect(), plane = document.createElement('span'), x = at.right - 26, away = innerWidth - x + 90, up = -at.top - 110, run = Math.min(190, away / 3)
  plane.className = 'g-fly'; plane.innerHTML = PLANE
  plane.style.left = `${x}px`; plane.style.top = `${at.top + at.height / 2 - 15}px`
  document.body.append(plane)
  const gone = () => plane.remove()
  plane.animate([
    { transform: 'translate(0, 0) rotate(0) scale(.7)', opacity: 0 }, { transform: 'translate(14px, 0) rotate(0) scale(1)', opacity: 1, offset: .1 },
    { transform: `translate(${run}px, 0) rotate(0) scale(1.1)`, offset: .42, easing: 'cubic-bezier(.4, 0, .9, .6)' }, { transform: `translate(${away}px, ${up}px) rotate(-30deg) scale(2.1)`, opacity: 1 },
  ], { duration: 1700, easing: 'cubic-bezier(.5, 0, .9, .8)' }).finished.then(gone, gone)
}
