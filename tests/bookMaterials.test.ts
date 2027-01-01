import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { TILES } from '../scripts/bake-book-materials.ts'
import { composite, ratio, rgb, secondEditionTokens } from './contrast'

/** What the open book is made of (src/shell.css): its tiles, where they are used, and every ink on them. */
type RGB = [number, number, number]
const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
const { paper, black } = secondEditionTokens()
const token = (stock: Record<string, string>, name: string) => rgb(stock[name]!)
const tiles = Object.fromEntries([...css.matchAll(/--tile-(\w+): url\(([^)]*)\);/g)].map(([, name, url]) => [name!, url!]))
const bytes = (name: string) => Buffer.from(tiles[name]!.replace('data:image/png;base64,', ''), 'base64')
const pixels = (png: Buffer) => sharp(png).ensureAlpha().toColourspace('srgb').raw().toBuffer()

/** The darkest and lightest grey a tile, or the paper over its clouds, can show anywhere. */
async function shades(name: 'paper' | 'linen'): Promise<[number, number]> {
  const range = async (tile: string) => {
    const data = await pixels(bytes(tile)), greys = data.filter((_, at) => at % 4 === 0)
    return { low: Math.min(...greys), high: Math.max(...greys), alpha: data[3]! / 255 }
  }
  const top = await range(name)
  if (name === 'linen') return [top.low, top.high]
  const under = await range('mottle')
  return [top.low * top.alpha + under.low * (1 - top.alpha), top.high * top.alpha + under.high * (1 - top.alpha)]
}
function colour(text: string): { color: RGB; alpha: number } {
  if (/^#[0-9A-F]{8}$/i.test(text)) return { color: rgb(text.slice(0, 7)), alpha: parseInt(text.slice(7), 16) / 255 }
  if (text === '#0000') return { color: [0, 0, 0], alpha: 0 }
  const parts = text.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/)
  if (!parts) throw new Error('an unread colour: ' + text)
  return { color: [Number(parts[1]), Number(parts[2]), Number(parts[3])], alpha: Number(parts[4]) }
}
/** Every gradient's stops, read once: the ribbon alone asks for tens of thousands of points. */
const read = new Map<string, { color: RGB; alpha: number; at: number }[]>()
/** The colour of `linear-gradient(90deg, …)` at a share of its length, blended with its alpha as CSS blends it. */
function gradientAt(source: string, share: number): { color: RGB; alpha: number } {
  const stops = read.get(source) ?? source.split(/,\s*(?![^(]*\))/).map(part => part.trim().match(/^(.*?)(?: ([\d.]+)%)?$/)!)
    .map((part, at) => ({ ...colour(part[1]!), at: part[2] ? Number(part[2]) / 100 : at ? 1 : 0 }))
  read.set(source, stops)
  if (share >= stops.at(-1)!.at) return stops.at(-1)!
  const next = Math.max(1, stops.findIndex(stop => stop.at >= share)), a = stops[next - 1]!, b = stops[next]!
  const t = (share - a.at) / (b.at - a.at), alpha = a.alpha * (1 - t) + b.alpha * t
  return { alpha, color: a.color.map((c, i) => alpha ? (c * a.alpha * (1 - t) + b.color[i]! * b.alpha * t) / alpha : 0) as RGB }
}
const over = (top: { color: RGB; alpha: number }, ground: RGB) => composite(top.color, ground, top.alpha)
const grey = (level: number): RGB => [level, level, level]
const worst = (ink: RGB, grounds: RGB[]) => Math.min(...grounds.map(ground => ratio(ink, ground)))
/** The wash and the flat colour of the surface a rule paints over a tile. */
function surface(selector: string): { wash: { color: RGB; alpha: number }; flat: RGB } {
  const at = css.indexOf(`\n${selector} {`)
  if (at < 0) throw new Error('no rule ' + selector)
  const found = css.slice(at, css.indexOf('}', at)).match(/linear-gradient\((rgb\([^)]*\)), \1\), var\(--(?:paper|linen)\), (#[0-9A-F]{6})/i)
  if (!found) throw new Error('no material in ' + selector)
  return { wash: colour(found[1]!), flat: rgb(found[2]!) }
}
const washes = [...css.matchAll(/--leaf-wash: (rgb\([^)]*\)); --leaf-stock|--leaf-wash: (rgb\([^)]*\));\n/g)].map(found => colour(found[1] ?? found[2]!))
const stocks = [...css.matchAll(/--leaf-stock: (#[0-9A-F]{6});/gi)].map(found => rgb(found[1]!))
const leaf = { light: { wash: washes[0]!, flat: stocks[0]! }, dark: { wash: washes[1]!, flat: stocks[1]! } }
const hung = ".opened-book:is([data-layout='page'], [data-layout='spread'])"

/* The open book's own markup under the stylesheet, so an ink or a shadow is the one the cascade gives, whichever rule
   it comes from. jsdom runs as a library here, as in tests/stockCascade.test.ts, and ships no types. */
type Styled = { getPropertyValue(name: string): string }
type Page = { window: { document: { documentElement: { dataset: Record<string, string> }; querySelector(name: string): unknown; body: { innerHTML: string } }; getComputedStyle(element: unknown): Styled } }
const { JSDOM } = createRequire(import.meta.url)('jsdom') as { JSDOM: new (html: string) => Page }
const { window: drawn } = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body></body></html>`)
function draw(theme: 'light' | 'dark', layout: 'phone' | 'page' | 'spread', { photograph = true, scroller = '' } = {}) {
  drawn.document.documentElement.dataset.theme = theme
  const ticket = `<button class="book-ticket"><span class="ticket-stock"><span class="ticket-back">Back to week</span><span class="ticket-week">Jan</span></span><span class="ticket-close"><i></i>Close</span></button>`
  drawn.document.body.innerHTML = `<div class="opened-book" data-stock="black" data-layout="${layout}"><section class="book-leaf" data-stock="paper"><div class="book-front">
    ${photograph ? '<div class="opened-photograph"><picture class="photograph-picture"></picture></div>' : ''}
    <div class="front-title"><h3 class="book-title">Title</h3><p class="book-tagline">Tagline</p></div>
    <p class="book-disclosure"><span class="disclose-photo">a</span><span class="disclose-title">b</span><span class="disclose-tagline">c</span></p></div>
    <div class="book-plaque" ${scroller && `data-scroller="${scroller}"`}></div></section>${layout === 'phone' ? `<div class="book-pass"><p class="pass-stub">FERGIE<span>FT</span></p>${ticket}</div>` : ticket}</div>`
  const style = (name: string) => {
    const element = drawn.document.querySelector('.opened-book ' + name)
    if (!element) throw new Error('nothing drawn at ' + name)
    return drawn.getComputedStyle(element)
  }
  const ink = (name: string): RGB => {
    const found = style(name), named = found.getPropertyValue('color').match(/^var\((--[\w-]+)\)$/), text = named ? found.getPropertyValue(named[1]!).trim() : found.getPropertyValue('color')
    const parts = text.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    if (!parts && !/^#[0-9A-F]{6}$/i.test(text)) throw new Error(`an unread ink at ${name}: ${text}`)
    return parts ? [Number(parts[1]), Number(parts[2]), Number(parts[3])] : rgb(text)
  }
  return { style, ink }
}

describe('the tiles', () => {
  it('are the ones the baker makes, and are inline PNGs', async () => {
    expect(Object.keys(tiles).sort()).toEqual(['linen', 'mottle', 'paper'])
    for (const [name, png] of Object.entries(TILES)) {
      expect(tiles[name]).toMatch(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/)
      expect((await pixels(bytes(name))).equals(await pixels(png))).toBe(true)
    }
    expect(css.match(/url\(/g)).toHaveLength(3)
  })
  it('repeat without a seam: a row and the one after it differ as much across the edge as inside', async () => {
    for (const [name, size] of [['paper', 128], ['linen', 64]] as const) {
      const data = await pixels(bytes(name)), at = (x: number, y: number) => data[(y * size + x) * 4]!
      const step = (y: number) => Array.from({ length: size }, (_, x) => Math.abs(at(x, y) - at(x, (y + 1) % size))).reduce((sum, d) => sum + d) / size
      const inside = Array.from({ length: size - 1 }, (_, y) => step(y))
      expect(step(size - 1), name).toBeLessThanOrEqual(Math.max(...inside))
      expect(step(size - 1), name).toBeGreaterThanOrEqual(Math.min(...inside))
    }
  })
})

it('dresses the drawn layouts of the open book and nothing else', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g)]
  const dressed = rules.filter(([, , body]) => /var\(--(?:tile-\w+|paper|linen|leaf-paper)\)/.test(body!)).map(([, selector]) => selector!.trim())
  expect(dressed.length).toBeGreaterThan(8)
  // The stub is drawn on the phone alone (OpenedBook.tsx), and the names it uses are set on the drawn book.
  expect(dressed.filter(selector => !selector.includes('.opened-book') || !selector.includes('[data-layout'))).toEqual(['.pass-stub'])
  expect(rules.filter(([, , body]) => body!.includes('--tile-paper:')).map(([, selector]) => selector!.trim())).toEqual(['.opened-book[data-layout]'])
  // Rule of 20 Dec 2026: nothing is drawn over the picture, its grade or its frame.
  for (const [, selector, body] of rules) if (/opened-photograph|photograph-picture/.test(selector!) && selector!.includes('.opened-book')) expect(body, selector).not.toMatch(/filter|mask|blend|background|box-shadow/)
})

it('cuts the paper and the cloth, never the button, so its focus ring is whole', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, selector, body]) => [selector!.trim(), body!] as const)
  const button = rules.filter(([selector]) => /\.book-ticket(?::[\w-]+)*$/.test(selector))
  expect(button.length).toBeGreaterThan(3)
  for (const [selector, body] of button) expect(body, selector).not.toMatch(/(?:mask|clip-path|filter|overflow)\s*:/)
  const cut = rules.filter(([selector, body]) => /\.(?:book-ticket|ticket-|pass-)/.test(selector) && /(?:mask|clip-path)\s*:/.test(body)).map(([selector]) => selector)
  expect(cut).toEqual([hung + ' .ticket-stock::before', hung + ' .ticket-close::before'])
  // The ribbon's shadow falls on the ring outside the button, so the focused ticket goes without it, and the
  // ribbon keeps a stacking context of its own, or its cloth would slip behind the paper then.
  expect(css).toContain(`\n${hung} .book-ticket:focus-visible .ticket-close { filter: none; }\n`)
  expect(rules.find(([selector]) => selector === hung + ' .ticket-close')![1]).toContain('isolation: isolate;')
})

it('casts nothing new on a photograph: B3\'s shadows fall only where the ticket hangs on the heading\'s paper', () => {
  // On the page the ticket is over the picture, and on a spread whose register scrolls it is too.
  for (const { style } of [draw('light', 'page'), draw('light', 'page', { scroller: 'plaque' }), draw('light', 'spread', { scroller: 'plaque' })]) {
    expect(style('.ticket-stock').getPropertyValue('box-shadow')).toBe('0 6px 14px rgb(0 0 0 / .35)')
    expect(style('.ticket-close').getPropertyValue('filter')).toBe('none')
  }
  const { style } = draw('light', 'spread')
  expect(style('.ticket-stock').getPropertyValue('box-shadow')).toBe('1px 2px 3px rgb(19 12 8 / .22), 1px 1px 1px rgb(21 6 1 / .15)')
  // The list starts 2.4 px under the ribbon's foot. A 3 px fall leaves amber 4.50:1 there, measured in Chrome, and B3's 5 leaves 3.74.
  const falls = [...style('.ticket-close').getPropertyValue('filter').matchAll(/drop-shadow\([\d.]+px ([\d.]+)px ([\d.]+)px /g)].map(([, down, blur]) => [Number(down), Number(blur)])
  expect(falls).toHaveLength(2)
  for (const [down, blur] of falls) { expect(down).toBeLessThanOrEqual(2); expect(blur).toBeLessThanOrEqual(3) }
})

it('paints each surface in the colour it falls back to', async () => {
  const [low, high] = await shades('paper'), [slack, tight] = await shades('linen')
  const middle = (wash: { color: RGB; alpha: number }, a: number, b: number) => over(wash, grey((a + b) / 2))
  const near = (found: RGB, flat: RGB, slip: number) => found.forEach((channel, i) => expect(Math.abs(channel - flat[i]!)).toBeLessThanOrEqual(slip))
  for (const { wash, flat } of [leaf.light, leaf.dark, surface(hung + ' .ticket-stock::before'), surface(".opened-book[data-layout='phone'] .book-ticket")]) near(middle(wash, low, high), flat, 3)
  // Cloth is darker than its middle grey: most of a thread is in shade. A channel near 0 cannot follow it down.
  for (const { wash, flat } of [surface('.pass-stub'), surface(hung + ' .ticket-close::before'), surface(".opened-book[data-layout='spread'] .book-leaf")]) near(middle(wash, slack, tight), flat, 14)
})

describe('every ink on the materials is at least 4.5:1 on the least favourable tone', () => {
  const rows = ['fb-pulp-ink', 'fb-pulp-muted', 'fb-pitch', 'fb-amber', 'fb-alarm']
  it.each(['light', 'dark'] as const)('the leaf, %s', async theme => {
    const inks = theme === 'light' ? rows.map(name => [name, token(paper, name)] as const)
      : [...rows, 'fb-cover-ink', 'fb-cover-muted'].map(name => [name, token(black, name)] as const)
    const grounds = (await shades('paper')).map(level => over(leaf[theme].wash, grey(level)))
    for (const [name, ink] of inks) expect(worst(ink, grounds), name).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['light', 'dark'] as const)("the register, %s, from the column's first pixel to the edge that clips it", async theme => {
    const source = css.match(/linear-gradient\(90deg, (#110E0BCE[^;]*?)\),\n/)![1]!
    const sheen = [...css.matchAll(/--gutter-light: (rgb\([^)]*\));/g)].map(found => found[1]!)[theme === 'light' ? 0 : 1]!
    const shade = source.replace('var(--gutter-light)', sheen)
    const levels = await shades('paper'), inks = theme === 'light' ? paper : black
    // The spread's own arithmetic: --book-width and --book-inner, less the 16 px of board. At larger type a venue's name
    // runs on through the outer margin, so the column is read to the register's own edge and not only to its padding.
    const column = (vw: number, inset = 0) => {
      const page = Math.min(vw - 48, Math.max(1072, vw * 0.6 + 350)) / 2 - 16
      return [(Math.min(90, Math.max(38, vw * 0.03)) + inset) / page, 1] as const
    }
    expect(css).toContain('--book-width: min(100vw - 48px, max(1072px, 60vw + 350px));\n  --book-inner: clamp(38px, 3vw, 90px);\n  --book-outer: clamp(30px, 2.4vw, 72px);')
    const grounds = (inset: number) => [1120, 1280, 1440, 1920, 2560, 3000, 3840].flatMap(vw => {
      const [from, to] = column(vw, inset)
      return Array.from({ length: 401 }, (_, i) => from + (to - from) * i / 400).flatMap(share => levels.map(level => over(gradientAt(shade, share), over(leaf[theme].wash, grey(level)))))
    })
    // A row's red is a pill with a ground of its own. The warning prints red on the paper, 16 px in, past its border.
    for (const name of rows.slice(0, 4)) expect(worst(token(inks, name), grounds(0)), name).toBeGreaterThanOrEqual(4.5)
    expect(css).toContain(".opened-book[data-layout] .staleness { flex: none; margin: 8px 0 0; padding: 8px 12px; font-size: 13px; }")
    expect(css).toMatch(/\n\.staleness \{[^}]*border-left-width: 4px;/)
    expect(worst(token(inks, 'fb-alarm'), grounds(16)), 'the red warning').toBeGreaterThanOrEqual(4.5)
  })
  it.each(['light', 'dark'] as const)('the disclosure in the ink the book gives it, %s', async theme => {
    const grounds = (await shades('paper')).map(level => over(leaf[theme].wash, grey(level)))
    for (const layout of ['phone', 'page', 'spread'] as const) for (const photograph of [true, false]) {
      const { style, ink } = draw(theme, layout, { photograph }), where = `${layout}, ${photograph ? 'a' : 'no'} photograph`
      expect(style('.book-disclosure').getPropertyValue('background'), where).toBe('var(--leaf-paper)')
      for (const name of ['.book-disclosure', '.disclose-photo', '.disclose-title', '.disclose-tagline']) expect(worst(ink(name), grounds), `${name}, ${where}`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it.each(['light', 'dark'] as const)('the title of a book with no photograph, %s, from its first line', async theme => {
    // The scrim starts 40 px above the title's box and is whole by the time the box starts, however tall larger type makes it.
    const [, above, full] = css.match(/\n\.opened-book\[data-layout\] \.front-title::before \{[^}]*inset: -(\d+)px 0 0;\s*background: linear-gradient\(rgb\(10 10 12 \/ 0\), var\(--fb-scrim\) (\d+(?:px|%))\); \}/)!
    expect(full, 'the scrim is whole at a fixed height, not a share of the title').toMatch(/px$/)
    expect(parseInt(full!)).toBeLessThanOrEqual(Number(above))
    const scrim = colour(paper['fb-scrim']!), grounds = (await shades('paper')).map(level => over(scrim, over(leaf[theme].wash, grey(level))))
    for (const layout of ['phone', 'page'] as const) for (const name of ['.book-title', '.book-tagline']) expect(worst(draw(theme, layout, { photograph: false }).ink(name), grounds), `${name}, ${layout}`).toBeGreaterThanOrEqual(4.5)
  })
  it('the ticket, the stub and the ribbon', async () => {
    const levels = await shades('paper'), cloth = await shades('linen'), back = rgb(css.match(/\n\.ticket-back \{[^}]*color: (#[0-9A-F]{6});/i)![1]!)
    for (const selector of [hung + ' .ticket-stock::before', ".opened-book[data-layout='phone'] .book-ticket"]) {
      const grounds = levels.map(level => over(surface(selector).wash, grey(level)))
      for (const ink of [back, token(black, 'fb-cover-black')]) expect(worst(ink, grounds), selector).toBeGreaterThanOrEqual(4.5)
    }
    const print = token(black, 'fb-cover-ink')
    expect(worst(print, cloth.map(level => over(surface('.pass-stub').wash, grey(level))))).toBeGreaterThanOrEqual(4.5)
    const ribbon = css.slice(css.indexOf(`\n${hung} .ticket-close::before {`)), sheens = [ribbon.match(/linear-gradient\(90deg, (#430916D0[^;]*?)\),\n/)![1]!, ribbon.match(/linear-gradient\((#210006DA[^;]*?)\),\n/)![1]!] as const
    // The two edge stitches, each a dashed line some px in from its side, printed over the sheens.
    const stitches = [...ribbon.slice(0, ribbon.indexOf('}')).matchAll(/linear-gradient\(((?:rgb\([^)]*\)|#[0-9A-F]{8})) 55%, #0000 0\) (calc\(100% - )?([\d.]+)px\)? 0 \/ ([\d.]+)px [\d.]+px repeat-y/gi)]
      .map(([, thread, right, inset, width]) => ({ thread: colour(thread!), right: !!right, inset: Number(inset), width: Number(width) }))
    expect(stitches.map(stitch => stitch.right)).toEqual([false, true])
    // Where "Close" stands on the ribbon, in px across and in shares of its height. At 100% type it is 40 px of 72, and is
    // checked down to three quarters. Larger type spreads it to the 4 px of padding at each side, and from about 185% the
    // ribbon grows with it: 76.3 px at 200%, 106.2 at 300%. Read in Chrome at nine sizes in six windows, its letters then
    // stand between 0.14 of the height and 0.65, lowest on the short single page.
    expect(css).toMatch(/\.ticket-close \{ position: relative;[^}]*\n\s*padding: 18px 4px 0;/)
    const woven = surface(hung + ' .ticket-close::before').wash
    for (const { width, from, to, foot } of [{ width: 72, from: 16, to: 56, foot: 0.75 }, { width: 72, from: 4, to: 68, foot: 0.66 }, { width: 76.3, from: 4, to: 72.3, foot: 0.66 }, { width: 106.2, from: 4, to: 102.2, foot: 0.66 }]) {
      const grounds = Array.from({ length: Math.round((to - from) * 4) + 1 }, (_, i) => from + i / 4).flatMap(x => Array.from({ length: 31 }, (_, i) => (foot === 0.75 ? 0.15 : 0.13) * (1 - i / 30) + foot * i / 30).flatMap(y => {
        // Half a pixel to each side of a stitch can carry some of its thread.
        const sewn = stitches.find(stitch => { const left = stitch.right ? width - stitch.inset - stitch.width : stitch.inset; return x > left - 0.5 && x < left + stitch.width + 0.5 })
        return cloth.map(level => {
          const ground = over(gradientAt(sheens[0], x / width), over(gradientAt(sheens[1], y), over(woven, grey(level))))
          return sewn ? over(sewn.thread, ground) : ground
        })
      }))
      expect(worst(print, grounds), `"Close" from ${from} to ${to} px of ${width}`).toBeGreaterThanOrEqual(4.5)
      // The stitches stand clear of the word now, but only a pixel or two: one as pale as the letters would read as another.
      const threads = stitches.flatMap(stitch => Array.from({ length: 28 }, (_, i) => 0.13 + i * 0.02).flatMap(y => cloth.map(level => {
        const x = stitch.right ? width - stitch.inset - stitch.width / 2 : stitch.inset + stitch.width / 2
        return over(stitch.thread, over(gradientAt(sheens[0], x / width), over(gradientAt(sheens[1], y), over(woven, grey(level)))))
      })))
      expect(worst(print, threads), `the edge stitches of a ribbon ${width} px wide`).toBeGreaterThanOrEqual(2)
    }
    for (const theme of ['light', 'dark'] as const) for (const [layout, name, ink] of [['page', '.ticket-back', back], ['page', '.ticket-week', token(black, 'fb-cover-black')], ['page', '.ticket-close', print], ['phone', '.ticket-back', back], ['phone', '.pass-stub', print], ['phone', '.pass-stub span', print]] as const)
      expect(draw(theme, layout).ink(name), `${name}, ${layout}, ${theme}`).toEqual(ink)
  })
})

/* Browse to Apply (Living Editions, step 3): the leaf beside the register, its cards and its strip. */
it('leaves a finger on the editions’ leaf to the matches, except on paper that scrolls by itself', () => {
  expect(css).toContain(':is(.edition-leaf, .edition-block):not([data-scrolls], [data-scrolls] *) { touch-action: pan-x pinch-zoom; }')
})
it('gives the edition’s picture element the box it fills, which is what the no-words proof reads', () => {
  expect(css).toMatch(/\.edition-picture \{ display: block; position: absolute; inset: 0; /)
})
describe('the editions’ inks clear 4.5:1 against the least favourable tone behind them', () => {
  const section = css.slice(css.indexOf('/*\n * Browse to Apply (Living Editions, step 3;'))
  const inkOf = (theme: 'light' | 'dark', name: string) => {
    const rule = section.slice(section.indexOf(theme === 'light' ? '\n.opened-book[data-editions] {' : "\n:root[data-theme='dark'] .opened-book[data-editions] {"))
    const text = rule.slice(0, rule.indexOf('}')).match(new RegExp(`--${name}: ([^;]*);`))![1]!, token_ = text.match(/^var\(--(fb-[\w-]+)\)$/)
    return colour(token_ ? black[token_[1]!]! + 'FF' : /^#[0-9A-F]{6}$/i.test(text) ? text + 'FF' : text)
  }
  const least = (ink: RGB, grounds: RGB[], floor = 4.5) => expect(worst(ink, grounds)).toBeGreaterThanOrEqual(floor)

  for (const theme of ['light', 'dark'] as const) {
    it(`on the leaf’s paper and in the spread’s gutter, ${theme}`, async () => {
      const light = [...css.matchAll(/--gutter-light: (rgb\([^)]*\));/g)].map(found => found[1]!)[theme === 'light' ? 0 : 1]!
      const shade = section.match(/linear-gradient\(270deg, (#110E0BCE,.*?)\), var\(--leaf-paper\)/)![1]!.replace('var(--gutter-light)', light)
      const paper_ = (await shades('paper')).map(level => over(leaf[theme].wash, grey(level)))
      // The words keep this share of the leaf clear of the fold, or 28 px where that is more.
      const clear = [...section.matchAll(/--leaf-pad: \d+px max\(28px, ([\d.]+)%\)/g)].map(found => Number(found[1]) / 100)
      expect(clear).toHaveLength(2)
      const fold = Array.from({ length: 120 }, (_, i) => Math.min(...clear) + i * .008).flatMap(share => paper_.map(ground => over(gradientAt(shade, share), ground)))
      for (const name of ['card-ink', 'card-soft']) least(inkOf(theme, name).color, [...paper_, ...fold])
      least(inkOf(theme, 'card-blue').color, paper_, 3)
    })
    it(`on a card and its buttons, ${theme}`, async () => {
      const card = (await shades('paper')).map(level => over(inkOf(theme, 'card-wash'), grey(level)))
      expect(section).toContain('.card-button:not([data-strong]):hover { background: var(--card-hover); }')
      const hover = card.map(ground => over(inkOf(theme, 'card-hover'), ground))
      for (const name of ['card-ink', 'card-soft', 'card-red', 'card-blue']) least(inkOf(theme, name).color, card)
      for (const name of ['card-ink', 'card-soft']) least(inkOf(theme, name).color, hover)
      // A button is a line round its words, so the line is seen; and the one filled in is seen by its fill.
      for (const ground of card) least(over(inkOf(theme, 'card-line'), ground), [ground], 3)
      const strong = section.match(/\.card-button\[data-strong\] \{[^}]*color: (#[0-9A-F]{6}); \}/)![1]!, fill = section.match(/\.card-button\[data-strong\]::before \{[^}]*background: (#[0-9A-F]{6});/)![1]!
      least(rgb(strong), [rgb(fill)])
    })
  }
  it('on the strip’s cloth, the same in both themes', async () => {
    const rule = section.slice(section.indexOf('.opened-book[data-editions][data-layout] .edition-strip {'))
    const wash = colour(rule.match(/linear-gradient\((rgb\([^)]*\)), \1\), var\(--linen\), (#[0-9A-F]{6})/)![1]!)
    const cloth = (await shades('linen')).map(level => over(wash, grey(level))), print = rgb(section.match(/\.edition-strip \{[^}]*color: (#[0-9A-F]{6});/)![1]!)
    least(print, cloth)
    least(print, cloth.map(ground => over(colour(section.match(/strip-button:hover \{ background: (rgb\([^)]*\)); \}/)![1]!), ground)))
    const line = colour(section.match(/\.strip-button \{[^}]*border: 1\.2px solid (#[0-9A-F]{8});/)![1]!)
    for (const ground of cloth) least(over(line, ground), [ground], 3)
  })
})
