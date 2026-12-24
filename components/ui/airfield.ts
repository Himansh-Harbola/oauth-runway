import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Raycaster, RepeatWrapping, Scene, Shape, SphereGeometry,
  SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Material, type Texture,
} from 'three'
import type { SkyName } from './sky.ts'
import { FRONT, Turntable } from './turntable.ts'

/**
 * The airfield in three dimensions: an island with one runway for each kind of user. Green is the stretch you roll on your own, amber is the
 * provider's wait, the barrier opens where the wait ends, and there the plane takes off. The same squeezed time scale as every flat runway of the site.
 */
export type Track = { work: number; end: number; state: 'bar' | 'open' | 'stop' | 'unknown' }
export type Field = { show(tracks: Track[], logo: string | null): void; launch(): void; /** A moment in percent of the scale: everything stands as it would then. Null: the planes tell their story by themselves. */ time(percent: number | null): void; point(lane: number | null): void; /** Turns the view back to where it began. */ front(): void; stop(): void }

type Air = { sun: string; power: number; from: [number, number, number]; up: string; down: string; fill: number; grass: string; soil: string; rock: string; road: string; wall: string; glass: string; tree: string; puff: string; accent: string; lamps: number; shine: number }
const AIRS: Record<SkyName, Air> = {
  dawn: { sun: '#ffd2a6', power: 2.9, from: [-70, 42, 46], up: '#ffd9cf', down: '#7b5a8c', fill: 1.5, grass: '#9fce92', soil: '#c08f7a', rock: '#8d6a86', road: '#4b4763', wall: '#fff4ec', glass: '#ffb98a', tree: '#5f9a7c', puff: '#fff1ea', accent: '#e0527f', lamps: .5, shine: .55 },
  day: { sun: '#fff6e0', power: 3.1, from: [-52, 78, 50], up: '#e6f3ff', down: '#8fb39a', fill: 1.7, grass: '#7ccb6c', soil: '#c49a6c', rock: '#9c8474', road: '#46505f', wall: '#ffffff', glass: '#79c4ff', tree: '#3f9d63', puff: '#ffffff', accent: '#1f6fe5', lamps: .12, shine: .15 },
  dusk: { sun: '#ffb27d', power: 2.8, from: [70, 40, 40], up: '#d9a6f2', down: '#4b2a72', fill: 1.9, grass: '#4f9c8b', soil: '#8a5270', rock: '#63407a', road: '#372e5c', wall: '#ffeaf3', glass: '#ffc772', tree: '#2f7f78', puff: '#f3b3b8', accent: '#ff7d4d', lamps: 1, shine: .95 },
  night: { sun: '#b9ccff', power: 1.9, from: [54, 66, 34], up: '#7096e0', down: '#152244', fill: 1.4, grass: '#2f6f60', soil: '#3c4160', rock: '#2c3857', road: '#1d2538', wall: '#c9d6f2', glass: '#ffdc8c', tree: '#1f5148', puff: '#5a719e', accent: '#38e0b8', lamps: 1, shine: 1 },
}
const LONG = 134, DEEP = 62, GO = '#27c485', HOLD = '#ffb02e', SIGN = '#ffc92e', X = (percent: number) => percent - 50
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const scatter = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = RepeatWrapping
  return t
}

/**
 * `pins`: the labels of the page, one for each lane. The scene moves them, the page writes them. `beside`: the box with the same lanes as rows; while it
 * stands next to the picture, the island keeps clear of it and `wires` join each row to its runway. Throws where the browser has no WebGL.
 */
