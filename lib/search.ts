import { siteOf } from './official.ts'

/**
 * Finding pages. Several services, tried in order, because each of them can say no.
 * A search that failed is never reported as a search that found nothing.
 */

export type Hit = { url: string; title: string; excerpt: string }
export type SearchRequest = { objective: string; queries: string[]; max: number; site?: string }
export type SearchFailure = 'rate_limited' | 'unauthorized' | 'timeout' | 'error'
export type SearchReply = { ok: true; hits: Hit[] } | { ok: false; reason: SearchFailure; retryAfterSec?: number }
export type Context = { sessionId: string; signal?: AbortSignal }
/** The service's own stored copy of a public page, with the day it was taken when the service says so. */
export type Copy = { url: string; title: string; text: string; copiedAt: string | null }
export interface SearchService { name: string; /** Fastest at handing over copies goes first. */ copyOrder: number; search(request: SearchRequest, context: Context): Promise<SearchReply>; copies(urls: string[], context: Context): Promise<Copy[]> }

export type Attempt = { provider: string; query: string; ok: boolean; results: number; reason: SearchFailure | null }
export type Found = { ok: boolean; hits: Hit[]; attempts: Attempt[] }

export const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
})

/** Free services refuse bursts, so calls to one service go one after another, whoever is asking. */
const lines = new Map<string, Promise<unknown>>()
function inLine<T>(name: string, gapMs: number, job: () => Promise<T>): Promise<T> {
  const turn = (lines.get(name) ?? Promise.resolve()).then(job, job)
  lines.set(name, turn.then(() => wait(gapMs), () => wait(gapMs)))
  return turn
}

async function request(url: string, body: unknown, headers: Record<string, string>, signal?: AbortSignal, limitMs = 15_000): Promise<{ response: Response; text: string } | SearchReply> {
  const limit = AbortSignal.timeout(limitMs)
  try {
    const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify(body), signal: signal ? AbortSignal.any([signal, limit]) : limit })
    const text = await response.text()
    if (response.status === 429) return { ok: false, reason: 'rate_limited', retryAfterSec: Number(response.headers.get('retry-after')) || undefined }
    if (response.status === 401 || response.status === 403) return { ok: false, reason: 'unauthorized' }
    if (!response.ok) return { ok: false, reason: 'error' }
    return { response, text }
  } catch { return { ok: false, reason: limit.aborted ? 'timeout' : 'error' } }
}

type ToolResult = { content?: { type: string; text?: string }[]; isError?: boolean }
/** MCP servers answer with plain JSON or with an event stream whose last data line is the answer. */
export function readRpc(text: string): ToolResult | null {
  const line = text.split('\n').filter(l => l.startsWith('data:')).pop()
  try { return (JSON.parse(line ? line.slice(5) : text) as { result?: ToolResult }).result ?? null } catch { return null }
}
const toolText = (result: ToolResult) => (result.content ?? []).map(c => c.text ?? '').join('\n')
const call = (name: string, args: Record<string, unknown>, id = 1) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })
const looksLimited = (text: string) => /rate.?limit|too many requests|quota/i.test(text)

export function parseExa(text: string): Hit[] {
  return text.split(/\n(?=Title: )/).flatMap(block => {
    const url = block.match(/^URL: (\S+)/m)?.[1]
    if (!url) return []
    const excerpt = block.replace(/^(Title|URL|Published( Date)?|Author|Highlights?):.*$/gm, '').trim()
    return [{ url, title: (block.match(/^Title: (.*)$/m)?.[1] ?? '').trim().slice(0, 160), excerpt: excerpt.slice(0, 6000) }]
  })
}

