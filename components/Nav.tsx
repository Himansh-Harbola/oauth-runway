import Link from 'next/link'
import { ThemeSwitch } from './ThemeSwitch.tsx'
import { Mark } from './ui/Icon.tsx'

export function Nav({ here }: { here?: 'checked' }) {
  return (
    <nav className="nav" aria-label="Main">
      <Link className="home" href="/" aria-label="OAuth Runway, home"><Mark /><span>OAuth Runway</span></Link>
      <Link href="/#library">Guides</Link>
      <Link href="/checked" aria-current={here === 'checked' ? 'page' : undefined}>What we checked</Link>
      <a className="far" href="/llms.txt">For agents</a>
      <ThemeSwitch />
    </nav>
  )
}
