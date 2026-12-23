import { memo } from 'react'
import { HEADINGS, WHO } from '@/lib/pick.ts'
import { quoteLink } from '@/lib/quote.ts'
import type { Audience, Question, SourceKind } from '@/lib/schema.ts'
import { Icon } from '../ui/Icon.tsx'
import { Strip } from '../ui/Runway.tsx'
import { HostLogo, WHO_SAYS, words } from './Facts.tsx'
import { hostOf, type Fact, type Story } from './story.ts'

/** The two questions that decide the answer for each kind of user. */
const DECIDES: Record<Audience, Question[]> = { me: ['create_app', 'prerequisites'], pilot: ['pre_review_access', 'limits_before_review'], everyone: ['review_trigger', 'review_time'] }
/** The provider's own pages say it best. Within one kind the first one stays, so the text does not change while somebody reads it. */
const RANK: Record<SourceKind, number> = { official: 0, official_blog: 1, official_forum: 1, official_unconfirmed: 2, composio: 3, reported: 3 }
const best = (facts: Fact[]) => facts.reduce((a, b) => RANK[b.sourceKind] < RANK[a.sourceKind] ? b : a)

/** What the guide will answer, with the sentences that decide it as soon as they are found. The lanes stay in the fog until the guide is there. */
export const Goals = memo(function Goals({ groups, phase, thinks, looking, lost, site, logo, show }: Pick<Story, 'groups' | 'phase'> & { thinks: boolean; looking: Question[]; lost: boolean; site: string | null; logo: string | null; show: (question: Question) => void }) {
  const going = phase === 'working' || phase === 'which_site', none = (q: Question) => !going ? 'We found no sentence on it.' : phase === 'which_site' ? 'Starts when we know the website.' : !thinks ? 'Shown when this run ends.' : looking.includes(q) ? 'Nothing on the first reading, so the agent looks again.' : 'Nothing found yet.'
  return (
    <ul className="live-goals card glow">
      {WHO.map(([who, name]) => (
        <li key={who}>
          <h3>{name}<span>{going ? 'Not known yet' : phase === 'ready' && !lost ? 'See the guide' : 'Not known'}</span></h3>
          <Strip cell={null} thin />
          {DECIDES[who].map(q => {
            const facts = groups.find(g => g.question === q)?.facts, fact = facts && best(facts)
            return (
              <div key={q} className="live-slot">
                <h4>{HEADINGS[q]}</h4>
                {fact ? <>
                  <blockquote key={fact.id} className="live-in"><a href={quoteLink(fact.url, fact.quote)} target="_blank" rel="noreferrer">{words(fact.quote)}</a></blockquote>
                  <p className="live-src"><HostLogo host={hostOf(fact.url)} site={site} logo={logo} />{hostOf(fact.url)}{WHO_SAYS[fact.sourceKind]}{facts.length > 1 && <button type="button" className="link" onClick={() => show(q)}>{facts.length} sentences<span className="hidden">: {HEADINGS[q]}</span></button>}</p>
                </> : <p className="live-none"><Icon name="search" size={16} />{none(q)}</p>}
              </div>
            )
          })}
        </li>
      ))}
    </ul>
  )
})
