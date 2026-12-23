import { describe, expect, it } from 'vitest'
import { linksIn } from '../lib/pages.ts'
import type { Candidate } from '../lib/pipeline/discover.ts'
import { byWords } from '../lib/pipeline/select.ts'
import { htmlToText } from '../lib/text.ts'

/** The server answers everybody from one thread. In a live run, one pattern once kept it busy for 45 seconds over a long search excerpt. */
const within = (ms: number, job: () => unknown) => { const start = performance.now(); job(); expect(performance.now() - start).toBeLessThan(ms) }
const fill = (unit: string, size: number) => unit.repeat(Math.ceil(size / unit.length))

describe('nothing that a page contains may stop the server', () => {
  it('sixty pages with long excerpts are put in order at once', () => {
    const page = (i: number): Candidate => ({ id: `u${i}`, url: `https://docs.quillbox.com/${i}`, title: `Page ${i}`, excerpt: fill('The API lets a developer read what a user wrote in the app. ', 6000), source: 'official', developerHost: null, score: i % 7 })
    within(1500, () => expect(byWords(Array.from({ length: 60 }, (_, i) => page(i))).length).toBeGreaterThan(5))
  })
  it.each(['<a href="', '<!-- ', '<script>', '<svg ', '<', '<div class="x" ', '<meta property="a" '])('a page full of %s that never ends', unit => within(3000, () => { const html = fill(unit, 800_000); htmlToText(html); linksIn(html, 'https://quillbox.com/') }))
  it('reads a proper page as before', () => {
    expect(htmlToText('<!-- a --><p>One <b>two</b></p><script>if (a < b) x("</p>")</script><style>p{}</style><p>Three</p><!-- open')).toBe('One two\nThree\n<!-- open')
    expect(linksIn('<a class="x" href="/a">First</a> and <a href="https://quillbox.com/b?x=1&amp;y=2"><span>Second</span></a> <a href="#top">Top</a> <a href="/c">never closed', 'https://quillbox.com/')).toEqual([{ href: 'https://quillbox.com/a', text: 'First' }, { href: 'https://quillbox.com/b?x=1&y=2', text: 'Second' }])
  })
})
