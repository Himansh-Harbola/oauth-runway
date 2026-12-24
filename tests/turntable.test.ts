import { describe, expect, it } from 'vitest'
import { FRONT, Turntable, within } from '../components/ui/turntable.ts'

const FRAME = 1 / 60, WIDE = 1440
const run = (t: Turntable, seconds: number, each?: (t: Turntable) => void) => { for (let i = 0; i < Math.round(seconds / FRAME); i++) { t.step(FRAME); each?.(t) } }
/** Pulls a hand along in small steps, one a frame. */
const pull = (t: Turntable, from: [number, number], by: [number, number], frames = 30, start = 0) => { for (let i = 1; i <= frames; i++) { t.drag(from[0] + by[0] * i / frames, from[1] + by[1] * i / frames, start + i * 16); t.step(FRAME) } }

describe('turning the airfield', () => {
  it('goes all the way round, both ways, without a stop', () => {
    for (const way of [-1, 1]) {
      const t = new Turntable(); let x = 0, at = 0, last = t.turn, least = Infinity
      t.grab(0, 0, 0, WIDE)
      for (let i = 0; i < 400; i++) { x += way * 8; at += 16; t.drag(x, 0, at); t.step(FRAME); if (i > 20) least = Math.min(least, Math.abs(t.turn - last)); last = t.turn }
      expect(Math.abs(t.turn - FRONT.turn)).toBeGreaterThan(Math.PI * 2); expect(least).toBeGreaterThan(.025)
    }
  })
  it('answers at once when the hand turns around, also at the steepest and the lowest view', () => {
    for (const way of [1, -1]) {
      const t = new Turntable(); t.grab(0, 0, 0, WIDE); pull(t, [0, 0], [0, way * 2000], 60)
      const end = t.tilt; pull(t, [0, way * 2000], [0, -way * 60], 8, 1000)
      expect((end - t.tilt) * way).toBeGreaterThan(.08)
    }
  })
  it('gives way past an end and swings back, and never turns upside down', () => {
    const t = new Turntable(); let most = 0, least = 9; t.grab(0, 0, 0, WIDE); for (let i = 1; i <= 100; i++) { t.drag(0, i * 40, i * 16); t.step(FRAME); most = Math.max(most, t.tilt) }
    t.release(5000); const at = t.tilt; run(t, 2); expect(at).toBeGreaterThan(t.tilt); expect(t.tilt).toBeCloseTo(1.32, 2)
    t.grab(0, 0, 0, WIDE); for (let i = 1; i <= 100; i++) { t.drag(0, -i * 40, i * 16); t.step(FRAME); least = Math.min(least, t.tilt) }
    t.release(5000); run(t, 2); expect(t.tilt).toBeCloseTo(.13, 2); expect(most).toBeLessThan(1.45); expect(least).toBeGreaterThan(0)
  })
  it('glides on after a throw and comes to rest', () => {
    const t = new Turntable(); t.grab(0, 0, 0, WIDE); pull(t, [0, 0], [-400, 0], 12); t.release(12 * 16 + 5)
    const let_go = t.turn; run(t, .5); const soon = t.turn; run(t, 5); const rest = t.turn; expect(t.moving).toBe(false); run(t, 1)
    expect(soon - let_go).toBeGreaterThan(.4); expect(rest).toBeGreaterThan(soon); expect(rest - let_go).toBeLessThan(3); expect(t.turn).toBe(rest)
  })
  it('stays where it is when the hand rests before it lets go', () => {
    const t = new Turntable(); t.grab(0, 0, 0, WIDE); pull(t, [0, 0], [-300, 0], 20); run(t, .5); const here = t.turn; t.release(1200); run(t, 2); expect(t.turn).toBeCloseTo(here, 2)
  })
  it('a hand on a gliding view stops it, and nothing jumps', () => {
    const t = new Turntable(); t.grab(0, 0, 0, WIDE); pull(t, [0, 0], [-500, 0], 10); t.release(165); run(t, .2)
    const here = t.turn; t.grab(700, 300, 400, WIDE); run(t, .5); expect(t.turn).toBeCloseTo(here, 3)
  })
  it('goes back to the front the short way round', () => {
    const t = new Turntable(); t.grab(0, 0, 0, WIDE); pull(t, [0, 0], [-260 * 5, 100], 90); run(t, .3); t.release(9000)
    const before = t.turn; expect(t.away).toBeGreaterThan(1); t.front(); run(t, 3); expect(t.away).toBeLessThan(.01); expect(t.tilt).toBeCloseTo(FRONT.tilt, 2); expect(Math.abs(t.turn - before)).toBeLessThan(Math.PI + .01)
  })
  it('one swipe across a phone turns it about as far as a long pull on a big screen', () => {
    const phone = new Turntable(), desk = new Turntable(); phone.grab(0, 0, 0, 390); pull(phone, [0, 0], [-300, 0]); desk.grab(0, 0, 0, WIDE); pull(desk, [0, 0], [-600, 0]); run(phone, .3); run(desk, .3)
    expect(phone.turn - FRONT.turn).toBeCloseTo(desk.turn - FRONT.turn, 1)
  })
  it('knows an angle by its direction', () => { expect(within(Math.PI * 4 + .3)).toBeCloseTo(.3); expect(within(-Math.PI * 2 - .3)).toBeCloseTo(-.3) })
})
