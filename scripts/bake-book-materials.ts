// node scripts/bake-book-materials.ts [--write]
// The open book's paper and cloth (src/shell.css, "What the open book is made of"), as Pen B3 draws
// them. B3 paints both with live shaders, forbidden04/paper.glsl and forbidden04/linen.glsl. This is
// their arithmetic on a lattice that wraps, so each tile repeats without a seam, sampled at one texel
// to the CSS pixel as B3's own 1x frames are. The tiles are grey: 0 is the shader's darkest shade and
// 1 its lightest, and the stylesheet's wash over them gives each surface its colour.
//   paper   u_fibres 0.24, for B3's 0.3: the fibres are softened so that the red warning keeps 4.5:1
//   mottle  u_mottle 0.66, the shader's two slow octaves, one texel to 51 px, enlarged by the browser
//   linen   u_thread 1.6, u_irregular 0.28, u_contrast 0.92, as the ribbon and the boards have it
// Without --write it prints each tile's size; with it, the tiles replace the ones in src/shell.css.
import { readFileSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const SCALE = 0.85, FIBRES = 0.24, TOOTH = 0.03, THREAD = 1.6, IRREGULAR = 0.28

/** An integer hash in [0, 1), the same on every machine, where the shaders hash with a sine. */
function hash(x: number, y: number, salt: number): number {
  let n = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35)
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39)
  return ((n ^ (n >>> 15)) >>> 0) / 2 ** 32
}
/** The shaders' value noise on a lattice `across` by `down` cells, which wraps. */
function noise(x: number, y: number, across: number, down: number, salt: number): number {
  const i = Math.floor(x), j = Math.floor(y), ease = (t: number) => t * t * (3 - 2 * t)
  const at = (dx: number, dy: number) => hash((i + dx) % across, (j + dy) % down, salt)
  const fx = ease(x - i), fy = ease(y - j)
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
}
function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The fibres and the tooth: long threads across and down, and a grain of one texel. */
function paper(size: number): number[] {
  const cells = (length: number) => Math.round(size / SCALE / length)
  const wide = [cells(46), cells(2.2)] as const, tall = [cells(2.6), cells(58)] as const
  const shades = Array.from({ length: size * size }, (_, at) => {
    const u = (at % size + 0.5) / size, v = (Math.floor(at / size) + 0.5) / size
    const fibres = smoothstep(0.72, 0.98, noise(u * wide[0], v * wide[1], ...wide, 1)) + smoothstep(0.76, 0.98, noise(u * tall[0], v * tall[1], ...tall, 2))
    return -fibres * 0.05 * FIBRES + (hash(at % size, Math.floor(at / size), 3) - 0.5) * TOOTH
  })
  const least = -0.05 * FIBRES - TOOTH / 2, span = TOOTH - least - TOOTH / 2
  return shades.map(shade => (shade - least) / span)
}

/** The clouds under them, at the shader's 153 and 51 px, a texel to the smaller. */
function mottle(size: number): number[] {
  return Array.from({ length: size * size }, (_, at) => {
    const x = at % size, y = Math.floor(at / size)
    return noise(x / 3, y / 3, size / 3, size / 3, 4) * 0.6 + hash(x, y, 5) * 0.4
  })
}

/** Threads over and under. 64 texels are 40 threads, and 5 of the lattice cells that make them slub. */
function linen(size: number): number[] {
  const threads = size / THREAD, slubs = Math.round(threads * 0.12)
  return Array.from({ length: size * size }, (_, at) => {
    const x = (at % size + 0.5) / THREAD, y = (Math.floor(at / size) + 0.5) / THREAD
    const slubX = noise(x / threads * slubs, Math.floor(y), slubs, threads, 6) * IRREGULAR
    const slubY = noise(Math.floor(x), y / threads * slubs, threads, slubs, 7) * IRREGULAR
    const over = (Math.floor(x) + Math.floor(y)) % 2 === 0
    return Math.abs(Math.sin((over ? y + slubX : x + slubY) * Math.PI))
  })
}

/** A grey PNG of `bits` bits a texel, packed as tightly as deflate does. `alpha` is one for the whole tile. */
function png(values: number[], size: number, bits: 2 | 4, alpha = 1): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const top = 2 ** bits - 1, stride = size * bits / 8, rows = Buffer.alloc((stride + 1) * size)
  values.forEach((value, at) => {
    const x = at % size, y = Math.floor(at / size), level = Math.round(Math.min(1, Math.max(0, value)) * top)
    rows[y * (stride + 1) + 1 + Math.floor(x * bits / 8)]! |= level << (8 - bits - x * bits % 8)
  })
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0)
  head.writeUInt32BE(size, 4)
  head.set([bits, alpha < 1 ? 3 : 0, 0, 0, 0], 8)
  const greys = Array.from({ length: top + 1 }, (_, level) => Math.round(level / top * 255))
  const palette = alpha < 1 ? [chunk('PLTE', Buffer.from(greys.flatMap(grey => [grey, grey, grey]))), chunk('tRNS', Buffer.from(greys.map(() => Math.round(alpha * 255))))] : []
  const packed = [0, 1, 2, 3, 4].map(strategy => deflateSync(rows, { level: 9, memLevel: 9, strategy })).sort((a, b) => a.length - b.length)[0]!
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), ...palette, chunk('IDAT', packed), chunk('IEND', Buffer.alloc(0))])
}

// The paper lies over its clouds: 0.476 of what shows is the fibres' 0.042 of shade, the rest the clouds' 0.046.
export const TILES = {
  paper: png(paper(128), 128, 2, 0.476),
  mottle: png(mottle(24), 24, 4),
  linen: png(linen(64), 64, 2),
}

/** The stylesheet with each `--tile-…` set to the tile of that name. */
export function withTiles(css: string): string {
  return Object.entries(TILES).reduce((sheet, [name, tile]) => {
    const own = new RegExp(`(--tile-${name}: url\\()[^)]*(\\))`)
    if (!own.test(sheet)) throw new Error(`src/shell.css has no --tile-${name}`)
    return sheet.replace(own, `$1data:image/png;base64,${tile.toString('base64')}$2`)
  }, css)
}

if (process.argv[1]?.endsWith('bake-book-materials.ts')) {
  for (const [name, tile] of Object.entries(TILES)) console.log(`${name}: ${tile.length} bytes, ${tile.toString('base64').length} in base64`)
  const file = new URL('../src/shell.css', import.meta.url)
  if (process.argv.includes('--write')) writeFileSync(file, withTiles(readFileSync(file, 'utf8')))
}
