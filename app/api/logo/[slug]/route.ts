/**
 * App logos from Composio's public collection, passed on by this server. So a visitor's address does not go to a third party,
 * a logo that is missing becomes a plain letter, and the page never shows a broken picture.
 */
const FROM = 'https://logos.composio.dev/api/', MOST = 200_000, KEEP = 400
const kept = new Map<string, { type: string; body: ArrayBuffer }>()

const letter = (slug: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text x="12" y="19.5" text-anchor="middle" font-family="Overpass, system-ui, sans-serif" font-weight="800" font-size="21" fill="#111915">${slug.charAt(0).toUpperCase()}</text></svg>`
/** A picture that is opened by itself must not be able to run anything. */
const send = (body: BodyInit, type: string, seconds: number) => new Response(body, { headers: {
  'content-type': type, 'cache-control': `public, max-age=${seconds}, s-maxage=${seconds}`, 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox", 'x-content-type-options': 'nosniff',
} })

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug)) return new Response(null, { status: 404 })
  const had = kept.get(slug)
  if (had) return send(had.body, had.type, 604_800)
  try {
    const response = await fetch(FROM + slug, { signal: AbortSignal.timeout(4000), redirect: 'error' }), type = response.headers.get('content-type')?.split(';')[0].trim() ?? ''
    const body = response.ok && /^image\/(?:svg\+xml|png|webp|jpeg)$/.test(type) ? await response.arrayBuffer() : null
    if (!body || !body.byteLength || body.byteLength > MOST) return send(letter(slug), 'image/svg+xml', 3600)
    // For a name it does not know, the service sends a grey grid.
    if (type === 'image/svg+xml' && new TextDecoder().decode(body).includes('composio-fallback')) return send(letter(slug), 'image/svg+xml', 86_400)
    if (kept.size < KEEP) kept.set(slug, { type, body })
    return send(body, type, 604_800)
  } catch { return send(letter(slug), 'image/svg+xml', 300) }
}
