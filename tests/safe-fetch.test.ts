import { describe, expect, it } from 'vitest'
import { checkUrl, isPublicIp, safeFetch } from '../lib/safe-fetch.ts'

const REFUSED = ['http://localhost/', 'http://127.0.0.1/', 'https://127.1/', 'https://2130706433/', 'https://0x7f.0.0.1/', 'https://0177.0.0.1/', 'https://10.0.0.5/', 'https://192.168.1.1/', 'https://172.16.0.1/',
  'https://169.254.169.254/latest/meta-data/', 'https://100.64.0.1/', 'https://[::1]/', 'https://[::ffff:127.0.0.1]/', 'https://[fd00::1]/', 'https://[fe80::1]/', 'https://[64:ff9b::7f00:1]/', 'https://[2002:7f00:1::]/',
  'https://0.0.0.0/', 'https://user:pass@example.com/', 'https://example.com:8443/', 'ftp://example.com/', 'file:///etc/passwd', 'javascript:alert(1)', 'https://intranet/', 'https://printer.local/', 'https://db.internal/', 'not a url', '']
describe('addresses we refuse before connecting', () => { it.each(REFUSED)('%s', url => expect(() => checkUrl(url)).toThrow()) })
describe('addresses we accept', () => {
  it('upgrades http', () => expect(checkUrl('http://docs.slack.dev/x').href).toBe('https://docs.slack.dev/x'))
  it('knows public from private', () => { expect(isPublicIp('8.8.8.8')).toBe(true); expect(isPublicIp('2606:4700::1111')).toBe(true); expect(isPublicIp('::ffff:10.0.0.1')).toBe(false) })
})
describe.skipIf(process.env.OFFLINE)('against the real network', () => {
  it('refuses a public name that points at a private address', async () => { await expect(safeFetch('https://localtest.me/', { timeoutMs: 8000 })).rejects.toThrow(/public address/) }, 10_000)
  it('reads a page and reports its final address', async () => { const page = await safeFetch('http://docs.slack.dev/authentication/'); expect(page.status).toBe(200); expect(page.url).toMatch(/^https:/); expect(page.body.length).toBeGreaterThan(1000) }, 15_000)
  it('stops at the size limit', async () => { await expect(safeFetch('https://docs.slack.dev/authentication/', { maxBytes: 500 })).rejects.toThrow(/too large/) }, 15_000)
})
