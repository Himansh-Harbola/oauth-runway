/** What the routes share: who is asking, from which site, and a body that could hold anything. */

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** Runs cost the owner money, so a page on another site must not start them from its visitors' browsers. */
export function fromAnotherSite(request: Request): boolean {
  const origin = request.headers.get('origin'), here = (request.headers.get('x-forwarded-host') ?? request.headers.get('host'))?.split(',')[0].trim()
  if (!origin) return false
  try { return new URL(origin).host !== here } catch { return true }
}

/** A visitor can send this header too. The host adds the address it really saw at the end, so only the last one counts. */
export const visitorOf = (request: Request) => request.headers.get('x-forwarded-for')?.split(',').at(-1)!.trim() || 'local'

/** The JSON object in the body, or null when it is too long, broken or something else. */
export async function bodyOf(request: Request, mostBytes = 8000): Promise<Record<string, unknown> | null> {
  const reader = request.body?.getReader(), decoder = new TextDecoder()
  let text = '', size = 0
  try {
    for (let part = await reader?.read(); part && !part.done; part = await reader!.read()) {
      size += part.value.length
      if (size > mostBytes) { await reader!.cancel(); return null }
      text += decoder.decode(part.value, { stream: true })
    }
    const value: unknown = JSON.parse(text)
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch { return null }
}

export const isId = (id: string) => /^[a-z0-9-]{3,80}$/.test(id)
