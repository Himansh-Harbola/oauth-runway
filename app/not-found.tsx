import type { Metadata } from 'next'
import Link from 'next/link'
import { Finder } from '@/components/home/Finder.tsx'
import { Nav } from '@/components/Nav.tsx'
import { Sky } from '@/components/ui/Sky.tsx'
import '@/components/home/home.css'
import '@/components/checked/lost.css'

export const metadata: Metadata = { title: 'No guide here' }

/** An address without a guide is an airfield without a runway: the search box brings the field, and nothing stands on it until an app is named. */
export default function NotFound() {
  return (
    <div className="band open lost">
      <Sky open />
      <div className="wrap">
        <Nav />
        <main id="content" className="hero">
          <h1>There is no guide at this address</h1>
          <p className="lede">The link may be mistyped, or the guide was made on a copy of this site that has since been cleared. Look the app up again and you will have it back in a few minutes. Or <Link href="/#library">see all guides</Link>.</p>
          <Finder />
        </main>
      </div>
    </div>
  )
}
