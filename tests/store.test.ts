import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { fileStore, redisFrom, upstashStore, type Store } from '../lib/store.ts'

// A tiny Redis that speaks Upstash's HTTP format, so the hosted driver is tested without an account.
const values = new Map<string, string>(), lists = new Map<string, string[]>()
const run = ([name, key, ...rest]: string[]): unknown => name === 'GET' ? values.get(key) ?? null : name === 'SET' ? (rest.includes('NX') && values.has(key) ? null : (values.set(key, rest[0]), 'OK')) : name === 'INCR' ? (values.set(key, String(Number(values.get(key) ?? 0) + 1)), Number(values.get(key)))
  : name === 'RPUSH' ? (lists.set(key, [...lists.get(key) ?? [], ...rest]), lists.get(key)!.length) : name === 'LRANGE' ? (lists.get(key) ?? []).slice(Number(rest[0])) : name === 'LLEN' ? (lists.get(key) ?? []).length : name === 'DEL' ? (values.delete(key), lists.delete(key), 1) : 1
const server = createServer((req, res) => { let body = ''; req.on('data', c => body += c).on('end', () => { res.statusCode = req.headers.authorization === 'Bearer t' ? 200 : 401; res.end(JSON.stringify(res.statusCode === 200 ? { result: run(JSON.parse(body).map(String)) } : { error: 'no' })) }) })
let url = ''
beforeAll(async () => { await new Promise<void>(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${(server.address() as { port: number }).port}` })
afterAll(() => { server.close() })

const drivers: [string, () => Store][] = [['files', () => fileStore(mkdtempSync(join(tmpdir(), 'store-')))], ['upstash', () => { values.clear(); lists.clear(); return upstashStore(url, 't') }]]
describe.each(drivers)('store on %s', (_, make) => {
  it('saves and reads back', async () => { const s = make(); expect(await s.get('a')).toBeNull(); await s.set('a/b', { x: [1] }); expect(await s.get('a/b')).toEqual({ x: [1] }); await s.remove('a/b'); expect(await s.get('a/b')).toBeNull() })
  it('reads a list from any position', async () => { const s = make(); expect(await s.append('e', [1, 2])).toBe(2); expect(await s.append('e', [3])).toBe(3); expect(await s.list('e', 1)).toEqual([2, 3]); expect(await s.list('none')).toEqual([]) })
  it('lets only the first caller claim', async () => { const s = make(); expect(await s.claim('l', 'one', 60)).toBe('one'); expect(await s.claim('l', 'two', 60)).toBe('one') })
  it('counts up', async () => { const s = make(); await s.count('c', 60); expect(await s.count('c', 60)).toBe(2) })
})
it('forgets files after their time', async () => { const s = fileStore(mkdtempSync(join(tmpdir(), 'store-'))); await s.set('a', 1, 0.02); await new Promise(r => setTimeout(r, 40)); expect(await s.get('a')).toBeNull() })
it('finds the database under the names of Upstash and of Vercel, and never mixes two', () => {
  expect(redisFrom({ UPSTASH_REDIS_REST_URL: 'u', UPSTASH_REDIS_REST_TOKEN: 't', KV_REST_API_URL: 'k', KV_REST_API_TOKEN: 'v' })).toEqual({ url: 'u', token: 't' })
  expect(redisFrom({ UPSTASH_REDIS_REST_URL: 'u', KV_REST_API_URL: 'k', KV_REST_API_TOKEN: 'v' })).toEqual({ url: 'k', token: 'v' })
  expect(redisFrom({ UPSTASH_REDIS_REST_URL: 'u', KV_REST_API_TOKEN: 'v' })).toBeNull(); expect(redisFrom({})).toBeNull()
})
it('fails loudly when storage refuses', async () => { await expect(upstashStore(url, 'wrong').get('a')).rejects.toThrow(/refused/) })
it('works on a host that forbids writing next to the code', async () => {
  // A folder below a file can never be made, like a folder on a read-only disk.
  const file = join(mkdtempSync(join(tmpdir(), 'store-')), 'file'); writeFileSync(file, '')
  const s = fileStore(join(file, '.data')); await s.set('read-only-test', 1, 5); expect(await s.get('read-only-test')).toBe(1); await s.remove('read-only-test')
})
