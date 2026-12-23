import type { ReactNode } from 'react'

/** Our own small set of drawings, all on the same 24 by 24 grid with the same line. A word always stands beside them, so screen readers skip them. */
const DRAWN = {
  search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m15.8 15.8 4.7 4.7" /></>,
  right: <path d="M4 12h15.5M13.5 6l6 6-6 6" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  down: <path d="m6 9.5 6 6 6-6" />,
  out: <path d="M14 4.5h5.5V10M19.5 4.5 11 13M17.5 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4" />,
  copy: <><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5" /><path d="M15.5 5.5V5A1.5 1.5 0 0 0 14 3.5H5.5A2 2 0 0 0 3.5 5.5V14A1.5 1.5 0 0 0 5 15.5h.5" /></>,
  link: <path d="M10.2 13.8a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.4 1.4M13.8 10.2a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.4-1.4" />,
  check: <path d="m5 12.7 4.7 4.7L19.5 7.5" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.3V12l3.3 2" /></>,
  wait: <path d="M6 3.5h12M6 20.5h12M7.7 3.5V7c0 2.3 4.3 3.2 4.3 5s-4.3 2.7-4.3 5v3.5M16.3 3.5V7c0 2.3-4.3 3.2-4.3 5s4.3 2.7 4.3 5v3.5" />,
  you: <><circle cx="12" cy="7.8" r="4" /><path d="M4.5 20.5c.7-4 3.5-6 7.5-6s6.8 2 7.5 6" /></>,
  users: <><circle cx="9" cy="8.3" r="3.5" /><path d="M2.5 19.5c.6-3.5 3-5.3 6.5-5.3s5.9 1.8 6.5 5.3M15.5 5.1a3.5 3.5 0 0 1 0 6.4M18 14.7c1.9.8 3.1 2.4 3.5 4.8" /></>,
  agent: <><rect x="4" y="8" width="16" height="11.5" rx="3.5" /><path d="M12 8V4M9 12.7v2M15 12.7v2M1.5 12.5v3M22.5 12.5v3" /></>,
  building: <path d="M5 20.5v-16A1 1 0 0 1 6 3.5h8a1 1 0 0 1 1 1v16M15 9.5h3a1 1 0 0 1 1 1v10M3 20.5h18M8.5 7.5h3M8.5 11.5h3M8.5 15.5h3" />,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.3 3.8 5.1 3.8 8.5s-1.2 6.2-3.8 8.5c-2.6-2.3-3.8-5.1-3.8-8.5S9.4 5.8 12 3.5z" /></>,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="M11 12.5 19.5 4M16 7.5l3 3" /></>,
  card: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 10h18M7 15h3.5" /></>,
  alert: <path d="M12 9.3v4.4M12 17v.1M10.6 4.3 2.9 17.7a1.6 1.6 0 0 0 1.4 2.4h15.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.3a1.6 1.6 0 0 0-2.8 0z" />,
  closed: <><circle cx="12" cy="12" r="8.5" /><path d="m6.2 6.2 11.6 11.6" /></>,
  page: <path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8zM14 3.5V8h4.5M9 12.5h6M9 16h4" />,
  quote: <path d="M9.5 6.5C6.5 7.5 5 9.6 5 12.5V17h5v-5H7.5c0-1.7.8-2.8 2.5-3.5M18.5 6.5c-3 1-4.5 3.1-4.5 6V17h5v-5h-2.5c0-1.7.8-2.8 2.5-3.5" />,
  shield: <path d="M12 3.5 5 6v5.5c0 4.3 2.7 7.3 7 9 4.3-1.7 7-4.7 7-9V6zM9 12l2.2 2.2L15.3 10" />,
  again: <path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4.3h-4.3" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
  terminal: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="m7 9.5 3 2.5-3 2.5M12.5 15H17" /></>,
  tower: <path d="M8 9h8l-1.2 5H9.2zM6.5 5.5h11L16 9H8zM12 5.5V2.5M10 14v7M14 14v7M7.5 21h9" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
} satisfies Record<string, ReactNode>
export type IconName = keyof typeof DRAWN

export const Icon = ({ name, size = 18, line = 1.9 }: { name: IconName; size?: number; line?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{DRAWN[name]}</svg>
)

/** Seen from above, ready to go. It stands where users can connect. */
export const Plane = ({ size = 20 }: { size?: number }) => (
  <svg className="plane" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M22.8 12c0 .9-1.6 1.6-3.5 1.6h-4.2l-5 7.9H7.8l2.2-7.9H5.7L4 15.9H2.2L3.3 12 2.2 8.1H4l1.7 2.3H10L7.8 2.5h2.3l5 7.9h4.2c1.9 0 3.5.7 3.5 1.6z" />
  </svg>
)

/** The mark of the site: a runway on a yellow sign. */
export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
    <rect width="32" height="32" rx="8" fill="#ffc92e" />
    <path d="M13.2 5h5.6L25 27H7z" fill="#15130a" />
    <path d="M16 8v3.2M16 14v4M16 21.3v4.2" stroke="#ffc92e" strokeWidth="2.1" />
  </svg>
)
