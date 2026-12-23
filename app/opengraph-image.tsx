import { drawn, SIZE } from '@/components/checked/share.tsx'
import { linesOf } from '@/lib/answer.ts'
import { library, titleOf } from '@/lib/library.ts'

/** What a chat shows for the site itself: the question, and one real answer as the example. */

export const alt = 'OAuth Runway: how long until your users can connect? With the answer for Slack as an example'
export const size = SIZE
export const contentType = 'image/png'

export default function Image() {
  const guide = library().get('slack')
  return drawn({ title: 'How long until your users can connect?', question: 'Name an app. See your work, the wait and what to do first.', label: guide && `Example: ${titleOf(guide)}`, lines: guide ? linesOf(guide) : [] })
}
