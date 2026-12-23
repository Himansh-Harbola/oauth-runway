import { describe, expect, it } from 'vitest'
import { repair, repairList, shorten } from '../lib/repair.ts'
import { DraftRoutes, DraftSteps, RawClaim, Verdicts } from '../lib/schema.ts'
import { route } from './make.ts'

const draft = (over: object) => ({ outcome: 'own_app', outcomeClaimIds: [], fork: null, routes: [], otherRoutes: [], startEarly: [], clockNotes: [], conflicts: [], ...over })
describe('mending an answer', () => {
  it('keeps all of a long list of steps, because the end is where the review and the first customer are', () => {
    const step = (i: number) => ({ audience: 'everyone', carriesOver: false, variant: null, kind: 'console_form', title: `Step ${i}`, detail: 'Do it.', doneWhen: 'Done.', claimIds: ['a'] })
    const r = repair(DraftSteps, { steps: Array.from({ length: 45 }, (_, i) => step(i)), blockers: [], cannotUndo: [], aiRules: [] }); expect(r.cut).toEqual([]); expect(r.data!.steps).toHaveLength(45)
  })
  it('shortens at the end of a sentence, or at a word', () => { expect(shorten('One thing. Another thing that is long.', 20)).toBe('One thing.'); expect(shorten('An athlete capacity of ten with no formal review', 20)).toBe('An athlete capacity…'); expect(shorten('Short', 20)).toBe('Short') })
  it('a long summary costs nothing but its tail', () => { const r = repair(DraftRoutes, draft({ routes: [route({ summary: 'Up to 25 users can connect. ' + 'x'.repeat(300) })] })); expect(r.data!.routes[0].summary).toBe('Up to 25 users can connect.'); expect(r.cut).toEqual(['routes[0].summary']) })
  it('keeps the first 20 of 25 sources', () => expect(repair(DraftRoutes, draft({ outcomeClaimIds: Array.from({ length: 25 }, (_, i) => `c${i}`) })).data!.outcomeClaimIds).toHaveLength(20))
  it('reads "Narrowed" and "Not needed"', () => { expect(repair(Verdicts, { verdicts: [{ id: 'c1', fixed: null, verdict: 'Narrowed' }] }).data!.verdicts[0].verdict).toBe('narrowed'); expect(repair(DraftRoutes, draft({ routes: [{ ...route(), review: 'Not needed' }] })).data!.routes[0].review).toBe('not_needed') })
  it('drops one bad route and says so', () => { const r = repair(DraftRoutes, draft({ routes: [route(), { ...route(), review: 'maybe' }] })); expect(r.data!.routes).toHaveLength(1); expect(r.dropped).toEqual(['routes[1]']) })
  it('a fork with one option is no fork, a conflict with one side is no conflict', () => { const r = repair(DraftRoutes, draft({ fork: { question: 'Which?', claimIds: [], options: [{ key: 'a', label: 'A' }] }, conflicts: [{ topic: 't', claimIds: ['a'] }] })); expect(r.data).toMatchObject({ fork: null, conflicts: [] }) })
  it('fills what may be empty and never invents the rest', () => { expect(repair(DraftSteps, { steps: [{ audience: 'me', kind: 'console_form', title: 'Create it', detail: 'In the console.', doneWhen: 'It is there.', claimIds: ['a'] }, { audience: 'me', title: 'No kind' }] }).data).toMatchObject({ steps: [{ variant: null }], blockers: [], aiRules: [] }) })
  it('never cuts a quote', () => { const raw = { question: 'cost', audience: 'all', appliesTo: 'apps', product: null, statement: 'It costs money.', quote: 'q'.repeat(500), pageId: 'p1', quantity: null, polarity: 'asserts', access: null, pageDate: null, speaker: null }; expect(repairList(RawClaim, [raw]).good[0].quote).toHaveLength(500) })
  it('gives up on something else entirely', () => expect(repair(DraftRoutes, 'sorry, I cannot').data).toBeNull())
})
