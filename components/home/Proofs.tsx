import Link from 'next/link'
import { Count } from '../ui/Count.tsx'
import './lower.css'

/** Our own numbers, painted on four runways as you see them on the approach. What is still open stands at the hold line. */
export function Proofs({ proof, open }: { proof: [string, string][]; open: string }) {
  return (
    <section className="proofs" aria-labelledby="proof-title">
      <h2 id="proof-title">What we checked, and what is still open</h2>
      <dl>{proof.map(([n, words]) => <div key={words}><dt><span className="tar"><Count to={Number(n)} /></span></dt><dd>{words}</dd></div>)}</dl>
      <div className="short"><p>{open}</p><Link className="btn" href="/checked">See the tests, the corrections and our mistakes</Link></div>
    </section>
  )
}
