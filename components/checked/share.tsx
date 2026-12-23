import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import type { AnswerLine } from '@/lib/answer.ts'
import type { BoardCell } from '@/lib/view.ts'
import { MARKS, reach } from '../ui/scale.ts'

/**
 * The picture a chat shows when somebody pastes a link: the runways of one app at night.
 * It is drawn on the server, where no stylesheet applies, so the colours of the night sky stand here as plain values.
 */
export const SIZE = { width: 1200, height: 630 }
const INK = '#f3f6ff', SOFT = '#b9c4e4', GO = '#35d08c', HOLD = '#ffb52e', STOP = '#ff7d69', SIGN = '#ffc92e', ON_SIGN = '#15130a'
const picture = (width: number, height: number, inside: string) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${inside}</svg>`).toString('base64')}`

/** Always the same sky: the places of the stars come from a fixed row of numbers. None stands where the words are, or it would look like a full stop. */
const SKY = (() => {
  let n = 7; const next = () => (n = (n * 16807) % 2147483647) / 2147483647
  const stars = Array.from({ length: 260 }, () => ({ x: next() * 1200, y: next() * 600, r: .6 + next() * 1.4, o: .25 + next() * .6 })).filter(s => s.y < 26 || s.x < 46 || s.x > 1154 || (s.y > 112 && s.y < 196 && s.x > 960)).map(s => `<circle cx="${Math.round(s.x)}" cy="${Math.round(s.y)}" r="${s.r.toFixed(1)}" fill="#fff" opacity="${s.o.toFixed(2)}"/>`).join('')
  const lights = Array.from({ length: 27 }, (_, i) => `<circle cx="${i * 46 + 2}" cy="622" r="9" fill="${SIGN}" opacity=".16"/><circle cx="${i * 46 + 2}" cy="622" r="3" fill="#fff3cf"/>`).join('')
  const glow = (id: string, colour: string, strength: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${strength}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`
  return picture(1200, 630, `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b20"/><stop offset=".6" stop-color="#101a45"/><stop offset="1" stop-color="#1b2a63"/></linearGradient>${glow('a', '#2ee6b0', .34)}${glow('b', '#7c5cff', .42)}${glow('c', '#38a8ff', .26)}</defs>
    <rect width="1200" height="630" fill="url(#n)"/>${stars}<ellipse cx="980" cy="40" rx="560" ry="210" fill="url(#b)"/><ellipse cx="640" cy="-10" rx="620" ry="170" fill="url(#a)"/><ellipse cx="180" cy="90" rx="430" ry="170" fill="url(#c)"/>${lights}`)
})()
const MARK = picture(32, 32, `<rect width="32" height="32" rx="8" fill="${SIGN}"/><path d="M13.2 5h5.6L25 27H7z" fill="${ON_SIGN}"/><path d="M16 8v3.2M16 14v4M16 21.3v4.2" stroke="${SIGN}" stroke-width="2.1"/>`)
const PLANE = 'M22.8 12c0 .9-1.6 1.6-3.5 1.6h-4.2l-5 7.9H7.8l2.2-7.9H5.7L4 15.9H2.2L3.3 12 2.2 8.1H4l1.7 2.3H10L7.8 2.5h2.3l5 7.9h4.2c1.9 0 3.5.7 3.5 1.6z'

/** One lane, with the same measures as on the page: green work, the yellow line, the hatched wait and what stands at its end. */
function lane(cell: BoardCell | null, w: number, h: number) {
  const { work, end } = cell ? reach(cell) : { work: 0, end: 0 }, state = cell?.state ?? 'unknown', x = work / 100 * w, to = end / 100 * w, mid = h / 2, side = h * .74
  const dashes = (from: number, until: number, colour: string) => Array.from({ length: Math.max(0, Math.floor((until - from - 12) / 34)) }, (_, i) => `<rect x="${from + 12 + i * 34}" y="${mid - 1.5}" width="19" height="3" fill="${colour}"/>`).join('')
  const stripes = to > x ? Array.from({ length: Math.ceil((to - x + h) / 22) + 1 }, (_, i) => { const at = x - h + i * 22; return `<path d="M${at} ${h}L${at + h} 0h11L${at + 11} ${h}z" fill="${HOLD}"/>` }).join('') : ''
  const stand = Math.min(to + 9, w - side - 6)
  const sign = state === 'stop' ? `<path d="M${mid - 9} ${mid - 9}l18 18m0-18l-18 18" stroke="${STOP}" stroke-width="6" stroke-linecap="round"/>`
    : state === 'open' ? `<g transform="translate(${Math.min(to - side * .9, w - side - 4)} ${(h - side) / 2}) scale(${side / 24})" fill="none" stroke="${HOLD}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 8.2a4.6 4.6 0 1 1 6.7 4.1c-1.5.8-2.2 1.5-2.2 3"/><path d="M12 20.2v.1"/></g>`
    : state === 'unknown' ? '' : `<path transform="translate(${stand} ${(h - side) / 2}) scale(${side / 24})" d="${PLANE}" fill="${INK}"/>`
  return picture(w, h, `<defs><clipPath id="r"><rect width="${w}" height="${h}" rx="9"/></clipPath><clipPath id="w"><rect x="${x}" width="${Math.max(to - x, 0)}" height="${h}"/></clipPath>
    <linearGradient id="g"><stop offset="0" stop-color="#1fae74"/><stop offset="1" stop-color="${GO}"/></linearGradient><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="${x}" x2="${to}" y1="0" y2="0"><stop offset=".2" stop-color="#fff"/><stop offset=".95" stop-color="#000"/></linearGradient><mask id="m"><rect width="${w}" height="${h}" fill="${state === 'open' ? 'url(#f)' : '#fff'}"/></mask></defs>
    <g clip-path="url(#r)"><rect width="${w}" height="${h}" fill="${state === 'stop' ? '#5a2230' : '#ffffff'}" fill-opacity="${state === 'stop' ? 1 : state === 'unknown' ? .07 : .13}"/>${dashes(to, w, '#ffffff38')}
    <rect width="${x}" height="${h}" fill="url(#g)"/>${dashes(0, x, '#ffffffa6')}
    <g mask="url(#m)"><g clip-path="url(#w)"><rect x="${x}" width="${Math.max(to - x, 0)}" height="${h}" fill="#7d5411"/>${stripes}</g></g>
    ${to > x ? `<rect x="${x}" width="7" height="${h}" fill="${ON_SIGN}"/><rect x="${x + 1.5}" width="4" height="${h}" fill="${SIGN}"/>` : ''}${sign}</g>`)
}

/** As many conditions as fit, in their order: a later one never takes the place of one that was left out. "Personal, non-commercial use only" must not be lost with the link. */
const fitting = (text: string, room: number) => {
  const [first, ...rest] = text.split('; '), end = rest.findIndex((_, i) => [first, ...rest.slice(0, i + 1)].join('; ').length > room)
  return [first, ...(end < 0 ? rest : rest.slice(0, end))].join('; ')
}

const kept = new Map<string, string>()
/** The logo as data, or null when the service is slow, does not answer or does not know the app. */
async function logoData(slug: string): Promise<string | null> {
  const had = kept.get(slug)
  if (had) return had
  try {
    const response = await fetch(`https://logos.composio.dev/api/${encodeURIComponent(slug)}`, { signal: AbortSignal.timeout(1800), redirect: 'error' }), type = response.headers.get('content-type')?.split(';')[0].trim() ?? ''
    if (!response.ok || !/^image\/(?:svg\+xml|png|jpeg)$/.test(type)) return null
    const body = Buffer.from(await response.arrayBuffer())
    if (!body.byteLength || body.byteLength > 200_000 || (type === 'image/svg+xml' && body.includes('composio-fallback'))) return null
    const data = `data:${type};base64,${body.toString('base64')}`
    if (kept.size < 60) kept.set(slug, data)
    return data
  } catch { return null }
}

let letters: Promise<{ name: string; data: Buffer; weight: 500 | 800; style: 'normal' }[]> | null = null
/** The font of the site, as two plain cuts. Without them the picture is drawn in the built-in font. */
const fonts = () => letters ??= Promise.all([readFile(join(process.cwd(), 'components/checked/share-500.ttf')), readFile(join(process.cwd(), 'components/checked/share-800.ttf'))])
  .then(([plain, heavy]) => [{ name: 'Overpass', data: plain, weight: 500 as const, style: 'normal' as const }, { name: 'Overpass', data: heavy, weight: 800 as const, style: 'normal' as const }]).catch(() => [])

export type Share = { title: string; question: string; logo?: string | null; /** For the first letter, when there is no logo. */ app?: string; lines: AnswerLine[]; /** Stands above the lanes, for example whose lanes they are. */ label?: string; foot?: string }

function Card({ title, question, app, lines, label, foot, logo }: Omit<Share, 'logo'> & { logo: string | null }) {
  const many = lines.length > 4, four = lines.length === 4, home = !app && !!label, tall = many ? 24 : four ? 32 : home ? 36 : 42, wide = many ? 330 : 588, tile = many ? 62 : 84
  const brand = <div style={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-start', fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}><img src={MARK} width={42} height={42} style={{ marginRight: 12 }} alt="" />{!(app && title.length > 18) && <div style={{ display: 'flex', paddingTop: 5 }}>OAuth Runway</div>}</div>
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', color: INK, fontFamily: 'Overpass', fontWeight: 500 }}>
      <img src={SKY} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} alt="" />
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: many ? '34px 64px 38px' : home ? '32px 64px 36px' : '42px 64px 48px', justifyContent: 'space-between' }}>
        {home && brand}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {app && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tile, height: tile, marginRight: 24, borderRadius: tile * .26, background: '#fff', color: ON_SIGN, fontSize: tile * .58, fontWeight: 800, paddingTop: logo ? 0 : tile * .1 }}>{logo ? <img src={logo} width={tile * .64} height={tile * .64} style={{ objectFit: 'contain' }} alt="" /> : app.charAt(0).toUpperCase()}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', maxWidth: app ? 760 : 1072 }}>
              <div style={{ display: 'flex', fontSize: app ? (title.length > 18 ? 50 : many ? 56 : 70) : home ? 61 : 70, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>{title}</div>
              <div style={{ display: 'flex', fontSize: many ? 27 : 32, color: SOFT, marginTop: many ? 4 : 8, lineHeight: 1.2 }}>{question}</div>
            </div>
          </div>
          {!home && brand}
        </div>
        {label && <div style={{ display: 'flex', fontSize: 25, color: SIGN, fontWeight: 800 }}>{label}</div>}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {lines.map((l, i) => {
            const [who, ...choice] = l.who.split(', '), option = choice.join(', '), small = l.small && !many ? fitting(l.small, four && who !== 'Anyone' ? 42 : 84) : ''
            return (
              <div key={i} style={{ display: 'flex', alignItems: many ? 'center' : 'flex-end', marginTop: i ? (many ? 13 : four ? 16 : home ? 9 : 20) : 0 }}>
                {many && <div style={{ display: 'flex', flexDirection: 'column', width: 344, paddingRight: 18, lineHeight: 1.15 }}><span style={{ fontSize: 26, fontWeight: 800 }}>{who}</span><span style={{ fontSize: 21, color: SOFT }}>{option}</span></div>}
                <div style={{ display: 'flex', flexDirection: 'column', width: wide }}>
                  {!many && <div style={{ display: 'flex', alignItems: 'baseline', fontSize: four ? 26 : 31, fontWeight: 800, marginBottom: 3, lineHeight: 1.2 }}>{who}{option && <span style={{ fontWeight: 500, color: SOFT, marginLeft: 12, fontSize: 25 }}>{option}</span>}</div>}
                  <img src={lane(l.cell, wide, tall)} width={wide} height={tall} alt="" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingLeft: 26, lineHeight: 1.18, justifyContent: 'center' }}>
                  <span style={{ fontSize: many ? 25 : l.big.length > 22 ? 32 : 36, fontWeight: 800, letterSpacing: '-0.02em' }}>{l.big}</span>
                  {small && <span style={{ fontSize: 22, color: SOFT }}>{small}</span>}
                </div>
              </div>)
          })}
          {!many && lines.some(l => l.cell && l.cell.state !== 'unknown') && <div style={{ display: 'flex', position: 'relative', width: wide, height: 24, marginTop: 8, fontSize: 20, color: SOFT }}>{MARKS.map((m, i) => <div key={m} style={{ display: 'flex', position: 'absolute', left: (i + 1) * wide / 5 - 50, width: 100, justifyContent: 'center' }}>{m}</div>)}</div>}
        </div>
        {foot && <div style={{ display: 'flex', fontSize: 27, color: SOFT }}>{foot}</div>}
      </div>
    </div>
  )
}

/** A picture always comes back: without the logo when that is what breaks it, and in the built-in font when the site's own is missing. */
export async function drawn({ logo: slug, ...share }: Share): Promise<Response> {
  const [logo, own] = await Promise.all([slug ? logoData(slug) : null, fonts()])
  for (const [picture, letters] of [[logo, own], [null, own], [null, []]] as const) {
    try {
      const image = new ImageResponse(<Card {...share} logo={picture} />, { ...SIZE, ...(letters.length ? { fonts: [...letters] } : {}) }), body = await image.arrayBuffer()
      // A picture without its logo is not kept for long: the next visitor may get the whole one.
      if (body.byteLength) return new Response(body, { headers: { 'content-type': 'image/png', 'cache-control': `public, max-age=${slug && !picture ? 600 : 86_400}` } })
    } catch { /* The next round leaves out more. */ }
  }
  return new Response(null, { status: 500 })
}
