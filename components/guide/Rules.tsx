import type { ReactNode } from 'react'
import { ALSO } from '@/lib/pick.ts'
import type { GuideView } from '@/lib/view.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { Lines } from './Time.tsx'

const Sheet = ({ icon, tone, title, children }: { icon: IconName; tone?: string; title: string; children: ReactNode }) => <section className="g-sheet" data-tone={tone}><h3><Icon name={icon} size={22} />{title}</h3>{children}</section>

export const hasRules = (view: GuideView) => view.cannotUndo.length > 0 || view.aiRules.length > 0 || view.dataRules.length > 0 || view.alsoAsked.length > 0 || !!view.alsoElsewhere

/** What binds you: choices for good, rules on AI and data, and conditions that no step covers. */
export function Rules({ view }: { view: GuideView }) {
  return (
    <section id="rules" className="g-part" aria-labelledby="rules-title">
      <h2 id="rules-title">Rules to know before you build</h2>
      <div className="g-sheets">
        {view.cannotUndo.length > 0 && <Sheet icon="closed" tone="stop" title="Choices you cannot undo"><Lines lines={view.cannotUndo} most={6} /></Sheet>}
        {view.aiRules.length > 0 && <Sheet icon="agent" tone="agent" title="Rules for AI products"><Lines lines={view.aiRules} most={6} /></Sheet>}
        {view.dataRules.length > 0 && <Sheet icon="shield" title="Rules for the data you read">{!view.aiRules.length && <p>We found no rule that names AI. These bind an agent like any other app.</p>}<Lines lines={view.dataRules} most={6} /></Sheet>}
        {(view.alsoAsked.length > 0 || view.alsoElsewhere) && (
          <Sheet icon="key" title={`${view.name} also asks for this`}>
            {view.alsoAsked.length > 0 && <p>These conditions stand on the same pages, but no step covers them. Check which ones apply to you.</p>}
            <Lines lines={view.alsoAsked} most={ALSO} />
            {view.alsoElsewhere && <p className="small soft">{view.alsoElsewhere}</p>}
          </Sheet>
        )}
      </div>
    </section>
  )
}
