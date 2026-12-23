import { drawn, SIZE } from '@/components/checked/share.tsx'
import { linesOf } from '@/lib/answer.ts'
import { library, logoOf, titleOf } from '@/lib/library.ts'
import type { Guide } from '@/lib/schema.ts'
import { store } from '@/lib/store.ts'

/** What a chat shows when somebody pastes the link of a guide: the same lanes as on the page. */

export const dynamic = 'force-dynamic'
export const alt = 'How long until users can connect: for you, for your first customers and for anyone'
export const size = SIZE
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, guide = library().get(id) ?? (/^[a-z0-9-]{3,80}$/.test(id) ? await store().get<Guide>(`guide:${id}`) : null)
  const lines = guide ? linesOf(guide) : [], question = 'How long until your users can connect?'
  // A guide that is still being made has the same address, so the picture says what is true for both.
  if (!guide || !lines.length) return drawn({ title: guide ? titleOf(guide) : 'OAuth setup guide', question, lines: [{ who: 'Your users', big: 'Not ready yet', small: 'an agent may still be looking into this app', cell: null }], foot: 'Work you do, wait the provider adds, and what to do first' })
  return drawn({ title: titleOf(guide), question, logo: logoOf(guide), app: guide.app.name, lines })
}
