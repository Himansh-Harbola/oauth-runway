import dns from 'node:dns'
import https from 'node:https'
import net from 'node:net'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'

/**
 * Reads public web pages and nothing else.
 *
 * People can type any address, and pages can link anywhere, so this is the only way the app
 * reaches the open web. The address we check is the address we connect to, and every redirect
 * is checked again.
 */

export class BlockedUrlError extends Error {}
export class FetchFailedError extends Error {}

export interface Fetched { url: string; status: number; type: string; body: string }

function list(kind: 'ipv4' | 'ipv6', ranges: string[]) {
  const blocks = new net.BlockList()
  for (const range of ranges) {
    const [address, prefix] = range.split('/')
    blocks.addSubnet(address, Number(prefix), kind)
  }
  return blocks
}

const PRIVATE_V4 = list('ipv4', [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24',
  '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24',
  '224.0.0.0/4', '240.0.0.0/4',
])
const PUBLIC_V6 = list('ipv6', ['2000::/3'])
const SPECIAL_V6 = list('ipv6', ['2001::/32', '2001:db8::/32', '2002::/16'])

export function isPublicIp(ip: string): boolean {
  const version = net.isIP(ip)
  if (version === 4) return !PRIVATE_V4.check(ip, 'ipv4')
  if (version === 6) return PUBLIC_V6.check(ip, 'ipv6') && !SPECIAL_V6.check(ip, 'ipv6')
  return false
}

/** Turns typed text into a URL we are willing to open, or throws. Plain http is upgraded. */
export function checkUrl(input: string): URL {
  let url: URL
  try { url = new URL(input) } catch { throw new BlockedUrlError('Not a web address') }
  if (url.protocol === 'http:') url.protocol = 'https:'
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) throw new BlockedUrlError('Only plain https addresses')
  if (net.isIP(host) ? !isPublicIp(host) : !host.includes('.') || /\.(local|localhost|internal|lan|home|test|invalid|example)$/i.test(host)) throw new BlockedUrlError('Not a public address')
  return url
}

const lookup: net.LookupFunction = (host, options, callback) => {
  dns.lookup(host, { all: true }, (error, found) => {
    if (error) return callback(error, '', 0)
    if (!found.length || found.some(a => !isPublicIp(a.address))) return callback(new BlockedUrlError('Not a public address'), '', 0)
    if (options.all) return (callback as unknown as (e: null, all: dns.LookupAddress[]) => void)(null, found)
    callback(null, found[0].address, found[0].family)
  })
}

/** Most pages are UTF-8. Older ones say so in the header or in the first lines. */
function decodeText(raw: Buffer, type: string): string {
  const named = type.match(/charset=["']?([\w-]+)/i)?.[1] ?? raw.subarray(0, 2048).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1]
  try { return new TextDecoder(named ?? 'utf-8').decode(raw) } catch { return raw.toString('utf8') }
}

const READABLE = /^(text\/|application\/(json|xhtml\+xml|xml|ld\+json))/i

function once(url: URL, signal: AbortSignal, maxBytes: number): Promise<Fetched | { redirect: string }> {
  return new Promise((resolve, reject) => {
    const request = https.request(url, {
      lookup, signal,
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; oauth-runway-docs-reader/1.0)', accept: 'text/markdown, text/html;q=0.9, text/plain;q=0.8, */*;q=0.1', 'accept-language': 'en', 'accept-encoding': 'gzip, br' },
    }, response => {
      const status = response.statusCode ?? 0
      if (status >= 300 && status < 400 && response.headers.location) {
        response.resume()
        try { resolve({ redirect: new URL(response.headers.location, url).href }) } catch { reject(new FetchFailedError('Bad redirect')) }
        return
      }
      const type = String(response.headers['content-type'] ?? '')
      if (type && !READABLE.test(type)) { response.destroy(); reject(new FetchFailedError(`Not a readable page (${type.split(';')[0]})`)); return }
      const parts: Buffer[] = []
      let size = 0
      response.on('data', (chunk: Buffer) => { size += chunk.length; if (size > maxBytes) response.destroy(new FetchFailedError('Page is too large')); else parts.push(chunk) })
      response.on('error', reject)
      response.on('end', () => {
        try {
          const raw = Buffer.concat(parts), encoding = response.headers['content-encoding'], limit = { maxOutputLength: maxBytes * 4 }
          const body = encoding === 'gzip' ? gunzipSync(raw, limit) : encoding === 'br' ? brotliDecompressSync(raw, limit) : raw
          resolve({ url: url.href, status, type, body: decodeText(body, type) })
        } catch (error) { reject(error) }
      })
    })
    request.on('error', reject)
    request.end()
  })
}

export async function safeFetch(input: string, { timeoutMs = 12_000, maxBytes = 2_000_000, maxRedirects = 4, signal }: { timeoutMs?: number; maxBytes?: number; maxRedirects?: number; signal?: AbortSignal } = {}): Promise<Fetched> {
  const limit = AbortSignal.timeout(timeoutMs)
  const stop = signal ? AbortSignal.any([signal, limit]) : limit
  let next = input
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const result = await once(checkUrl(next), stop, maxBytes)
    if (!('redirect' in result)) return result
    next = result.redirect
  }
  throw new FetchFailedError('Too many redirects')
}
