import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Where runs and generated guides live. Files on a laptop, Upstash Redis on a host. Six small operations, so both behave the same. */
export interface Store {
  get<T>(key: string): Promise<T | null>
  set(key: string, value: unknown, ttlSec?: number): Promise<void>
  /** Adds to a list and returns its new length. */
  append(key: string, values: unknown[], ttlSec?: number): Promise<number>
  list<T>(key: string, from?: number): Promise<T[]>
  /** First caller wins. Returns the value that holds the key, which is yours only if you were first. */
  claim(key: string, value: string, ttlSec: number): Promise<string>
  count(key: string, ttlSec: number): Promise<number>
  remove(key: string): Promise<void>
}

type Saved = { value: unknown; until: number | null }

export function fileStore(folder: string): Store {
  // Many hosts forbid writing next to the code. Their temporary folder still carries a run, though not for long.
  try { mkdirSync(folder, { recursive: true }) } catch { folder = join(tmpdir(), 'oauth-runway'); mkdirSync(folder, { recursive: true }) }
  const path = (key: string, ending: string) => join(folder, key.replace(/[^a-z0-9._-]+/gi, '_') + ending)
  const until = (ttlSec?: number) => ttlSec ? Date.now() + ttlSec * 1000 : null
  const read = (key: string): Saved | null => {
    try { const saved = JSON.parse(readFileSync(path(key, '.json'), 'utf8')) as Saved; return saved.until && saved.until < Date.now() ? null : saved } catch { return null }
  }
  const write = (key: string, saved: Saved) => { const file = path(key, '.json'), draft = `${file}.${process.pid}.tmp`; writeFileSync(draft, JSON.stringify(saved)); renameSync(draft, file) }
  const lines = (key: string) => { const file = path(key, '.jsonl'); return existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : [] }
  return {
    async get<T>(key: string) { return (read(key)?.value as T) ?? null },
    async set(key, value, ttlSec) { write(key, { value, until: until(ttlSec) }) },
    async append(key, values) { if (values.length) appendFileSync(path(key, '.jsonl'), values.map(v => JSON.stringify(v) + '\n').join('')); return lines(key).length },
    async list<T>(key: string, from = 0) { return lines(key).slice(from).map(line => JSON.parse(line) as T) },
    async claim(key, value, ttlSec) { const held = read(key); if (held) return held.value as string; write(key, { value, until: until(ttlSec) }); return value },
    async count(key, ttlSec) { const held = read(key), value = ((held?.value as number) ?? 0) + 1; write(key, { value, until: held?.until ?? until(ttlSec) }); return value },
    async remove(key) { rmSync(path(key, '.json'), { force: true }); rmSync(path(key, '.jsonl'), { force: true }) },
  }
}

/** Upstash speaks Redis over plain HTTPS, so no package is needed. */
export function upstashStore(url: string, token: string): Store {
  async function redis<T>(...command: (string | number)[]): Promise<T> {
    const response = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(command), signal: AbortSignal.timeout(8000), cache: 'no-store' })
    const reply = await response.json() as { result?: T; error?: string }
    if (!response.ok || reply.error) throw new Error(`Storage refused ${command[0]}: ${reply.error ?? response.status}`)
    return reply.result as T
  }
  return {
    async get<T>(key: string) { const text = await redis<string | null>('GET', key); return text === null ? null : JSON.parse(text) as T },
    async set(key, value, ttlSec) { await (ttlSec ? redis('SET', key, JSON.stringify(value), 'EX', ttlSec) : redis('SET', key, JSON.stringify(value))) },
    async append(key, values, ttlSec) { if (!values.length) return redis<number>('LLEN', key); const n = await redis<number>('RPUSH', key, ...values.map(v => JSON.stringify(v))); if (ttlSec) await redis('EXPIRE', key, ttlSec); return n },
    async list<T>(key: string, from = 0) { return (await redis<string[]>('LRANGE', key, from, -1)).map(text => JSON.parse(text) as T) },
    async claim(key, value, ttlSec) { const won = await redis<string | null>('SET', key, JSON.stringify(value), 'NX', 'EX', ttlSec); if (won) return value; const held = await redis<string | null>('GET', key); return held === null ? value : JSON.parse(held) as string },
    async count(key, ttlSec) { const n = await redis<number>('INCR', key); if (n === 1) await redis('EXPIRE', key, ttlSec); return n },
    async remove(key) { await redis('DEL', key) },
  }
}

/** Upstash names its two settings one way, Vercel's Upstash integration another. A pair is only used whole: an address of one database with the token of another opens neither. */
export function redisFrom(env: Record<string, string | undefined>): { url: string; token: string } | null {
  const pairs = [[env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN], [env.KV_REST_API_URL, env.KV_REST_API_TOKEN]], whole = pairs.find(([url, token]) => url && token)
  return whole ? { url: whole[0]!, token: whole[1]! } : null
}

const shared = globalThis as { __runwayStore?: Store }
export function store(env: Record<string, string | undefined> = process.env): Store {
  const redis = redisFrom(env)
  return shared.__runwayStore ??= redis ? upstashStore(redis.url, redis.token) : fileStore(env.DATA_DIR || '.data')
}
