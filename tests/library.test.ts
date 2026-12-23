import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'

/** The library is meant to be rebuilt by anyone, without a key. A changed prompt, fact or rule breaks that without a sound, so it is checked here. */
const slugs = readdirSync('library').map(f => f.replace('.json', '')), out = mkdtempSync(join(tmpdir(), 'library-'))
let log = ''
beforeAll(() => {
  const { LLM_PROVIDER: _, REPLAY_DIR: __, ...env } = process.env
  log = execFileSync(process.execPath, ['scripts/library.ts'], { env: { ...env, GUIDES_DIR: out }, encoding: 'utf8' })
}, 60_000)
afterAll(() => rmSync(out, { recursive: true, force: true }))

it('what a review found missing is in the guide: every added fact is told by a sentence, and no added sentence was removed', () => {
  const added = slugs.map(slug => ({ slug, more: JSON.parse(readFileSync(`library/${slug}.json`, 'utf8')).added?.claims as { id: string }[] | undefined })).filter(a => a.more)
  expect(added.map(a => a.slug).sort()).toEqual(['docusign', 'github', 'google', 'hubspot', 'linkedin', 'microsoft', 'notion', 'shopify', 'slack', 'spotify'])
  for (const { slug, more } of added) { const guide = JSON.parse(readFileSync(`guides/${slug}.json`, 'utf8')) as { claims: { id: string }[]; draft: unknown; computed: { removed: { text: string }[] } }, told = JSON.stringify(guide.draft); expect(JSON.stringify(guide.computed.removed)).not.toMatch(/-a\d/); for (const c of more!) { expect(guide.claims.map(x => x.id)).toContain(c.id); expect(told, c.id).toContain(`"${c.id}"`) } }
})
it.each(slugs)('%s is rebuilt from its facts and the saved answers', slug => {
  expect(readdirSync(out), log).toContain(`${slug}.json`)
  expect(JSON.parse(readFileSync(join(out, `${slug}.json`), 'utf8'))).toEqual(JSON.parse(readFileSync(`guides/${slug}.json`, 'utf8')))
})
