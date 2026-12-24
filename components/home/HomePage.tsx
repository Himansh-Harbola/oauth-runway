import type { Answer } from '@/lib/answer.ts'
import type { BoardEntry } from '@/lib/library.ts'
import { Nav } from '../Nav.tsx'
import { Sky } from '../ui/Sky.tsx'
import { Board, type Grades } from './Board.tsx'
import { Finder } from './Finder.tsx'
import { How } from './How.tsx'
import { Proofs } from './Proofs.tsx'
import { Wall } from './Wall.tsx'
import { wallApps } from './wall.ts'
import './home.css'

export type HomeProps = { rows: BoardEntry[]; start: Answer; tries: { name: string; logo: string | null }[]; apps: string; grades: Grades; proof: [string, string][]; open: string }

export function HomePage({ rows, start, tries, apps, grades, proof, open }: HomeProps) {
  return (
    <>
      <header className="band open">
        <Sky open />
        <div className="wrap">
          <Nav />
          <div className="hero">
            <h1>How long until your users can connect?</h1>
            <p className="lede">Name an app. You get the work you do, the wait its provider adds, and what to do first, each with the sentence it came from.</p>
          </div>
          <Finder start={start} tries={tries} />
        </div>
      </header>
      <main id="content" className="wrap">
        <section id="library" className="library" aria-labelledby="library-title">
          <div className="top"><h2 id="library-title">{new Set(rows.map(r => r.id)).size} apps are ready to read</h2><p className="soft">Sorted by how soon the people you choose can connect. For any other app, use the box above: Composio&apos;s catalog gives a first answer for {apps} apps, and the agent investigates the rest.</p></div>
          <Board rows={rows} grades={grades} />
          <p className="under">Lanes show the longest time since you start, on a squeezed scale so an hour and three months both fit. Work is our estimate. Waits are the provider&apos;s own published figures; where a review has several stages, the total is our sum.</p>
        </section>
        <Wall apps={wallApps()} total={apps} />
        <How />
        <Proofs proof={proof} open={open} />
      </main>
    </>
  )
}
