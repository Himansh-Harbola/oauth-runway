import { z } from 'zod'

/** A model's answer is nearly right far more often than wrong. This mends what can be mended and drops single items, so one slip never costs a whole guide. */

export type Repaired<T> = { data: T | null; /** Texts and lists that were shortened */ cut: string[]; /** Items that could not be saved */ dropped: string[] }
type Json = { type?: string | string[]; properties?: Record<string, Json>; items?: Json; anyOf?: Json[]; enum?: string[]; minLength?: number; maxLength?: number; minItems?: number; maxItems?: number; default?: unknown }
const BROKEN = Symbol('broken')

/** Ends at the last full sentence that fits, or at a word with an ellipsis. */
export function shorten(text: string, most: number): string {
  if (text.length <= most) return text
  const head = text.slice(0, most), ends = [...head.matchAll(/[.!?](?=\s|$)/g)]
  return ends.length ? head.slice(0, ends.at(-1)!.index + 1) : head.slice(0, Math.max(head.lastIndexOf(' ', most - 1), 1)).trimEnd() + '…'
}

/** "Keep the secret safe. ID: p4.1, p11.1." The numbers of the facts have a list of their own, and a small model writes them into the text as well, where they tell a reader nothing. */
const FACT_IDS = /\s*[([]?\s*(?:\b(?:claims?|facts?|sources?|ids?|see|per|from)\b[ :]*)*\bp\d+\.\d+\b(?:(?:\s*[,;&]\s*|\s+and\s+)(?:claims? )?p\d+\.\d+\b)*\s*[)\]]?/gi, ONE_ID = /^p\d+\.\d+$/
export function withoutIds(value: unknown): unknown {
  if (typeof value === 'string') return ONE_ID.test(value) || !/\bp\d+\.\d+\b/.test(value) ? value : value.replace(FACT_IDS, '').replace(/([.!?:])\s*\.(?!\w)/g, '$1').replace(/\s+([.,;])/g, '$1').trim()
  if (Array.isArray(value)) return value.map(withoutIds)
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, inside]) => [key, withoutIds(inside)])) : value
}

export function repair<T>(schema: z.ZodType<T>, value: unknown): Repaired<T> {
  const cut: string[] = [], dropped: string[] = []
  const fix = (value: unknown, at: Json, path: string): unknown => {
    const branch = at.anyOf?.find(b => b.type !== 'null'), mayBeNull = !!at.anyOf?.some(b => b.type === 'null') || (Array.isArray(at.type) && at.type.includes('null'))
    if (value === null || value === undefined) return mayBeNull ? null : at.type === 'array' ? [] : at.default !== undefined ? at.default : BROKEN
    if (branch) { const fixed = fix(value, branch, path); return fixed === BROKEN && mayBeNull ? null : fixed }
    const type = Array.isArray(at.type) ? at.type.find(t => t !== 'null') : at.type
    if (at.enum) return at.enum.find(e => e === value) ?? (typeof value === 'string' ? at.enum.find(e => e.toLowerCase() === value.trim().toLowerCase().replace(/[ -]+/g, '_')) : undefined) ?? (mayBeNull ? null : BROKEN)
    if (type === 'string') {
      const text = typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : null
      if (text === null || text.length < (at.minLength ?? 0)) return mayBeNull ? null : BROKEN
      if (at.maxLength && text.length > at.maxLength) { cut.push(path); return shorten(text, at.maxLength) }
      return text
    }
    if (type === 'number' || type === 'integer') { const n = typeof value === 'string' && value.trim() ? Number(value) : value; return typeof n === 'number' && Number.isFinite(n) ? n : mayBeNull ? null : BROKEN }
    if (type === 'boolean') return typeof value === 'boolean' ? value : value === 'true' ? true : value === 'false' ? false : BROKEN
    if (type === 'array') {
      if (!Array.isArray(value)) return BROKEN
      const kept = value.map((item, i) => { const fixed = fix(item, at.items ?? {}, `${path}[${i}]`); if (fixed === BROKEN) dropped.push(`${path}[${i}]`); return fixed }).filter(item => item !== BROKEN)
      if (at.maxItems && kept.length > at.maxItems) { cut.push(path); kept.length = at.maxItems }
      return kept.length < (at.minItems ?? 0) ? BROKEN : kept
    }
    if (at.properties) {
      if (typeof value !== 'object' || Array.isArray(value)) return BROKEN
      const out: Record<string, unknown> = {}
      for (const [name, shape] of Object.entries(at.properties)) { const fixed = fix((value as Record<string, unknown>)[name], shape, path ? `${path}.${name}` : name); if (fixed === BROKEN) return BROKEN; out[name] = fixed }
      return out
    }
    return value
  }
  const fixed = fix(value, z.toJSONSchema(schema) as Json, ''), checked = fixed === BROKEN ? null : schema.safeParse(fixed)
  return { data: checked?.success ? checked.data : null, cut, dropped }
}

/** The same for a bare list. */
export function repairList<T>(item: z.ZodType<T>, items: unknown): { good: T[]; bad: number } {
  const list = Array.isArray(items) ? items : [], good = list.map(i => repair(item, i).data).filter((d): d is T & {} => d !== null)
  return { good, bad: list.length - good.length }
}
