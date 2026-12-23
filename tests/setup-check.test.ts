import { describe, expect, it, vi } from 'vitest'
const fetched = vi.hoisted(() => [] as string[])
vi.mock('../lib/safe-fetch.ts', async real => ({ ...await real<object>(), safeFetch: async (url: string) => { fetched.push(url); return { status: 200, url, type: 'text/html', body: '<p>Error 401: invalid_client. The OAuth client was not found.</p>' } } }))
const { checkSetup, problemWith, readAnswer, signInLink } = await import('../lib/setup-check.ts')
const input = (over = {}) => ({ clientId: '1234567890.apps.example', redirectUri: 'https://backend.composio.dev/api/v3/toolkits/auth/callback', scopes: 'read, write', ...over })

describe('check my setup', () => {
  it('builds the exact link', () => expect(signInLink('https://acme.com/oauth/authorize?access_type=offline', input())).toBe('https://acme.com/oauth/authorize?access_type=offline&client_id=1234567890.apps.example&redirect_uri=https%3A%2F%2Fbackend.composio.dev%2Fapi%2Fv3%2Ftoolkits%2Fauth%2Fcallback&response_type=code&scope=read+write&state=setup-check'))
  it.each(['GOCSPX-abcdefghijk', 'xoxb-1234-abcd', 'ghp_abcdefabcdef', 'sk_live_abcdef', 'shpss_abcdef', 'my-client-secret'])('refuses %s and sends nothing', async secret => {
    fetched.length = 0; expect((await checkSetup('https://acme.com/a', input({ clientId: secret }))).note).toContain('looks like a secret'); expect(fetched).toEqual([])
  })
  it('refuses a broken redirect address', () => { expect(problemWith(input({ redirectUri: 'example.com/cb' }))).toContain('full address'); expect(problemWith(input({ redirectUri: 'javascript:alert(1)' }))).toContain('https'); expect(problemWith(input())).toBeNull() })
  it('reads the provider\'s answer', async () => {
    expect((await checkSetup('https://acme.com/a', input())).state).toBe('unknown_client')
    expect(readAnswer(400, 'https://acme.com/a', '<h1>Error 400: redirect_uri_mismatch</h1>').state).toBe('wrong_redirect')
    expect(readAnswer(200, 'https://acme.com/login?error=invalid_client', '').state).toBe('unknown_client')
  })
  it('says it cannot tell rather than guessing', () => { expect(readAnswer(200, 'https://acme.com/login', '<h1>Sign in to Acme</h1>')).toMatchObject({ state: 'after_sign_in' }); expect(readAnswer(403, 'https://acme.com/a', 'Forbidden').note).toContain('403') })
  it('an address that depends on the customer is not checked', async () => { fetched.length = 0; expect((await checkSetup('https://{shop}.myshopify.com/admin/oauth/authorize', input())).note).toContain('differs for each customer'); expect(fetched).toEqual([]) })
})
