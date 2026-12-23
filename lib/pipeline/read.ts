import { aboutBuilding, siteOf, sourceOf } from '../official.ts'
import { canonical, isGone, needsBrowser, pool, readPage, withText } from '../pages.ts'
import { copiesWith } from '../search.ts'
import { trimToRelevant } from '../text.ts'
import type { ReadPage, Run } from './context.ts'

/** Opens the chosen pages, six at a time. A page that could not be read is listed as such, never dropped in silence. */
const ENOUGH_EXCERPT = 300, REVIEWS = /\b(?:review|approv|verif|submi|publish)/i
export async function read(run: Run, chosen: { url: string; title: string; excerpt: string }[], already: ReadPage[] = []): Promise<ReadPage[]> {
  const opened = await pool(chosen, 6, async c => run.opened.get(canonical(c.url)) ?? readPage(c.url, { signal: run.signal }))
  // Pages that stay empty without a browser are read from the search service's own copy, or at least from its excerpt.
  const empty = opened.flatMap((page, i) => needsBrowser(page) ? [chosen[i].url] : []), copies = empty.length ? await copiesWith(run.services, empty, { sessionId: run.boundary, signal: run.signal }) : new Map()
  opened.forEach((page, i) => {
    const copy = copies.get(chosen[i].url)
    if (copy && copy.text.length > chosen[i].excerpt.length) opened[i] = withText(page, copy.text, copy.title, copy.copiedAt)
    else if (page.via === 'unreadable' && !isGone(page) && chosen[i].excerpt.length >= ENOUGH_EXCERPT) opened[i] = withText(page, chosen[i].excerpt, chosen[i].title)
  })
  for (const page of opened) if (sourceOf(page.finalUrl, run.subject.sites) === 'official') for (const link of page.links) run.subject.sites.addRelated(link.href)
  const seen = new Set(already.flatMap(p => [canonical(p.finalUrl), p.text])), pages: ReadPage[] = []
  opened.forEach((page, i) => {
    const where = canonical(page.finalUrl), ok = page.via !== 'unreadable', words = ok ? page.text.split(/\s+/).length : 0
    run.opened.set(canonical(chosen[i].url), page)
    if (seen.has(where) || (ok && seen.has(page.text))) return
    seen.add(where); if (ok) seen.add(page.text)
    const title = page.title || chosen[i].title, sourceKind = sourceOf(page.finalUrl, run.subject.sites)
    run.coverage.pages.push({ url: page.finalUrl, title, status: page.status, via: page.via, sourceKind, words, reason: page.reason })
    run.tell({ type: 'page', url: page.finalUrl, title, ok, words, reason: ok ? null : page.reason })
    if (!ok) { if (sourceKind.startsWith('official') && aboutBuilding(page.finalUrl) && REVIEWS.test(`${new URL(page.finalUrl).pathname} ${title}`.replace(/_/g, ' '))) run.coverage.unreadReviewPage = true; return }
    pages.push({ ...page, title, id: `p${already.length + pages.length + 1}`, forModel: trimToRelevant(page.text) })
  })
  return pages
}

/** A sign-in made for one kind of device. Strava prints /oauth/mobile/authorize next to /oauth/authorize, and a server needs the plain one. */
const DEVICE = /\/(?:mobile|native|device|ios|android)\//i
/** The address where a user says yes, as printed in the provider's own docs. Used by "check my setup". */
export function authorizeUrlIn(pages: ReadPage[], run: Pick<Run, 'subject'>): string | null {
  const seen = new Map<string, number>()
  for (const page of pages) for (const [found] of page.text.matchAll(/https:\/\/[a-z0-9.-]+\/[^\s"'<>()[\]{}`,;?&\\]*?(?:authori[sz]e|oauth2?\/(?:v\d(?:\.\d)?\/)?auth|dialog\/oauth|connect\/oauth2?)(?![a-z-])/gi)) {
    const site = siteOf(found)
    if (site && run.subject.sites.standing(site) !== 'reported') seen.set(found, (seen.get(found) ?? 0) + 1)
  }
  // "https://app.example.com/oauth?client_id=..." carries no word such as "authorize". The client ID in the query says what it is.
  if (!seen.size) for (const page of pages) for (const [, found] of page.text.matchAll(/(https:\/\/[a-z0-9.-]+\/[^\s"'<>()[\]{}`,;?&\\]*)\?(?:[a-z_]+=[^\s"'<>&]*&)*client_id=/gi)) {
    const site = siteOf(found)
    if (site && !/token/i.test(found) && run.subject.sites.standing(site) !== 'reported') seen.set(found, (seen.get(found) ?? 0) + 1)
  }
  return [...seen].sort((a, b) => Number(DEVICE.test(a[0])) - Number(DEVICE.test(b[0])) || b[1] - a[1])[0]?.[0] ?? null
}
