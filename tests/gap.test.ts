import { describe, expect, it } from 'vitest'
import { closingWays, worthAsking } from '../lib/pipeline/gap.ts'
import type { Question } from '../lib/schema.ts'
import { claim } from './make.ts'

const says = (id: string, question: Question, statement: string, over = {}) => claim(id, { question, statement, quote: statement, ...over })

describe('what the second look goes after', () => {
  it('a door that has shut sends it looking for the one that replaced it, wherever the reader filed the fact', () => {
    const shut = says('a', 'eligibility', 'New requests for public API access will no longer be accepted.'), old = says('b', 'create_app', 'Connected apps are deprecated.'), rule = says('c', 'eligibility', 'Only registered companies may apply.')
    expect(closingWays([shut, old, rule]).map(c => c.id)).toEqual(['a', 'b'])
    expect(closingWays([says('d', 'eligibility', 'Registration for new apps is paused until spring.')])).toHaveLength(1); expect(closingWays([{ ...shut, sourceKind: 'reported' }])).toHaveLength(0)
  })
  it('testers without a number are half an answer', () => {
    const invite = says('a', 'pre_review_access', 'You can invite external test users before submitting.', { access: 'before_review', audience: 'pilot' }), limits = says('b', 'limits_before_review', 'Before review the app is available only in its own workspace.', { audience: 'pilot' }), five = says('c', 'limits_before_review', 'Up to 5 test users can be added.', { audience: 'pilot', quantity: { min: null, max: 5, unit: 'user', per: null } })
    expect(worthAsking([invite, limits])).toContain('limits_before_review'); expect(worthAsking([invite, limits, five])).not.toContain('limits_before_review'); expect(worthAsking([limits])).not.toContain('limits_before_review')
  })
})
