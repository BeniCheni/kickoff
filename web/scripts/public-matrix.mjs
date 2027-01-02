// The public site beside the app that is to take its place: every tab, lens, theme and width, pixel by
// pixel, at one frozen instant. Browser-only: nothing here ships. Captures stay outside the repository.
//
// Usage, from the repo root, after `npm run build` at the root and in web/:
//   node web/scripts/public-matrix.mjs <outDir>
// Env: MATRIX_NOW (an instant; default an hour after the snapshot's sync), MATRIX_ONLY (a part of a cell's
//      name), MATRIX_TAKES (captures of each app in each cell, 3; 2 at the least), MATRIX_PLANT (1: move the
//      tabs by 1 px in the second app's second capture of every cell, which must be a fault), MATRIX_VITE and MATRIX_NEXT (checkouts to take `dist/` and `web/.next` from; default this one),
//      MATRIX_LEFT=next or MATRIX_RIGHT=vite (compare two builds of one app), CHROME_PATH.
//
// It serves both builds itself. The Next app is started as the public deployment is (VERCEL_ENV=production)
// with the clock of its process frozen before anything loads, and each page's clock is frozen to the same
// instant. Motion is off as a reader turns it off. The viewport is set before the page is opened. A cell is
// the whole page, after its faces and every picture have come.
//
// Chrome draws the page's tiles on the graphics processor by default, and there one build is not drawn twice
// alike: the covers' photographs under their shading come out a step of 1 in 255 apart, and some edges up to 32,
// in tens of thousands of pixels, from one capture of the Vite app to the next. No wait settles it, since each
// tile is a result and not a stage. Here the tiles are drawn by the processor, where the same page is the
// same picture, and so nothing has to be let off: in a cell, every capture of either app must be the same,
// byte for byte once decoded. One that is not is a fault, whatever the others are, and so is an app that
// is not the same as itself. The receipt says how many cells that happened in, and how far apart.
// It exits 1 on that, on a cell that scrolls sideways or says anything in the console, and if no cell is chosen.
import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'
import { chrome, freeze, instant, root, serve, stop } from './frozen-apps.mjs'

const outDir = process.argv[2]
assert.ok(outDir, 'Pass an output directory')
const checkouts = { vite: path.resolve(process.env.MATRIX_VITE ?? root), next: path.resolve(process.env.MATRIX_NEXT ?? root) }
const sides = [process.env.MATRIX_LEFT ?? 'vite', process.env.MATRIX_RIGHT ?? 'next']
const now = instant(process.env.MATRIX_NOW)
const LANES = 4, takes = Number(process.env.MATRIX_TAKES ?? 3), plant = process.env.MATRIX_PLANT === '1'
assert.ok(Number.isInteger(takes) && takes >= 2, 'MATRIX_TAKES is a whole number, 2 at the least')

const cells = []
for (const tab of ['fixtures', 'table', 'moments']) for (const lens of ['poster', 'ledger']) for (const theme of ['light', 'dark'])
  for (const width of [360, 375, 390, 1000, ...(tab === 'fixtures' && lens === 'poster' ? [1280, 1440] : [])]) {
    const name = [tab, lens, theme, width].join('-')
    if (name.includes(process.env.MATRIX_ONLY ?? '')) cells.push({ name, tab, lens, theme, width })
  }
assert.ok(cells.length, `No cell has ${process.env.MATRIX_ONLY} in its name, so nothing would be compared`)

async function capture(browser, origin, { tab, lens, theme, width }, planted) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const logs = []
  page.on('console', message => { if (['error', 'warn', 'assert'].includes(message.type())) logs.push(message.text()) })
  page.on('pageerror', error => logs.push(String(error)))
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument(freeze, now)
  await page.evaluateOnNewDocument(chosen => {
    localStorage.setItem('kickoff-theme', chosen)
    localStorage.setItem('kickoff-motion', 'off')
  }, theme)
  const query = new URLSearchParams({ ...(tab === 'fixtures' ? {} : { tab }), ...(lens === 'poster' ? {} : { lens }) }).toString()
  await page.goto(origin + '/' + (query && '?' + query), { waitUntil: 'networkidle0', timeout: 60_000 })
  const state = await page.evaluate(async () => {
    // A picture below the window asks for itself when it is scrolled to.
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(resolve => requestAnimationFrame(resolve)) }
    scrollTo(0, 0)
    await document.fonts.ready
    // A picture that is not drawn never asks for itself, and would be waited for without end.
    await Promise.all([...document.images].filter(image => image.checkVisibility()).map(image => image.decode().catch(() => {})))
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return {
      title: document.title, scrollWidth: document.documentElement.scrollWidth, innerWidth,
      theme: document.documentElement.dataset.theme, lens: document.documentElement.dataset.lens,
      text: document.body.innerText.replace(/\s+/g, ' ').trim(),
    }
  })
  if (planted) await page.evaluate(() => { document.querySelector('nav[aria-label="Primary"]').style.translate = '0 1px' })
  const png = Buffer.from(await page.screenshot({ type: 'png', fullPage: true }))
  await context.close()
  return { ...state, logs, png }
}

