/**
 * The sky over the airfield, painted on one canvas: gradient, stars, aurora, clouds, sun or moon. Most pages end in a skyline with a tower and
 * planes; the home page is open below, where the 3D island floats, and ends in a bank of clouds. Four looks for four times of the day.
 */
export type SkyName = 'dawn' | 'day' | 'dusk' | 'night'
type Rgb = [number, number, number]
type Look = { top: Rgb; mid: Rgb; low: Rgb; rim: Rgb; field: Rgb; edge: Rgb; far: Rgb; near: Rgb; ball: Rgb; cloud: Rgb; stars: number; clouds: number; aurora: number; ballX: number; ballY: number; halo: number; lamps: number }
const hex = (s: string): Rgb => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) as Rgb
const LOOKS: Record<SkyName, Look> = {
  dawn: { top: hex('#232a66'), mid: hex('#60418c'), low: hex('#c95f8c'), rim: hex('#ffc08f'), field: hex('#37294a'), edge: hex('#241a33'), far: hex('#7d4a7c'), near: hex('#46305a'), ball: hex('#ffe3ad'), cloud: hex('#ffcfc4'), stars: .25, clouds: .75, aurora: 0, ballX: .5, ballY: .9, halo: 1, lamps: .8 },
  day: { top: hex('#0b3d96'), mid: hex('#1660c8'), low: hex('#3d90ea'), rim: hex('#d6edff'), field: hex('#2c7a57'), edge: hex('#17513f'), far: hex('#6fb0e8'), near: hex('#2f7f77'), ball: hex('#fff6d0'), cloud: hex('#ffffff'), stars: 0, clouds: 1, aurora: 0, ballX: .8, ballY: .24, halo: .7, lamps: .45 },
  dusk: { top: hex('#170b30'), mid: hex('#451a5e'), low: hex('#a53869'), rim: hex('#ff9a55'), field: hex('#1f1230'), edge: hex('#140b20'), far: hex('#4a1f55'), near: hex('#28143a'), ball: hex('#ffc078'), cloud: hex('#ff8f86'), stars: .55, clouds: .55, aurora: 0, ballX: .5, ballY: .98, halo: 1.15, lamps: 1 },
  night: { top: hex('#040917'), mid: hex('#081532'), low: hex('#0f2b57'), rim: hex('#2a78a8'), field: hex('#0a1326'), edge: hex('#060c1a'), far: hex('#0e2142'), near: hex('#091630'), ball: hex('#e6efff'), cloud: hex('#6b8fc9'), stars: 1, clouds: .16, aurora: 1, ballX: .84, ballY: .3, halo: .45, lamps: 1 },
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const between = (a: Look, b: Look, t: number) => Object.fromEntries((Object.keys(a) as (keyof Look)[]).map(k => { const x = a[k], y = b[k]; return [k, Array.isArray(x) ? x.map((v, i) => lerp(v, (y as Rgb)[i], t)) : lerp(x, y as number, t)] })) as unknown as Look
/** The same scattered numbers on every visit. */
const scatter = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** One cloud with a flat foot, in the same drawn style as the ones in the 3D scene. */
function puff(colour: Rgb) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, r = scatter(7)
  c.width = 420; c.height = 170; g.fillStyle = css(colour)
  for (let i = 0; i < 9; i++) { const x = 70 + i * 35, s = 24 + Math.sin((i + .6) / 9 * Math.PI) * 38 + r() * 10; g.beginPath(); g.arc(x, 128 - s * .55, s, 0, 7); g.fill() }
  g.globalCompositeOperation = 'destination-out'; g.fillRect(0, 128, 420, 42)
  g.globalCompositeOperation = 'source-atop'; const shade = g.createLinearGradient(0, 20, 0, 128); shade.addColorStop(0, 'rgba(255,255,255,.5)'); shade.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = shade; g.fillRect(0, 0, 420, 170)
  return c
}