export function build(canvas: HTMLCanvasElement, pins: HTMLElement, wires: SVGSVGElement, beside: () => HTMLElement | null, still: boolean): Field {
  const box = canvas.parentElement!, root = document.documentElement
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.setClearColor(0, 0)
  const scene = new Scene(), camera = new PerspectiveCamera(22, 2, 10, 900), rubbish: { dispose(): void }[] = [renderer]
  const name = (): SkyName => (root.dataset.sky as SkyName) in AIRS ? root.dataset.sky as SkyName : 'day'
  let air = name()

  // Materials that change with the time of day
  const paints: [MeshStandardMaterial | MeshBasicMaterial, keyof Air][] = []
  const paint = (key: keyof Air, more = {}) => { const m = new MeshStandardMaterial({ color: AIRS[air][key] as string, roughness: .85, metalness: 0, ...more }); paints.push([m, key]); return m }
  const grass = paint('grass'), soil = paint('soil', { flatShading: true }), rock = paint('rock', { flatShading: true, side: DoubleSide }), road = paint('road', { roughness: .95 }), wall = paint('wall', { roughness: .6 }), tree = paint('tree', { flatShading: true }), puff = paint('puff', { roughness: 1, transparent: true, opacity: .94 }), accent = paint('accent', { roughness: .45, side: DoubleSide })
  const glass = paint('glass', { roughness: .2, metalness: .1 }); glass.emissive.set(AIRS[air].glass); glass.emissiveIntensity = AIRS[air].shine
  const white = new MeshStandardMaterial({ color: '#ffffff', roughness: .38, metalness: .05, side: DoubleSide }), dark = new MeshStandardMaterial({ color: '#1b2433', roughness: .35, metalness: .2 }), yellow = new MeshStandardMaterial({ color: SIGN, roughness: .6, emissive: SIGN, emissiveIntensity: .18 })
  const red = new MeshBasicMaterial({ color: '#ff4b3a' }), green = new MeshBasicMaterial({ color: '#4dffb0' }), stripe = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false }), mist = new MeshStandardMaterial({ color: AIRS[air].puff, transparent: true, opacity: .5, roughness: 1, depthWrite: false })
  const sun = new DirectionalLight(AIRS[air].sun, AIRS[air].power), sky = new HemisphereLight(AIRS[air].up, AIRS[air].down, AIRS[air].fill)
  sun.position.set(...AIRS[air].from); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06
  Object.assign(sun.shadow.camera, { left: -86, right: 86, top: 56, bottom: -56, near: 1, far: 260 }); scene.add(sun, sky)
  const add = (parent: Object3D, shape: BufferGeometry, m: Material | Material[], x = 0, y = 0, z = 0, cast = true, receive = true) => { const o = new Mesh(shape, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; parent.add(o); return o }

  // The island
  const land = new Group(); scene.add(land)
  const outline = (w: number, d: number, r: number) => { const s = new Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s }
  const lawn = new ExtrudeGeometry(outline(LONG, DEEP, 17), { depth: 1.5, bevelSize: .9, bevelThickness: .8, bevelSegments: 3, curveSegments: 14 }).rotateX(-Math.PI / 2)
  add(land, lawn, grass, 0, -2.3, 0, false); add(land, new ExtrudeGeometry(outline(LONG - 1.5, DEEP - 1.5, 16.5), { depth: 3, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), soil, 0, -5.4, 0, false)
  {
    const r = scatter(11), rings = 6, around = 46, at: number[][][] = [], points: number[] = []
    for (let k = 0; k <= rings; k++) { const t = k / rings, s = 1 - t ** 1.25 * .93; at.push(Array.from({ length: around }, (_, i) => { const a = i / around * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), e = .42; return [Math.sign(c) * Math.abs(c) ** e * (LONG / 2 - 1.6) * s * (k ? .9 + r() * .16 : 1), -5.2 - t * 17 * (k ? .86 + r() * .3 : 1) - (k && i % 5 === 0 ? r() * 3 : 0), Math.sign(n) * Math.abs(n) ** e * (DEEP / 2 - 1.6) * s * (k ? .88 + r() * .2 : 1)] })) }
    for (let k = 0; k < rings; k++) for (let i = 0; i < around; i++) { const a = at[k][i], b = at[k][(i + 1) % around], c = at[k + 1][i], d = at[k + 1][(i + 1) % around]; points.push(...a, ...b, ...c, ...b, ...d, ...c) }
    const under = new BufferGeometry(); under.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); under.computeVertexNormals(); add(land, under, rock, 0, 0, 0, false, false)
    for (const [x, y, z, s] of [[-58, -20, 22, 2.6], [50, -23, 20, 3.4], [66, -15, 6, 1.7]]) { const stone = add(land, new IcosahedronGeometry(s, 0), rock, x, y, z, false, false); stone.scale.y = 1.4 }
  }

  // Buildings at the far side: a terminal with the app's own sign, two hangars, the tower
  const windows = drawn(512, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#0008'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 4, h); g.fillRect(0, h * .55, w, 4) })
  glass.map = windows; glass.emissiveMap = windows
  const back = -DEEP / 2 + 6.5
  add(land, new BoxGeometry(38, 5, 7), wall, 0, 2.2, back); for (const side of [3.6, -3.6]) add(land, new BoxGeometry(36, 3.1, .5), glass, 0, 2.2, back + side, false); add(land, new CylinderGeometry(6.7, 6.7, 40, 24, 1, false, Math.PI / 2 - .62, 1.24).rotateZ(Math.PI / 2), wall, 0, -.75, back)
  for (const x of [29.5, 40]) { add(land, new CylinderGeometry(4.8, 4.8, 8.5, 24, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), wall, x, -.1, back); add(land, new CircleGeometry(3.9, 24, 0, Math.PI), dark, x, 0, back + 4.3, false, false) }
  const tower = new Group(); tower.position.set(53, 0, back + 2); land.add(tower)
  add(tower, new CylinderGeometry(1.35, 2, 13.5, 16), wall, 0, 6, 0); add(tower, new CylinderGeometry(3.5, 2.5, 3, 12), glass, 0, 14, 0); add(tower, new CylinderGeometry(3.9, 3.9, .6, 12), wall, 0, 15.8, 0); add(tower, new CylinderGeometry(2.8, 2.6, .5, 12), wall, 0, 12.4, 0); add(tower, new CylinderGeometry(.12, .12, 4, 6), wall, 0, 18, 0); add(tower, new SphereGeometry(.42, 10, 8), red, 0, 20.1, 0, false, false)
  const beam = new Group(), ray0 = drawn(4, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#555'); s.addColorStop(1, '#000'); g.fillStyle = s; g.fillRect(0, 0, w, h) }), light = new MeshBasicMaterial({ color: '#fff3cf', map: ray0, transparent: true, opacity: .2, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }); beam.position.y = 17; tower.add(beam)
  for (const side of [1, -1]) { const cone = add(beam, new ConeGeometry(4.6, 42, 20, 1, true), light, side * 21, 0, 0, false, false); cone.rotation.z = side * Math.PI / 2 }
  const dish = new Group(); dish.position.set(16.5, 6, back); land.add(dish); add(dish, new CylinderGeometry(.18, .18, 2.4, 8), wall, 0, 0, 0); { const d = add(dish, new SphereGeometry(1.7, 16, 8, 0, Math.PI * 2, 0, 1.05), white, .2, 1.7, 0); d.rotation.z = 1.9 }

  // The sign of the app on the terminal, and small on every tail
  const plate = drawn(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 256, 256, 56); g.fill() }), badge = new MeshBasicMaterial({ map: plate, transparent: true })
  const board = new Group(); board.position.set(8, 11.4, back + .8); land.add(board); add(board, new BoxGeometry(9.4, 9.4, .7), white, 0, 0, -.42); add(board, new PlaneGeometry(9, 9), badge, 0, 0, 0, false, false); add(board, new PlaneGeometry(9, 9).rotateY(Math.PI), badge, 0, 0, -.84, false, false); for (const x of [-3, 3]) add(board, new BoxGeometry(.4, 5, .4), dark, x, -5.6, -.5)
  let wanted: string | null | undefined, brand: string | null = null
  /** The strongest colour of a logo. The app's planes wear it. */
  function main(g: CanvasRenderingContext2D): string | null {
    try {
      const { data } = g.getImageData(40, 40, 176, 176), bins = Array.from({ length: 24 }, () => [0, 0, 0, 0]), c = new Color(), hsl = { h: 0, s: 0, l: 0 }; let ink = 0
      for (let i = 0; i < data.length; i += 16) { if (data[i + 3] < 200) continue; c.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255).getHSL(hsl); if (hsl.l < .3 && hsl.s < .3) ink++; if (hsl.s < .35 || hsl.l > .9 || hsl.l < .12) continue; const b = bins[Math.min(23, Math.floor(hsl.h * 24))]; b[0] += hsl.s; b[1] += data[i]; b[2] += data[i + 1]; b[3]++; (b as number[])[4] = ((b as number[])[4] ?? 0) + data[i + 2] }
      const top = bins.reduce((a, b) => b[0] > a[0] ? b : a) as number[]
      return top[3] > 40 ? `rgb(${Math.round(top[1] / top[3])}, ${Math.round(top[2] / top[3])}, ${Math.round(top[4] / top[3])})` : ink > 40 ? '#28303d' : null
    } catch { return null }
  }
  function sign(logo: string | null) {
    if (logo === wanted) return
    wanted = logo
    const g = (plate.image as HTMLCanvasElement).getContext('2d')!, clear = () => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 256, 256, 56); g.fill() }
    if (!logo) { clear(); g.fillStyle = '#1b2433'; g.font = '800 150px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 138); brand = null; look(air); plate.needsUpdate = true; flip = 1; return }
    const picture = new Image(); picture.onload = () => { if (wanted !== logo) return; clear(); const k = 158 / Math.max(picture.width || 1, picture.height || 1), w = (picture.width || 1) * k, h = (picture.height || 1) * k; g.drawImage(picture, 128 - w / 2, 128 - h / 2, w, h); brand = main(g); look(air); plate.needsUpdate = true; flip = 1; if (still) frame() }; picture.src = `/api/logo/${logo}`
  }

  // Trees
  {
    const r = scatter(5), spots: [number, number, number][] = []
    for (let i = 0; i < 400 && spots.length < 58; i++) { const x = (r() - .5) * (LONG - 9), z = (r() - .5) * (DEEP - 7), edge = Math.abs(x) > 60 || z < back + 5; if (!edge || (x > -23 && x < 47 && z < back + 8) || Math.hypot(x - 53, z - back) < 6 || Math.abs(x) + Math.abs(z) * 1.2 > 84) continue; spots.push([x, z, .7 + r() * .8]) }
    const crown = new InstancedMesh(new ConeGeometry(1.25, 3.4, 7), tree, spots.length), trunk = new InstancedMesh(new CylinderGeometry(.2, .26, 1, 5), soil, spots.length), o = new Object3D()
    spots.forEach(([x, z, s], i) => { o.position.set(x, 2.1 * s, z); o.scale.setScalar(s); o.updateMatrix(); crown.setMatrixAt(i, o.matrix); o.position.y = .3 * s; o.updateMatrix(); trunk.setMatrixAt(i, o.matrix) }); crown.castShadow = trunk.castShadow = true; crown.receiveShadow = true; land.add(crown, trunk)
  }

  // Clouds around and below
  const clouds: { group: Group; speed: number; base: number }[] = [], ball = new SphereGeometry(1, 18, 12)
  { const r = scatter(23); for (const [x, y, z, s] of [[-88, 12, -34, 1.1], [82, 24, -46, 1.2], [-52, -24, 34, 1.25], [18, -27, 36, 1.5], [88, -16, 22, 1.2], [-98, -14, 10, 1.4]]) { const c = new Group(); for (let i = 0; i < 7; i++) { const p = add(c, ball, puff, (i - 3) * 3.3 + r() * 1.5, r() * 2.2 - (Math.abs(i - 3) * .55), r() * 4 - 2, false, false); p.scale.set(3.4 + r() * 2 - Math.abs(i - 3) * .5, 2.5 + r() * 1.5 - Math.abs(i - 3) * .35, 3 + r()) } c.position.set(x, y, z); c.scale.setScalar(s); scene.add(c); clouds.push({ group: c, speed: .5 + r() * .8, base: x }) } }

  // Signs for the time scale along the front edge
  ;['1 hour', '1 day', '1 week', '1 month', '3 months'].forEach((words, i) => {
    const face = drawn(512, 168, (g, w, h) => { g.fillStyle = '#15130a'; g.fillRect(0, 0, w, h); g.fillStyle = SIGN; g.fillRect(9, 9, w - 18, h - 18); g.fillStyle = '#15130a'; g.font = '800 104px "Overpass Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words, w / 2, h / 2 + 12) })
    const x = X((i + 1) * 20) - (i === 4 ? 1.5 : 0), post = new Group(), front = new MeshBasicMaterial({ map: face }); post.position.set(x, 0, DEEP / 2 - 4.2); post.rotation.x = -.22; land.add(post)
    add(post, new BoxGeometry(12.4, 4.2, .7), dark, 0, 2.5, -.4); add(post, new PlaneGeometry(12, 3.94), front, 0, 2.5, 0, false, false); add(post, new PlaneGeometry(12, 3.94).rotateY(Math.PI), front, 0, 2.5, -.8, false, false)
    const line = add(land, new PlaneGeometry(.34, 42), stripe, X((i + 1) * 20), .06, 2.5, false, false); line.rotation.x = -Math.PI / 2
  })

  // One plane, built once and copied for each lane
  const swept = (points: [number, number][], thick: number) => { const s = new Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }) }
  const plane = new Group(), pilot = new MeshStandardMaterial({ color: '#16202f', roughness: .15, metalness: .3, side: DoubleSide })
  {
    const profile = ([[.02, -5.7], [.24, -5.5], [.52, -4.6], [.8, -3.1], [.95, -1.5], [.98, 0], [.98, 3], [.9, 3.9], [.68, 4.7], [.36, 5.2], [.02, 5.4]] as const).map(([x, y]) => new Vector2(x, y))
    const bend = (g: BufferGeometry) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < -2) p.setY(i, p.getY(i) + (p.getX(i) + 2) ** 2 * .05); g.computeVertexNormals(); return g }
    add(plane, bend(new LatheGeometry(profile, 26).rotateZ(-Math.PI / 2)), white)
    add(plane, bend(new LatheGeometry(profile.map(v => new Vector2(v.x * 1.012, v.y)), 18, .62, Math.PI - 1.24).rotateZ(-Math.PI / 2)), accent, 0, 0, 0, false)
    add(plane, new LatheGeometry([[.915, 3.95], [.815, 4.4], [.7, 4.76]].map(([x, y]) => new Vector2(x, y)), 12, -Math.PI / 2 - .95, 1.9).rotateZ(-Math.PI / 2), pilot, 0, 0, 0, false, false)
    const pane = new InstancedMesh(new BoxGeometry(.24, .3, .05), dark, 30), o = new Object3D(); for (let i = 0; i < 30; i++) { const side = i < 15 ? 1 : -1; o.position.set(-3 + (i % 15) * .46, .3, side * .945); o.updateMatrix(); pane.setMatrixAt(i, o.matrix) } plane.add(pane)
    for (const side of [1, -1]) {
      const wing = add(plane, swept([[1.3, .5], [-1.35, 6.2], [-2.3, 6.2], [-1.2, .5]], .13).rotateX(Math.PI / 2), white, 0, -.32, 0); wing.rotation.x = -.1 * side; wing.scale.z = side
      const tip = add(plane, swept([[0, 0], [-.55, 1], [-.95, 1], [-.95, 0]], .06), accent, -1.35, .26, side * 6.2, true, false); tip.rotation.x = side * .2
      const fin = add(plane, swept([[.7, .2], [-.55, 2.4], [-1.1, 2.4], [-.6, .2]], .09).rotateX(Math.PI / 2), white, -4.5, .62, 0); fin.scale.z = side
      add(plane, new CylinderGeometry(.5, .4, 1.8, 16).rotateZ(-Math.PI / 2), accent, .35, -.86, side * 2.3); add(plane, new CircleGeometry(.4, 16).rotateY(Math.PI / 2), dark, 1.26, -.86, side * 2.3, false, false)
      add(plane, new CylinderGeometry(.34, .34, .3, 12).rotateX(Math.PI / 2), dark, -.7, -1.22, side * .8); add(plane, new SphereGeometry(.13, 8, 6), side > 0 ? green : red, -1.75, .3, side * 6.25, false, false)
      const mark = add(plane, new PlaneGeometry(1.7, 1.7), badge, -5.12, 2.35, side * .16, false, false); if (side < 0) mark.rotation.y = Math.PI
    }
    add(plane, swept([[-3.3, .72], [-4.9, 3.7], [-5.95, 3.7], [-5.35, .95]], .16), accent, 0, 0, -.08); add(plane, new CylinderGeometry(.26, .26, .3, 12).rotateX(Math.PI / 2), dark, 3.5, -1.28, 0)
    plane.position.y = 1.62
  }

  // The lanes. Six exist, as many show as the answer has.
  const marks = drawn(2048, 128, (g, w, h) => { g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(26, 13 + i * 18, 74, 10); for (let x = 150; x < w - 60; x += 74) g.fillRect(x, h / 2 - 3, 42, 6); g.globalAlpha = .75; g.fillRect(12, 3, w - 24, 3); g.fillRect(12, h - 6, w - 24, 3); g.fillRect(w - 34, 8, 7, h - 16) })
  const chevron = drawn(64, 64, (g, w, h) => { g.fillStyle = '#dff5e9'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(8, 6); g.lineTo(24, 6); g.lineTo(46, 32); g.lineTo(24, 58); g.lineTo(8, 58); g.lineTo(30, 32); g.fill() }, true)
  const hatch = drawn(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5a1c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 0); g.lineTo(0, 32); g.fill(); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.lineTo(0, 64); g.fill() }, true)
  const fade = drawn(128, 4, (g, w, h) => { const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, '#fff'); s.addColorStop(.35, '#ddd'); s.addColorStop(1, '#000'); g.fillStyle = s; g.fillRect(0, 0, w, h) })
  const halo = drawn(64, 64, (g, w) => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.25, '#ffffff9c'); s.addColorStop(1, '#fff0'); g.fillStyle = s; g.fillRect(0, 0, w, w) })
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), slab = new BoxGeometry(117, .5, 1), lamp = new SphereGeometry(.2, 8, 6)
  const lit = new PointsMaterial({ map: halo, vertexColors: true, size: 2.6, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: AIRS[air].lamps }), lampPaint = new MeshBasicMaterial({ color: '#ffffff' })
  type Lane = { group: Group; road: Mesh; mark: Mesh; work: Mesh; wait: Mesh; line: Mesh; pole: Group; arm: Group; cross: Group; fog: Group; plane: Group; lamps: Points; size: number; track: Track; now: { work: number; end: number; show: number }; z: number; wide: number; phase: number; time: number; raised: number; hot: number; away: number }
  const lanes: Lane[] = Array.from({ length: 6 }, (_, i) => {
    const group = new Group(); land.add(group)
    const base = add(group, slab, road, 0, .02, 0, false), mark = add(group, flat, new MeshBasicMaterial({ map: marks, transparent: true, opacity: .8, depthWrite: false }), 0, .3, 0, false, false); mark.scale.set(116, 1, 1)
    const own = (map: Texture) => { const t = map.clone(); t.needsUpdate = true; return t }, a = own(chevron), b = own(hatch)
    const work = add(group, flat, new MeshStandardMaterial({ color: GO, map: a, emissive: GO, emissiveMap: a, emissiveIntensity: .32, roughness: .7 }), 0, .34, 0, false), wait = add(group, flat, new MeshStandardMaterial({ color: HOLD, map: b, emissive: HOLD, emissiveMap: b, emissiveIntensity: .3, roughness: .7, transparent: true }), 0, .33, 0, false)
    const line = add(group, new BoxGeometry(.5, .12, 1), yellow, 0, .38, 0, false)
    const pole = new Group(); group.add(pole); add(pole, new CylinderGeometry(.16, .16, 8.4, 8), white, 0, 4.2, 0); add(pole, new SphereGeometry(.42, 12, 10), yellow, 0, 8.5, 0)
    const arm = new Group(); arm.position.set(0, 1.9, 0); pole.add(arm); add(arm, new BoxGeometry(.4, 1.1, .7), dark, 0, 0, 0); for (let n = 0; n < 7; n++) add(arm, new BoxGeometry(.22, .34, 1.12), n % 2 ? white : red, 0, 0, 1 + n * 1.12)
    const cross = new Group(); cross.position.set(4, .5, 0); group.add(cross); for (const turn of [.7, -.7]) { const bar = add(cross, new BoxGeometry(13, .3, 1.5), red, 0, 0, 0, false, false); bar.rotation.y = turn }
    const fog = new Group(); group.add(fog); const r = scatter(31 + i); for (let n = 0; n < 9; n++) { const p = add(fog, ball, mist, 0, 1, 0, false, false); p.userData = { at: n / 8, lift: r() * 1.4, big: 2.4 + r() * 1.8, sway: r() * 6 } }
    const jet = plane.clone(); group.add(jet)
    const spots: number[] = [], shades: number[] = []; for (let n = 0; n <= 28; n++) for (const side of [-.5, .5]) { spots.push(-58 + n * 116 / 28, .5, side); shades.push(...n === 0 ? [.3, 1, .6] : n === 28 ? [1, .25, .2] : [1, .93, .72]) }
    const dots = new BufferGeometry(); dots.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3)); dots.setAttribute('color', new BufferAttribute(new Float32Array(shades), 3)); const lamps = new Points(dots, lit); group.add(lamps)
    const heads = new InstancedMesh(lamp, lampPaint, spots.length / 3), o = new Object3D(); heads.name = 'heads'; for (let n = 0; n < spots.length / 3; n++) { o.position.set(spots[n * 3], .42, 0); o.updateMatrix(); heads.setMatrixAt(n, o.matrix) } heads.frustumCulled = lamps.frustumCulled = false; group.add(heads)
    return { group, road: base, mark, work, wait, line, pole, arm, cross, fog, plane: jet, lamps, size: 1, track: { work: 0, end: 0, state: 'unknown' }, now: { work: 0, end: 0, show: 0 }, z: 0, wide: 8, phase: 0, time: i * .9, raised: 0, hot: 0, away: 0 }
  })
  let count = 0, flip = 0, hot: number | null = null, when: number | null = null, seenWhen = 0
  // The moment you chose: a wall of light across all lanes
  const glow = new MeshBasicMaterial({ map: drawn(4, 64, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#fff0'); s.addColorStop(1, '#ffffff'); g.fillStyle = s; g.fillRect(0, 0, w, h) }), transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }), edge = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })
  const veil = add(land, new PlaneGeometry(47, 12).rotateY(Math.PI / 2), glow, 0, 6.3, 2.5, false, false), foot = add(land, new PlaneGeometry(.6, 47).rotateX(-Math.PI / 2), edge, 0, .5, 2.5, false, false)

  function show(tracks: Track[], logo: string | null) {
    const n = Math.min(tracks.length, 6), gap = n < 4 ? 13.4 : 42 / n, wide = n < 4 ? 8.6 : gap * .66, first = count === 0
    count = n; sign(logo)
    lanes.forEach((lane, i) => {
      if (i >= n) { lane.track = { ...lane.track, work: 0, end: 0 }; return }
      const z = (i - (n - 1) / 2) * gap + (n < 4 ? 3 : 4), changed = JSON.stringify(lane.track) !== JSON.stringify(tracks[i])
      if (lane.now.show < .01 || first) { lane.z = z; lane.now.work = lane.now.end = 0 }
      lane.track = tracks[i]; lane.wide = wide; lane.size = n < 4 ? 1 : wide / 8.6 * 1.12; lane.group.userData.z = z
      const o = new Object3D(), heads = lane.group.getObjectByName('heads') as InstancedMesh, dots = lane.lamps.geometry.attributes.position as BufferAttribute
      for (let k = 0; k < dots.count; k++) { const side = (k % 2 - .5) * (wide + .9); dots.setZ(k, side); o.position.set(dots.getX(k), .42, side); o.updateMatrix(); heads.setMatrixAt(k, o.matrix) } dots.needsUpdate = true; heads.instanceMatrix.needsUpdate = true
      if (changed || first) { lane.phase = 0; lane.time = -i * .35 }
    })
    if (still) { for (const lane of lanes) { lane.now = { ...lane.track, show: lanes.indexOf(lane) < n ? 1 : 0 }; lane.z = lane.group.userData.z ?? 0 } frame() }
  }

  /** The plane's story: roll through your work, creep through the wait, stop at the barrier, take off where users can connect. */
  function fly(lane: Lane, dt: number) {
    const before = lane.phase, was = lane.away
    roll(lane, dt)
    if ((lane.phase === 3 && before === 2 && lane.track.state === 'bar') || (was === 0 && lane.away > 0)) wave(lane)
  }
  /** The row of a plane that leaves says so at the same moment. */
  function wave(lane: Lane) {
    const row = list?.children[lanes.indexOf(lane)] as HTMLElement | undefined
    if (row && !still) { row.dataset.gone = ''; setTimeout(() => { delete row.dataset.gone }, 2400) }
  }
  function roll(lane: Lane, dt: number) {
    const { work, end } = lane.now, { state } = lane.track, jet = lane.plane, waits = end - work > .4
    lane.time += dt
    let p = 0, y = 0, pitch = 0, bank = 0, side = 0, size = lane.size
    const stand = 5.6 * lane.size, leave = (s: number) => { p = end - stand + 10 * s + 78 * s * s; const up = clamp((s - .16) / .84); y = 34 * up ** 1.9; pitch = Math.min(.3, up * 1.2) * (1 - up * .3); bank = -clamp((s - .4) * 1.4) * .42; side = -26 * clamp((s - .3) / .7) ** 2; size *= clamp((1 - s) * 5) }
    if (when !== null && (state === 'bar' || state === 'open')) {
      const gone = state === 'bar' && when >= end - .15
      lane.away = still ? (gone ? .5 : 0) : clamp(lane.away + (gone ? dt / 3.6 : -dt / .6)); lane.raised += ((gone || !waits ? 1 : 0) - lane.raised) * (still ? 1 : Math.min(1, dt * 7))
      if (lane.away > 0) leave(lane.away); else p = Math.max(0, Math.min(seenWhen, state === 'open' ? work + 9 : end)) - stand
      lane.phase = 0; lane.time = 0
    }
    else if (still || state === 'stop' || state === 'unknown') { p = state === 'stop' ? 7 : state === 'unknown' ? 6 : end - 5.5; lane.raised = state === 'bar' && still ? 1 : 0; if (state === 'open' && still) p = work + 6 }
    else {
      const spans = [1.4 + work / 100 * 4.2, waits ? 1.6 + (end - work) / 100 * 8 : .01, waits && state === 'bar' ? .75 : .01, state === 'open' ? .01 : 4.3, 1.5]
      while (lane.time > spans[lane.phase]) { lane.time -= spans[lane.phase]; lane.phase = (lane.phase + 1) % 5 }
      const t = clamp(lane.time / spans[lane.phase])
      if (lane.phase === 0) { p = -stand + work * ease(t); size *= clamp(t * 5) }
      else if (lane.phase === 1) { p = work - stand + (end - work) * t; if (state === 'open') size *= clamp((1 - t) * 3) }
      else if (lane.phase === 2) p = end - stand
      else if (lane.phase === 3 && state !== 'open') leave(t)
      else size = 0
      lane.raised += ((lane.phase === 2 || lane.phase === 3 || !waits ? 1 : 0) - lane.raised) * Math.min(1, dt * 7)
    }
    jet.visible = size > .01; jet.position.set(X(p), .3 + y + 1.62 * size, side); jet.rotation.set(bank, side < -1 ? clamp(-side / 60) * .9 : 0, pitch, 'YZX'); jet.scale.setScalar(Math.max(size, .001))
    lane.arm.rotation.x = -lane.raised * 1.35
  }

  // The view: a slow sway, the mouse leans it, a hand turns it
  const table = new Turntable(), lean = { x: 0, y: 0, toX: 0, toY: 0 }
  let far = 170, free = 1, intro = still ? 1 : 0, clock = 0, raf = 0, last = 0, seen = true, changed = 0, w = 1, h = 1, behind = false
  let asked = -1e4
  const eye = new Vector3(), spot = new Vector3(), talls: number[] = [], wides: number[] = [], lifts: number[] = [], rows: { x: number; y: number }[] = []
  let left = 0, list: Element | null = null
  function measure() {
    w = box.clientWidth; h = box.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h; place(); aim()
  }
  /** Where the rows beside the picture are. They move when the answer changes, so this is looked at again and again. */
  function place() {
    const panel = beside()?.firstElementChild, here = box.getBoundingClientRect(), there = panel?.getBoundingClientRect(), next = there && there.top < here.bottom - 40 && there.bottom > here.top + 40 && there.right - here.left < w * .62 ? there.right - here.left : 0
    list = next ? panel!.querySelector('.groups') : null; rows.length = 0
    for (const row of list?.children ?? []) { const strip = (row.querySelector('.strip') ?? row).getBoundingClientRect(); rows.push({ x: next, y: strip.top + strip.height / 2 - here.top }) }
    if (Math.abs(next - left) > 1) { left = next; aim() }
  }
  /** The island fills the space that is free. */
  function aim() {
    const half = Math.tan(camera.fov * Math.PI / 360); free = (w - left) / w
    far = Math.max((left ? 72 : 77) / (half * camera.aspect * free), left ? 35 * h / Math.max(h - 215, 200) / half : 29 / half); camera.setViewOffset(w, h, -left / 2, left ? -h * .035 : h * .1, w, h); camera.updateProjectionMatrix()
  }
  /** Seen from its narrow side the island is deep, and its near end comes close. The view steps back as far as the corners need. */
  function room(azimuth: number, height: number) {
    const tall = Math.tan(camera.fov * Math.PI / 360), wide = tall * camera.aspect * free * 1.03, s = Math.sin(azimuth), c = Math.cos(azimuth); let most = far
    for (const x of [-LONG / 2, LONG / 2]) for (const z of [-DEEP / 2, DEEP / 2]) { const near = x * s + z * c, depth = near * Math.cos(height); most = Math.max(most, depth + Math.abs(x * c - z * s) / wide, depth + Math.abs(near * Math.sin(height) + 2.6) / (tall * .72)) }
    return most
  }
  function look(now: SkyName) {
    const a = AIRS[now]; air = now
    for (const [m, key] of paints) (m.userData.to ??= new Color()).set(m === accent && brand ? brand : a[key] as string)
    changed = still ? 0 : 1.2
    if (still) mix(1)
  }
  const tint = new Color()
  function mix(k: number) {
    const a = AIRS[air]
    for (const [m] of paints) if (m.userData.to) m.color.lerp(m.userData.to, k)
    glass.emissive.lerp(tint.set(a.glass), k); glass.emissiveIntensity += (a.shine - glass.emissiveIntensity) * k; sun.color.lerp(tint.set(a.sun), k); sun.intensity += (a.power - sun.intensity) * k; sun.position.lerp(eye.set(...a.from), k); sky.color.lerp(tint.set(a.up), k); sky.groundColor.lerp(tint.set(a.down), k); sky.intensity += (a.fill - sky.intensity) * k; lit.opacity += (a.lamps - lit.opacity) * k; light.opacity += ((a.lamps > .3 ? .2 : 0) - light.opacity) * k; mist.color.copy(puff.color)
  }
  function frame() {
    const sway = still ? 0 : Math.sin(clock * .22) * .045, start = 1 - ease(clamp(intro)), azimuth = table.turn + sway + lean.x * .07 + start * .9, height = clamp(table.tilt + lean.y * .035 + start * .55, .06, 1.45), reachOut = room(azimuth, height) * (1 + start * .7)
    camera.position.set(Math.sin(azimuth) * Math.cos(height) * reachOut, Math.sin(height) * reachOut + 1, Math.cos(azimuth) * Math.cos(height) * reachOut); camera.lookAt(1, 2.6, 0); land.position.y = still ? 0 : Math.sin(clock * .7) * .55
    renderer.render(scene, camera)
    const labels = pins.children, spots: { from: number; to: number; y: number; tall: number }[] = []
    // Asking the page for sizes costs time, and a hand that turns the view would feel it.
    const now = performance.now(), ask = still || (now - asked > 300 && !table.held)
    if (ask) { asked = now; place() }
    const away = table.away > .8 || Math.abs(table.tilt - FRONT.tilt) > .5, joined = clamp((1.2 - table.away) / .4)
    if (away !== 'away' in box.dataset) { if (away) box.dataset.away = ''; else delete box.dataset.away }
    for (let i = 0; i < wires.children.length; i++) {
      const wire = wires.children[i] as SVGGElement, row = rows[i]
      if (!row || i >= count) { wire.style.opacity = '0'; continue }
      spot.set(-59.4, .6, 0).applyMatrix4(lanes[i].group.matrixWorld).project(camera)
      const x = (spot.x + 1) / 2 * w, y = (1 - spot.y) / 2 * h, bend = Math.max(26, (x - row.x) * .55), way = `M${row.x} ${row.y.toFixed(1)}C${(row.x + bend).toFixed(1)} ${row.y.toFixed(1)} ${(x - bend).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
      wire.children[0].setAttribute('d', way); wire.children[1].setAttribute('d', way); wire.children[2].setAttribute('cx', x.toFixed(1)); wire.children[2].setAttribute('cy', y.toFixed(1)); wire.style.opacity = String(clamp((intro - .7) * 4) * joined)
    }
    if (ask || !talls.length) for (let i = 0; i < labels.length; i++) { const flag = labels[i].firstElementChild as HTMLElement | null; talls[i] = flag?.offsetHeight ?? 50; wides[i] = flag?.offsetWidth ?? 190 }
    // From behind, the first lane is the nearest one.
    const facing = Math.cos(azimuth); behind = behind ? facing < .08 : facing < -.08
    for (let k = 0; k < labels.length; k++) {
      const i = behind ? k : labels.length - 1 - k, lane = lanes[i], el = labels[i] as HTMLElement
      if (!lane || i >= count) { el.style.opacity = '0'; continue }
      const { state } = lane.track; spot.set(X(state === 'stop' ? 26 : state === 'unknown' ? 30 : lane.now.end), state === 'stop' || state === 'unknown' ? 6 : 8.9, state === 'bar' ? -lane.wide / 2 - .9 : 0).applyMatrix4(lane.group.matrixWorld).project(camera)
      // Labels that would cover each other: the one that stands farther away goes up, on a longer pole.
      const x = (spot.x + 1) / 2 * w, foot = (1 - spot.y) / 2 * h, tall = talls[i] ?? 50, wide = wides[i] ?? 190, was = el.dataset.side === 'left'
      // It hangs to the left of its pole in the right half of the picture, and wherever it would leave the screen.
      const side = (spot.x > (was ? .42 : .58) || x - 18 + wide > w - (was ? 26 : 8)) && x + 18 - wide > 4 ? 'left' : 'right', from = side === 'left' ? x + 18 - wide : x - 18, to = from + wide; let y = foot
      for (let again = true; again;) { again = false; for (const s of spots) if (from < s.to + 5 && to > s.from - 5 && y > s.y - s.tall - 7 && y - tall < s.y) { y = s.y - s.tall - 7; again = true } }
      spots.push({ from, to, y, tall }); const lift = foot - y; lifts[i] = still || lifts[i] === undefined ? lift : lifts[i] + (lift - lifts[i]) * .16
      const pole = `${Math.max(0, lifts[i]).toFixed(0)}px`
      if (el.style.getPropertyValue('--pole') !== pole) el.style.setProperty('--pole', pole)
      if (el.dataset.side !== side) el.dataset.side = side
      // The list puts the last lane on top, which is right from the front. From behind the first one is nearer, and no pole may cross its words.
      const near = behind ? String(labels.length - 1 - k) : ''; if (el.style.getPropertyValue('--near') !== near) el.style.setProperty('--near', near)
      el.style.transform = `translate(${x.toFixed(1)}px, ${(foot - lifts[i]).toFixed(1)}px)`; el.style.opacity = String(clamp((intro - .55) * 3))
    }
  }
  function tick(time: number) {
    raf = requestAnimationFrame(tick)
    if (!seen || document.hidden) { last = time; return }
    const dt = Math.min(.05, (time - last) / 1000 || 0); last = time; clock += dt; intro = Math.min(1, intro + dt / 2.4)
    if (name() !== air) look(name())
    if (changed > 0) { changed -= dt; mix(Math.min(1, dt * 5)) }
    const k = Math.min(1, dt * 5); lean.x += (lean.toX - lean.x) * k; lean.y += (lean.toY - lean.y) * k; table.step(dt)
    step(dt); frame()
  }
  function step(dt: number) {
    const k = still ? 1 : Math.min(1, dt * 4.5)
    if (when !== null) seenWhen += (when - seenWhen) * (still ? 1 : Math.min(1, dt * 7))
    glow.opacity += ((when === null ? 0 : .62) - glow.opacity) * k; edge.opacity = glow.opacity * 1.5; veil.visible = foot.visible = glow.opacity > .02; veil.position.x = foot.position.x = X(seenWhen)
    lanes.forEach((lane, i) => {
      const on = i < count ? 1 : 0, n = lane.now, { track } = lane, open = track.state === 'open', shut = track.state === 'stop', blank = track.state === 'unknown'
      n.show += (on - n.show) * k; n.work += (track.work - n.work) * k; n.end += (track.end - n.end) * k; lane.z += ((lane.group.userData.z ?? 0) - lane.z) * k; lane.hot += ((hot === i ? 1 : 0) - lane.hot) * k
      lane.group.visible = n.show > .02; if (!lane.group.visible) return
      lane.group.position.set(0, .1 - (1 - n.show) * 3 + lane.hot * .7, lane.z); lane.group.scale.set(1, Math.max(n.show, .01), 1)
      const wide = lane.wide, green = lane.work.material as MeshStandardMaterial, amber = lane.wait.material as MeshStandardMaterial, len = Math.max(n.end - n.work, .01)
      lane.road.scale.z = wide + .9; lane.mark.scale.z = wide
      lane.work.visible = n.work > .3; lane.work.scale.set(Math.max(n.work, .01), 1, wide * .8); lane.work.position.x = X(n.work / 2); green.map!.repeat.set(Math.max(1, n.work / 5), 1); green.map!.offset.x = -clock * .55
      lane.wait.visible = len > .4; lane.wait.scale.set(len, 1, wide * .8); lane.wait.position.x = X(n.work + len / 2); amber.map!.repeat.set(len / 5, wide * .8 / 5); amber.map!.offset.x = -clock * .12
      if (!!amber.alphaMap !== open) { amber.alphaMap = open ? fade : null; amber.needsUpdate = true }
      green.emissiveIntensity = .3 + lane.hot * .3 + (lit.opacity > .4 ? .22 : 0); amber.emissiveIntensity = .28 + lane.hot * .3 + (lit.opacity > .4 ? .2 : 0)
      lane.line.visible = len > .4 && !shut && !blank; lane.line.scale.z = wide; lane.line.position.x = X(n.work)
      lane.pole.visible = !shut && !blank && !open; lane.pole.position.set(X(n.end), 0, -wide / 2 - .9); lane.arm.visible = len > .4; lane.arm.scale.z = wide / 8.6; lane.cross.visible = shut; lane.cross.scale.setScalar(wide / 8.6)
      lane.fog.visible = open || blank
      if (lane.fog.visible) for (const p of lane.fog.children) { const u = p.userData, from = blank ? 20 : n.end - 13, span = blank ? 74 : 20, s = u.big * wide / 8.6 * (.92 + .08 * Math.sin(clock * .8 + u.sway)); p.position.set(X(from + span * u.at) + Math.sin(clock * .4 + u.sway) * .8, .8 + u.lift, Math.sin(u.sway * 3) * wide * .28); p.scale.set(s * 1.5, s * .8, s) }
      fly(lane, dt)
    })
    if (flip > 0) { flip = Math.max(0, flip - dt * 1.4); board.rotation.y = ease(flip) * Math.PI * 2 }
    beam.rotation.y = clock * 1.1; dish.rotation.y = clock * .8
    for (const c of clouds) c.group.position.x = c.base + Math.sin(clock * .05 * c.speed + c.base) * 9
  }

  // Hands on it
  const ray = new Raycaster(), point = new Vector2()
  const launch = () => lanes.forEach((lane, i) => { if (i < count && lane.track.state === 'bar' && lane.phase < 3) { lane.phase = 3; lane.time = 0; wave(lane) } })
  // A hand may land on a label too: a pull turns the view, and a click still opens the link.
  let press: { x: number; y: number; at: number; id: number; pulled: boolean; label: boolean } | null = null, quiet = -1e3
  const settle = () => { for (let i = 0; i < 8; i++) table.step(1); frame() }
  // The pull counts from where the hand went down. A quick one is over after one or two reports of the mouse, and none of its way may be lost.
  const take = (e: PointerEvent, from: { x: number; y: number; at: number }) => { table.grab(from.x, from.y, from.at, w); box.dataset.held = ''; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId) }
  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || (e.target as Element).closest('button')) return
    press = { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId, pulled: false, label: e.target !== canvas }
    if (!press.label) take(e, press)
  }
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) { if (e.pointerType === 'mouse') { lean.toX = e.clientX / innerWidth * 2 - 1; lean.toY = e.clientY / innerHeight * 2 - 1 } return }
    // The button was let go where nobody could tell us, as in a menu of the browser.
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return drop()
    if (!press.pulled && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= 5) { press.pulled = true; box.dataset.used = ''; if (!table.held) { take(e, press); const link = document.activeElement; if (link instanceof HTMLElement && pins.contains(link)) link.blur() } }
    if (!table.held) return
    table.drag(e.clientX, e.clientY, e.timeStamp); if (still) { table.step(1); frame() }
  }
  const drop = () => { press = null; table.release(Infinity); delete box.dataset.held; if (still) settle() }
  const up = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return
    const { pulled, label } = press; if (e.type !== 'pointerup') return drop()
    press = null; table.release(still ? Infinity : e.timeStamp); delete box.dataset.held; if (pulled) quiet = e.timeStamp; if (still) return settle()
    if (pulled || label) return
    const r = canvas.getBoundingClientRect(); point.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(point, camera)
    const hit = lanes.findIndex((lane, i) => i < count && lane.track.state === 'bar' && lane.phase < 3 && ray.intersectObject(lane.plane, true).length > 0); if (hit >= 0) { lanes[hit].phase = 3; lanes[hit].time = 0; wave(lanes[hit]) }
  }
  /** The click after a pull is none, and a link is not to be carried off by the browser. */
  const click = (e: MouseEvent) => { if (e.timeStamp - quiet < 300) { e.preventDefault(); e.stopPropagation() } }, carry = (e: Event) => e.preventDefault()
  const hands = (on: boolean) => {
    const set = on ? 'addEventListener' as const : 'removeEventListener' as const
    box[set]('pointerdown', down as EventListener); box[set]('click', click as EventListener, true); box[set]('dragstart', carry)
    window[set]('pointermove', move as EventListener, { passive: true }); window[set]('pointerup', up as EventListener); window[set]('pointercancel', up as EventListener); window[set]('blur', drop)
  }
  const size = new ResizeObserver(() => { measure(); frame() }), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting }), themes = new MutationObserver(() => { look(name()); frame() })
  measure(); size.observe(box); view.observe(box)
  if (still) themes.observe(root, { attributes: true, attributeFilter: ['data-sky'] })
  else { raf = requestAnimationFrame(tick); addEventListener('takeoff', launch) }
  hands(true)

  return {
    show(tracks, logo) { show(tracks, logo); if (still) { step(0); frame() } }, launch, time(percent) { if (when === null && percent !== null) seenWhen = percent; when = percent; if (still) { step(0); frame() } }, point(lane) { hot = lane }, front() { table.front(); if (still) settle() },
    stop() {
      cancelAnimationFrame(raf); size.disconnect(); view.disconnect(); themes.disconnect(); hands(false); removeEventListener('takeoff', launch)
      scene.traverse(o => { if (o instanceof Mesh || o instanceof Points) { o.geometry.dispose(); for (const m of [o.material].flat() as (Material & { map?: Texture | null })[]) { m.map?.dispose(); m.dispose() } } }); rubbish.forEach(r => r.dispose())
    },
  }
}