export function exa(key?: string): SearchService {
  const name = key ? 'Exa' : 'Exa (free)', auth: Record<string, string> = key ? { 'x-api-key': key } : {}
  const copy = (url: string, signal?: AbortSignal) => inLine(name, key ? 0 : 120, async (): Promise<Copy[]> => {
    const reply = await request('https://mcp.exa.ai/mcp', call('web_fetch_exa', { urls: [url], maxCharacters: 38_000 }), auth, signal, 8000)
    const text = 'ok' in reply ? '' : toolText(readRpc(reply.text) ?? {}), body = text.split(/^URL: .*$/m).slice(1).join('\n').trim()
    return body.length > 200 ? [{ url, title: (text.match(/^# (.+)$/m)?.[1] ?? '').slice(0, 160), text: body, copiedAt: null }] : []
  })
  return { name, copyOrder: 1, copies: async (urls, { signal }) => (await Promise.all(urls.map(u => copy(u, signal)))).flat(), search: ({ queries, max, site }, { signal }) => inLine(name, key ? 0 : 120, async () => {
    const reply = await request('https://mcp.exa.ai/mcp', call('web_search_exa', { query: queries.join(' ') + (site ? ` site:${site}` : ''), numResults: max }), auth, signal)
    if ('ok' in reply) return reply
    const result = readRpc(reply.text)
    if (!result) return { ok: false, reason: 'error' }
    const text = toolText(result)
    if (result.isError) return { ok: false, reason: looksLimited(text) ? 'rate_limited' : 'error' }
    return { ok: true, hits: parseExa(text) }
  }) }
}

export function parallel(key?: string): SearchService {
  const url = 'https://search.parallel.ai/mcp', name = key ? 'Parallel' : 'Parallel (free)', auth: Record<string, string> = key ? { authorization: `Bearer ${key}` } : {}
  let session: string | null = null
  /** Opens a session if there is none, then calls one tool. */
  const use = async (tool: string, args: Record<string, unknown>, signal?: AbortSignal, limitMs?: number): Promise<ToolResult | (SearchReply & { ok: false })> => {
    if (session === null) {
      const hello = await request(url, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'oauth-runway', version: '1.0' } } }, auth, signal)
      if ('ok' in hello) return hello as SearchReply & { ok: false }
      session = hello.response.headers.get('mcp-session-id') ?? ''
    }
    const reply = await request(url, call(tool, args), { ...auth, ...(session ? { 'mcp-session-id': session } : {}) }, signal, limitMs)
    if ('ok' in reply) { session = null; return reply as SearchReply & { ok: false } }
    return readRpc(reply.text) ?? { ok: false, reason: 'error' }
  }
  return { name, copyOrder: 3, copies: (urls, { sessionId, signal }) => inLine(name, key ? 0 : 120, async () => {
    const result = await use('web_fetch', { urls: urls.slice(0, 20), full_content: true, session_id: sessionId }, signal, 12_000)
    if ('ok' in result || result.isError) return []
    try {
      const { results } = JSON.parse(toolText(result)) as { results: { url: string; title?: string; full_content?: string; acquired_at?: string }[] }
      return results.filter(r => (r.full_content ?? '').length > 200).map(r => ({ url: r.url, title: (r.title ?? '').slice(0, 160), text: r.full_content!, copiedAt: r.acquired_at ?? null }))
    } catch { return [] }
  }), search: ({ objective, queries, max, site }, { sessionId, signal }) => inLine(name, key ? 0 : 120, async () => {
    const result = await use('web_search', { objective, search_queries: queries.slice(0, 3).map(q => site ? `${q} site:${site}` : q), session_id: sessionId }, signal)
    if ('ok' in result) return result
    const text = toolText(result)
    if (result.isError) return { ok: false, reason: looksLimited(text) ? 'rate_limited' : 'error' }
    try {
      const { results } = JSON.parse(text) as { results: { url: string; title?: string; excerpts?: string[] }[] }
      return { ok: true, hits: results.slice(0, max).map(r => ({ url: r.url, title: (r.title ?? '').slice(0, 160), excerpt: (r.excerpts ?? []).join('\n').slice(0, 6000) })) }
    } catch { return { ok: false, reason: 'error' } }
  }) }
}

export function tavily(key: string): SearchService {
  return { name: 'Tavily', copyOrder: 2, copies: async (urls, { signal }) => {
    const reply = await request('https://api.tavily.com/extract', { urls: urls.slice(0, 20), format: 'markdown' }, { authorization: `Bearer ${key}` }, signal, 12_000)
    if ('ok' in reply) return []
    try {
      const { results } = JSON.parse(reply.text) as { results: { url: string; raw_content?: string }[] }
      return results.filter(r => (r.raw_content ?? '').length > 200).map(r => ({ url: r.url, title: r.raw_content!.match(/^#\s+(.+)$/m)?.[1]?.slice(0, 160) ?? '', text: r.raw_content!, copiedAt: null }))
    } catch { return [] }
  }, search: async ({ queries, max, site }, { signal }) => {
    const reply = await request('https://api.tavily.com/search', { query: queries.join(' ').slice(0, 380), max_results: max, search_depth: 'basic', ...(site ? { include_domains: [site] } : {}) }, { authorization: `Bearer ${key}` }, signal)
    if ('ok' in reply) return reply
    try {
      const { results } = JSON.parse(reply.text) as { results: { url: string; title?: string; content?: string }[] }
      return { ok: true, hits: results.map(r => ({ url: r.url, title: (r.title ?? '').slice(0, 160), excerpt: (r.content ?? '').slice(0, 6000) })) }
    } catch { return { ok: false, reason: 'error' } }
  } }
}

/** Services with a key first, then the free ones. */
export function servicesFrom(env: Record<string, string | undefined>): SearchService[] {
  return [
    ...(env.TAVILY_API_KEY ? [tavily(env.TAVILY_API_KEY)] : []), ...(env.PARALLEL_API_KEY ? [parallel(env.PARALLEL_API_KEY)] : []), ...(env.EXA_API_KEY ? [exa(env.EXA_API_KEY)] : []),
    ...(env.SEARCH_KEYLESS === 'off' ? [] : [parallel(), exa()]),
  ]
}

/** How many seconds a service is left alone after a refusal that named no time. */
const RETRIES = [1200, 2500, 5000], REST = 30
const restingUntil = new Map<string, number>()
/** Milliseconds until the first of these services may be asked again. Nothing when one of them is not resting. */
export const restLeft = (services: SearchService[], now = Date.now()) => services.length ? Math.max(0, Math.min(...services.map(s => restingUntil.get(s.name) ?? 0)) - now) : 0

/** Tries each service until one answers. Short refusals are retried, long ones move on to the next service. */
export async function searchWith(services: SearchService[], request: SearchRequest, context: Context, now = Date.now): Promise<Found> {
  const attempts: Attempt[] = [], query = request.queries.join(' · ')
  for (const service of services) {
    if ((restingUntil.get(service.name) ?? 0) > now()) { attempts.push({ provider: service.name, query, ok: false, results: 0, reason: 'rate_limited' }); continue }
    for (let round = 0; ; round++) {
      const reply = await service.search(request, context)
      if (reply.ok) {
        // Asking for one site is only a wish to some services, so results from elsewhere are dropped here.
        const hits = request.site ? reply.hits.filter(h => siteOf(h.url) === request.site) : reply.hits
        attempts.push({ provider: service.name, query: request.site ? `${query} (only ${request.site})` : query, ok: true, results: hits.length, reason: null })
        return { ok: true, hits, attempts }
      }
      const again = reply.reason === 'rate_limited' && (reply.retryAfterSec ?? 0) <= 10 && round < RETRIES.length
      if (!again || context.signal?.aborted) {
        if (reply.reason === 'rate_limited') restingUntil.set(service.name, now() + (reply.retryAfterSec ?? REST) * 1000)
        attempts.push({ provider: service.name, query, ok: false, results: 0, reason: reply.reason })
        break
      }
      await wait(RETRIES[round] + Math.random() * 400, context.signal).catch(() => {})
    }
  }
  return { ok: false, hits: [], attempts }
}
export const forgetLimits = () => restingUntil.clear()

/** Stored copies of pages that open but stay empty without a browser. Each service is asked for what the one before did not have. */
export async function copiesWith(services: SearchService[], urls: string[], context: Context, now = Date.now): Promise<Map<string, Copy & { from: string }>> {
  const found = new Map<string, Copy & { from: string }>()
  for (const service of [...services].sort((a, b) => a.copyOrder - b.copyOrder)) {
    const missing = urls.filter(u => !found.has(u))
    if (!missing.length || context.signal?.aborted) break
    if ((restingUntil.get(service.name) ?? 0) > now()) continue
    for (const copy of await service.copies(missing, context).catch(() => [])) { const asked = missing.find(u => u === copy.url || u.replace(/\/$/, '') === copy.url.replace(/\/$/, '')); if (asked) found.set(asked, { ...copy, from: service.name }) }
  }
  return found
}