/** Paints until the returned function is called. `open`: the home page, without ground. */
export function paint(canvas: HTMLCanvasElement, open: boolean): () => void {
  const g = canvas.getContext('2d'), band = canvas.parentElement
  if (!g || !band) return () => {}
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement
  const name = (): SkyName => (root.dataset.sky as SkyName) in LOOKS ? root.dataset.sky as SkyName : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'
  let look = LOOKS[name()], from = look, to = look, turned = 0, now = name(), cloud = puff(LOOKS[now].cloud)
  let w = 0, h = 0, horizon = 0, seen = true, frame = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, next = 2.5, clock = 0
  const r = scatter(42), stars = Array.from({ length: 170 }, () => ({ x: r(), y: r() ** 1.3, s: .5 + r() * 1.3, p: r() * 6.28, v: .6 + r() * 1.8 })), drift = Array.from({ length: 7 }, (_, i) => ({ x: r(), y: .1 + r() * .62, s: .5 + r() * .9, v: .004 + r() * .006, a: .35 + r() * .5, i }))
  const planes: { t: number; left: boolean; size: number }[] = []

  function measure() {
    const box = band!.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5)
    w = box.width; h = box.height; horizon = open ? h : h - 26
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); g!.setTransform(dpr, 0, 0, dpr, 0, 0); if (open) pile()
  }
  /** The clouds that the sky ends in. They have the colour of the page, so the page seems to begin above them. */
  let bank: HTMLCanvasElement | null = null
  function pile() {
    const c = bank ??= document.createElement('canvas'), wide = 1800, tall = 230, b = c.getContext('2d')!, r = scatter(77), tone = getComputedStyle(document.body).backgroundColor
    c.width = wide; c.height = tall
    const layer = document.createElement('canvas'), l = layer.getContext('2d')!; layer.width = wide; layer.height = tall
    for (const [level, alpha, count] of [[60, .22, 26], [100, .45, 30], [150, 1, 36]] as const) { l.clearRect(0, 0, wide, tall); l.fillStyle = tone; for (let i = 0; i <= count; i++) { const x = i / count * wide, s = 38 + r() * 48, y = level + r() * 24 + s * .5; for (const shift of [-wide, 0, wide]) { l.beginPath(); l.arc(x + shift, y, s, 0, 7); l.fill() } } l.fillRect(0, level + 70, wide, tall); b.globalAlpha = alpha; b.drawImage(layer, 0, 0) }
    b.globalAlpha = 1; b.fillStyle = tone; b.fillRect(0, tall - 30, wide, 30)
  }
  const hills = (base: number, tall: number, wave: number, shift: number, colour: Rgb) => {
    g.fillStyle = css(colour); g.beginPath(); g.moveTo(-20, base)
    for (let x = -20; x <= w + 20; x += 14) { const u = (x + shift) / wave; g.lineTo(x, base - tall * (.5 + .28 * Math.sin(u) + .16 * Math.sin(u * 2.7 + 1) + .1 * Math.sin(u * 6.1 + 2))) }
    g.lineTo(w + 20, base); g.closePath(); g.fill()
  }
  function plane(x: number, y: number, turn: number, size: number, flip: boolean, alpha: number) {
    g!.save(); g!.translate(x, y); g!.scale(flip ? -1 : 1, 1); g!.rotate(turn); g!.scale(size, size); g!.globalAlpha = alpha; g!.fillStyle = css(look.lamps < .6 ? [255, 255, 255] : [235, 240, 250])
    g!.beginPath(); g!.moveTo(-.5, .02); g!.bezierCurveTo(-.5, -.04, -.42, -.06, -.36, -.06); g!.lineTo(.34, -.06); g!.bezierCurveTo(.44, -.055, .5, -.01, .5, .01); g!.bezierCurveTo(.5, .04, .42, .06, .32, .06); g!.lineTo(-.3, .06); g!.bezierCurveTo(-.42, .06, -.5, .05, -.5, .02); g!.fill()
    g!.beginPath(); g!.moveTo(-.48, -.04); g!.lineTo(-.57, -.23); g!.lineTo(-.47, -.23); g!.lineTo(-.32, -.05); g!.fill(); g!.beginPath(); g!.moveTo(.08, .02); g!.lineTo(-.15, .21); g!.lineTo(-.05, .21); g!.lineTo(.22, .02); g!.fill(); g!.restore()
  }
  function lamp(x: number, y: number, size: number, colour: string, alpha: number) { g!.globalAlpha = alpha * .22; g!.fillStyle = colour; g!.beginPath(); g!.arc(x, y, size * 3.4, 0, 7); g!.fill(); g!.globalAlpha = alpha; g!.beginPath(); g!.arc(x, y, size, 0, 7); g!.fill() }

  function draw() {
    if (name() !== now) { from = look; now = name(); to = LOOKS[now]; turned = 1e-6; cloud = puff(to.cloud); if (open) pile() }
    if (turned && turned < 1) { look = between(from, to, turned * turned * (3 - 2 * turned)) } else if (turned) { look = to; turned = 0 }
    const cx = w / 2 + mx * 14, sky = g!.createLinearGradient(0, 0, 0, horizon), soft = open ? .72 : Math.max(.5, 1 - 90 / horizon)
    sky.addColorStop(0, css(look.top)); sky.addColorStop(open ? .42 : Math.min(.9, soft * .7), css(look.mid)); sky.addColorStop(Math.min(.98, soft + (open ? 0 : .1)), css(look.low)); sky.addColorStop(1, css(look.rim))
    g!.globalAlpha = 1; g!.fillStyle = sky; g!.fillRect(0, 0, w, horizon + 2)
    if (look.stars > .02) for (const s of stars) { g!.globalAlpha = look.stars * (.35 + .65 * Math.abs(Math.sin(clock * s.v + s.p))) * (1 - s.y * .75); g!.fillStyle = '#fff'; g!.beginPath(); g!.arc(s.x * w - mx * 7, s.y * horizon * .96 - my * 5, s.s, 0, 7); g!.fill() }
    if (look.aurora > .02) {
      g!.globalCompositeOperation = 'lighter'
      for (let band = 0; band < 3; band++) {
        const y0 = horizon * (.2 + band * .17), tall = horizon * .42, fill = g!.createLinearGradient(0, y0 - tall * .5, 0, y0 + tall), c: Rgb = band === 1 ? [124, 92, 255] : [30, 226, 180]
        fill.addColorStop(0, css(c, 0)); fill.addColorStop(.45, css(c, .13)); fill.addColorStop(1, css(c, 0)); g!.fillStyle = fill; g!.globalAlpha = look.aurora * (.75 + .25 * Math.sin(clock * .5 + band)); g!.beginPath()
        const wave = (x: number) => Math.sin(x / 210 + clock * (.16 + band * .05) + band * 2) * 30 + Math.sin(x / 83 - clock * .22 + band) * 12
        g!.moveTo(-10, y0 + wave(-10) - tall * .5); for (let x = -10; x <= w + 20; x += 26) g!.lineTo(x, y0 + wave(x) - tall * .5); for (let x = w + 20; x >= -10; x -= 26) g!.lineTo(x, y0 + wave(x + 60) + tall); g!.fill()
      }
      g!.globalCompositeOperation = 'source-over'
    }
    // On a narrow screen words stand where the sun and the moon would be. There only a little of their light is painted.
    const disc = w >= (open ? 1240 : 1000), glow = look.halo * (disc ? 1 : .5), high = open && look.ballY < .5, bx = (high ? .915 : look.ballX) * w - mx * 9, by = (high ? Math.min(150, h * .15) : look.ballY * horizon * (open ? .7 : 1)) - my * 6, wide = open ? 520 : 260, halo = g!.createRadialGradient(bx, by, 0, bx, by, wide)
    halo.addColorStop(0, css(look.ball, .62 * glow)); halo.addColorStop(.25, css(look.ball, .22 * glow)); halo.addColorStop(1, css(look.ball, 0)); g!.globalAlpha = 1; g!.fillStyle = halo; g!.fillRect(bx - wide, by - wide, wide * 2, Math.min(wide * 2, horizon - by + wide))
    if (disc) { g!.fillStyle = css(look.ball); g!.beginPath(); g!.arc(bx, by, open ? 34 : 20, 0, 7); g!.fill() }
    if (look.clouds > .02) for (const c of drift) { const s = c.s * (open ? 1.15 : .7), x = ((c.x + clock * c.v) % 1.3 - .15) * w - mx * 20 * c.s; g!.globalAlpha = look.clouds * c.a * (open ? .5 : .6); g!.drawImage(cloud, x - 210 * s, c.y * horizon - 85 * s, 420 * s, 170 * s) }
    g!.globalAlpha = 1
    if (open) { if (bank) for (const [shift, lift, alpha] of [[clock * 5 + mx * 18, 26, .55], [-clock * 3 - mx * 30, 0, 1]]) { g!.globalAlpha = alpha; const from = ((shift % 1800) + 1800) % 1800 - 1800; for (let x = from; x < w; x += 1800) g!.drawImage(bank, x, h - 230 + (alpha < 1 ? -lift : 8)) } g!.globalAlpha = 1; return }
    hills(horizon + 1, 34, 150, 300 + mx * 16, look.far); hills(horizon + 1, 18, 74, 900 + mx * 30, look.near)
    // The tower, with a light that turns
    const px = w * (w < 700 ? .9 : .885) - mx * 24, up = 40, turn = clock * 1.1, beam = Math.cos(turn)
    if (look.lamps > .5) { const length = 260 * Math.abs(beam) + 20, side = Math.sign(beam) || 1, ray = g!.createLinearGradient(px, 0, px + side * length, 0), c: Rgb = side > 0 ? [255, 255, 255] : [96, 240, 170]; ray.addColorStop(0, css(c, .34)); ray.addColorStop(1, css(c, 0)); g!.fillStyle = ray; g!.beginPath(); g!.moveTo(px, horizon - up - 4); g!.lineTo(px + side * length, horizon - up - 26); g!.lineTo(px + side * length, horizon - up + 16); g!.fill() }
    g!.fillStyle = css(look.near); g!.fillRect(px - 4, horizon - up + 6, 8, up); g!.beginPath(); g!.moveTo(px - 13, horizon - up - 2); g!.lineTo(px + 13, horizon - up - 2); g!.lineTo(px + 9, horizon - up + 10); g!.lineTo(px - 9, horizon - up + 10); g!.fill(); g!.fillStyle = css([255, 214, 110], .95); g!.fillRect(px - 10, horizon - up + 1, 20, 4)
    for (const p of planes) { const e = p.t, dir = p.left ? -1 : 1, x = cx + dir * (60 + w * .62 * e ** 1.5), y = horizon - 12 - horizon * .86 * e ** 2.1, turnBy = -Math.atan2(horizon * .86 * 2.1 * e ** 1.1, w * .62 * 1.5 * e ** .5 + 60)
      plane(x, y, turnBy, p.size * (.55 + e * .7), p.left, Math.min(1, e * 9, (1 - e) * 6)); if (Math.sin(clock * 9) > .75) lamp(x, y, 1.7, '#ff5b4a', Math.min(1, (1 - e) * 6)) }
    // The ground
    if (h - horizon > 1) { const ground = g!.createLinearGradient(0, horizon, 0, Math.min(h, horizon + 420)); ground.addColorStop(0, css(look.field)); ground.addColorStop(1, css(look.edge)); g!.globalAlpha = 1; g!.fillStyle = ground; g!.fillRect(0, horizon, w, h - horizon) }
    g!.globalAlpha = 1
  }
  function tick(time: number) {
    frame = requestAnimationFrame(tick)
    if (!seen || document.hidden) { last = time; return }
    const dt = Math.min(.05, (time - last) / 1000 || 0); last = time; clock += dt; mx += (tx - mx) * dt * 3; my += (ty - my) * dt * 3
    if (turned) turned = Math.min(1, turned + dt / .9)
    next -= dt; if (next < 0) { next = 9 + Math.random() * 6; planes.push({ t: 0, left: Math.random() < .35, size: 34 }) }
    for (const p of planes) p.t += dt / 6.5
    while (planes.length && planes[0].t > 1) planes.shift()
    draw()
  }
  const move = (e: PointerEvent) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1 }, takeoff = () => { planes.push({ t: 0, left: false, size: 46 }); next = 9 }, turn = () => { look = to = LOOKS[now = name()]; cloud = puff(look.cloud); if (open) pile(); draw() }
  const size = new ResizeObserver(() => { measure(); draw() }), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting }), themes = new MutationObserver(turn)
  measure(); draw(); size.observe(band); view.observe(canvas)
  if (still) themes.observe(root, { attributes: true, attributeFilter: ['data-sky'] })
  else { frame = requestAnimationFrame(tick); addEventListener('pointermove', move, { passive: true }); addEventListener('takeoff', takeoff) }
  return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); themes.disconnect(); removeEventListener('pointermove', move); removeEventListener('takeoff', takeoff) }
}
