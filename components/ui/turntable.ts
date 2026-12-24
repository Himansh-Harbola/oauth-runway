/**
 * How a hand turns the airfield: all the way round, and it glides on when you let go. Nothing stops it dead: past the lowest and the steepest
 * view it gives way a little and swings back. Every movement counts from the last one, so turning around answers at once, wherever you are.
 */
export const FRONT = { turn: -.42, tilt: .5 }
const LOW = .13, STEEP = 1.32, GIVE = .2, FASTEST = 4.5
const toward = (dt: number, speed: number) => 1 - Math.exp(-dt * speed)
/** The same direction within one round. */
export const within = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

export class Turntable {
  turn = FRONT.turn; tilt = FRONT.tilt
  private goal = FRONT.turn; private raise = FRONT.tilt; private spin = 0; private calm = false
  private hand: { x: number; y: number; reach: number; trail: { x: number; at: number }[] } | null = null

  get held() { return this.hand !== null }
  /** How far the view has been turned away from the front, 0 to half a round. */
  get away() { return Math.abs(within(this.turn - FRONT.turn)) }
  /** Something still moves. */
  get moving() { return this.hand !== null || Math.abs(this.spin) > 0 || Math.abs(this.goal - this.turn) > .0005 || Math.abs(this.shown() - this.tilt) > .0005 || this.raise < LOW || this.raise > STEEP }

  /** `width`: how wide the picture is. A swipe across a phone turns it as far as a long pull on a big screen. */
  grab(x: number, y: number, at: number, width: number) {
    this.spin = 0; this.goal = this.turn; this.raise = Math.min(STEEP, Math.max(LOW, this.tilt)); this.calm = false
    this.hand = { x, y, reach: Math.min(260, Math.max(130, width / 4.5)), trail: [{ x, at }] }
  }
  drag(x: number, y: number, at: number) {
    const hand = this.hand
    if (!hand) return
    this.goal -= (x - hand.x) / hand.reach
    this.raise = Math.min(STEEP + GIVE / 2, Math.max(LOW - GIVE / 2, this.raise + (y - hand.y) / (hand.reach * 1.25)))
    hand.x = x; hand.y = y; hand.trail.push({ x, at }); while (hand.trail.length > 2 && at - hand.trail[0].at > 90) hand.trail.shift()
  }
  release(at: number) {
    const hand = this.hand
    if (!hand) return
    const first = hand.trail[0], last = hand.trail.at(-1)!, took = last.at - first.at
    // A hand that rests before it lets go wants the view to stay.
    if (took > 8 && at - last.at < 70) this.spin = Math.min(FASTEST, Math.max(-FASTEST, -(last.x - first.x) / hand.reach / (took / 1000)))
    this.hand = null
  }
  /** Back to the view from the front, the short way round. */
  front() { this.hand = null; this.spin = 0; this.calm = true; this.goal = this.turn - within(this.turn - FRONT.turn); this.raise = FRONT.tilt }

  step(dt: number) {
    if (!this.hand) {
      this.goal += this.spin * dt; this.spin *= Math.exp(-dt * 2.6); if (Math.abs(this.spin) < .01) this.spin = 0
      const end = Math.min(STEEP, Math.max(LOW, this.raise)); this.raise += (end - this.raise) * toward(dt, 8); if (Math.abs(end - this.raise) < .0005) this.raise = end
    }
    const k = toward(dt, this.hand ? 24 : this.calm ? 4 : 14)
    this.turn += (this.goal - this.turn) * k; this.tilt += (this.shown() - this.tilt) * k
  }
  /** Past an end the view follows less and less. */
  private shown() {
    const over = this.raise > STEEP ? this.raise - STEEP : this.raise < LOW ? this.raise - LOW : 0
    return over ? (over > 0 ? STEEP : LOW) + Math.sign(over) * GIVE * .5 * (1 - Math.exp(-Math.abs(over) / GIVE)) : this.raise
  }
}