/** How two captures differ: the pixels, the box that holds them, and the largest step of one channel. */
function apart(one, two) {
  // One file is one picture; only two are worth the seconds it takes to decode them.
  if (one.png.equals(two.png)) return { pixels: 0, most: 0, box: null }
  const a = decodePng(one.png), b = decodePng(two.png)
  if (a.width !== b.width || a.height !== b.height) return { pixels: Infinity, size: [a.width, a.height, b.width, b.height] }
  let pixels = 0, most = 0, box = [Infinity, Infinity, 0, 0]
  const step = a.data.length / (a.width * a.height), other = b.data.length / (b.width * b.height)
  for (let i = 0; i < a.width * a.height; i++) {
    let far = 0
    for (let c = 0; c < 3; c++) far = Math.max(far, Math.abs(a.data[i * step + c] - b.data[i * other + c]))
    if (!far) continue
    const x = i % a.width, y = Math.floor(i / a.width)
    pixels++; most = Math.max(most, far)
    box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]
  }
  return { pixels, most, box: pixels ? box : null }
}

const far = gap => gap.size ? `pages of ${gap.size.slice(0, 2).join('x')} and ${gap.size.slice(2).join('x')}` : `${gap.pixels} pixels, up to ${gap.most} of 255, in ${gap.box.join(',')}`
const farthest = gaps => gaps.reduce((most, gap) => gap.pixels > most.pixels ? gap : most, { pixels: 0, most: 0, box: null })

async function compare(browser, origins, cell) {
  const taken = [[], []]
  for (let take = 0; take < takes; take++) {
    const fresh = await Promise.all(origins.map((origin, side) => capture(browser, origin, cell, plant && side === 1 && take === 1)))
    fresh.forEach((one, side) => taken[side].push(one))
  }
  const faults = []
  // Each app beside its own first capture, and every capture of the second beside the first of the first.
  const own = taken.map(side => farthest(side.slice(1).map(one => apart(side[0], one))))
  const gaps = taken[1].map(one => apart(taken[0][0], one)), between = farthest(gaps)
  for (const [side, gap] of own.entries()) if (gap.pixels) faults.push(`${sides[side]} is not the same in every capture: ${far(gap)}`)
  if (between.pixels) faults.push(`differs in ${gaps.filter(gap => gap.pixels).length} of ${takes} captures: ${far(between)}`)
  for (const [side, captures] of taken.entries()) for (const one of captures) {
    if (one.scrollWidth !== one.innerWidth) faults.push(`${sides[side]} scrolls sideways: ${one.scrollWidth} in ${one.innerWidth}`)
    for (const log of one.logs) faults.push(`${sides[side]} console: ${log}`)
    assert.deepEqual([one.theme, one.lens], [cell.theme, cell.lens], `${sides[side]} did not open ${cell.name}`)
  }
  const left = taken[0][0], right = taken[1][Math.max(0, gaps.indexOf(between))]
  for (const one of taken.flat()) {
    if (one.text !== left.text) faults.push('the words differ')
    if (one.title !== left.title) faults.push(`titles ${left.title} and ${one.title}`)
  }
  writeFileSync(path.join(outDir, `${cell.name}-${sides[0]}.png`), left.png)
  writeFileSync(path.join(outDir, `${cell.name}-${sides[1]}${sides[0] === sides[1] ? '-2' : ''}.png`), right.png)
  const told = gap => ({ ...gap, pixels: Number.isFinite(gap.pixels) ? gap.pixels : 'another size' })
  const row = { cell: cell.name, size: [left.png.readUInt32BE(16), left.png.readUInt32BE(20)], captures: takes, between: told(between), own: own.map(told), title: right.title, faults: [...new Set(faults)] }
  console.log(row.faults.length ? 'DIFF' : 'SAME', cell.name.padEnd(30), row.size.join('x').padEnd(10), row.faults.join('; '))
  return row
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const rows = []
// A browser to each lane: in one, every page waits its turn to be drawn.
const browsers = await Promise.all(Array.from({ length: LANES }, () => puppeteer.launch({ executablePath: chrome, headless: true, args: ['--disable-gpu-rasterization'] })))
try {
  const origins = await Promise.all(sides.map((app, side) => serve(app, now, side && sides[0] === app ? root : checkouts[app])))
  const waiting = [...cells]
  await Promise.all(browsers.map(async browser => { for (let cell; (cell = waiting.shift());) rows.push(await compare(browser, origins, cell)) }))
} finally {
  await Promise.all(browsers.map(browser => browser.close()))
  stop()
}
rows.sort((a, b) => cells.findIndex(({ name }) => name === a.cell) - cells.findIndex(({ name }) => name === b.cell))
const wrong = rows.filter(row => row.faults.length)
const unlike = sides.map((_, side) => rows.filter(row => row.own[side].pixels))
writeFileSync(path.join(outDir, 'receipt.json'), JSON.stringify({ now, sides, captures: takes, cells: rows.length, same: rows.length - wrong.length, notTheSameAsItself: unlike.map(side => side.length), rows }, null, 2) + '\n')
for (const [side, app] of sides.entries()) console.log(`${app}: ${unlike[side].length} of ${rows.length} cells are not the same in all ${takes} captures${unlike[side].length ? ', ' + Math.max(...unlike[side].map(row => Number(row.own[side].pixels) || Infinity)) + ' pixels apart at the most' : ''}`)
console.log(`${rows.length - wrong.length} of ${rows.length} cells are the same in ${sides.join(' and ')} at ${now}`)
process.exit(wrong.length ? 1 : 0)
