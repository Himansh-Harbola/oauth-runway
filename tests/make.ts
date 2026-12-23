import type { Claim, DraftRoute, Observation } from '../lib/schema.ts'
import type { Store } from '../lib/store.ts'

/** Small builders, so each test shows only what matters to it. */
export const claim = (id: string, over: Partial<Claim> = {}): Claim => ({ id, question: 'review_trigger', audience: 'all', appliesTo: 'apps', product: null, statement: 'A statement about apps.', quote: 'a statement about apps', quantity: null, polarity: 'asserts', access: null, pageDate: null, speaker: null,
  url: 'https://docs.acme.com/x', finalUrl: 'https://docs.acme.com/x', pageTitle: 'X', sourceKind: 'official', sourceDate: null, via: 'direct', fetchedAt: '2026-12-23T00:00:00Z', pageHash: 'h', context: '', support: 'yes', supportNote: null, check: null, ...over })
export const route = (over: Partial<DraftRoute> = {}): DraftRoute => ({ audience: 'everyone', variant: null, providerName: 'App', exists: 'yes', creation: 'open', review: 'unclear', limitKind: 'none', gates: [], summary: '', summaryClaimIds: [], accessClaimIds: [], eligibilityClaimIds: [], limitClaimIds: [], reviewClaimIds: [], costClaimIds: [], waitStageClaimIds: [], workItems: [], ...over })
export const attempt = (over: Partial<Observation> = {}): Observation => ({ id: 'o1', kind: 'attempt', audience: 'me', statement: 'We made an app.', detail: '', observedAt: '2026-12-22', logRef: 'log', reached: 'consent_screen', notTested: 'Not tested: authorising.', ...over })
export const facts = (claims: Claim[], observations: Observation[] = []) => ({ claims: new Map(claims.map(c => [c.id, c])), observations })
export const searched = { createAppSourced: true, reviewSearchSucceeded: true, unreadReviewPage: false }

/** The store the app uses, kept in memory. */
export function memoryStore(): Store {
  const values = new Map<string, unknown>(), lists = new Map<string, unknown[]>(), counts = new Map<string, number>()
  return {
    get: async key => structuredClone(values.get(key) ?? null) as never, set: async (key, value) => { values.set(key, structuredClone(value)) },
    append: async (key, items) => { const list = lists.get(key) ?? []; list.push(...items); lists.set(key, list); return list.length }, list: async (key, after = 0) => (lists.get(key) ?? []).slice(after) as never,
    claim: async (key, value) => { if (!values.has(key)) values.set(key, value); return values.get(key) as string }, count: async key => { const n = (counts.get(key) ?? 0) + 1; counts.set(key, n); return n }, remove: async key => { values.delete(key) },
  }
}
