// The public site beside the app that is to take its place: every tab, lens, theme and width, pixel by
// pixel, at one frozen instant. Browser-only: nothing here ships. Captures stay outside the repository.
//
// Usage, from the repo root, after `npm run build` at the root and in web/:
//   node web/scripts/public-matrix.mjs <outDir>
// Env: MATRIX_NOW (an instant; default an hour after the snapshot's sync), MATRIX_ONLY (a part of a cell's
//      name), MATRIX_VITE and MATRIX_NEXT (checkouts to take `dist/` and `web/.next` from; default this one),
//      MATRIX_LEFT=next or MATRIX_RIGHT=vite (compare two builds of one app), CHROME_PATH.
//
// It serves both builds itself. The Next app is started as the public deployment is (VERCEL_ENV=production)
// with the clock of its process frozen before anything loads, and each page's clock is frozen to the same
// instant. Motion is off as a reader turns it off. The viewport is set before the page is opened. A cell is
// the whole page, after its faces and every picture have come.
//
// One build draws some edges one way in one capture and another way in the next. So a cell is the same when
// one capture of each app is the same, byte for byte once decoded, out of up to five each; what is left is
// reported with how far apart the nearest two are and how far one app is from itself.
// It exits 1 on a cell that differs, scrolls sideways, or says anything in the console.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'

const outDir = process.argv[2]
assert.ok(outDir, 'Pass an output directory')
const root = fileURLToPath(new URL('../..', import.meta.url))
const checkouts = { vite: path.resolve(process.env.MATRIX_VITE ?? root), next: path.resolve(process.env.MATRIX_NEXT ?? root) }
const sides = [process.env.MATRIX_LEFT ?? 'vite', process.env.MATRIX_RIGHT ?? 'next']
const synced = JSON.parse(readFileSync(path.join(root, 'src/data/meta.json'), 'utf8')).lastSyncAt
const now = new Date(process.env.MATRIX_NOW ?? Date.parse(synced) + 3600e3).toISOString()
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const LANES = 4, TRIES = 5

const cells = []
for (const tab of ['fixtures', 'table', 'moments']) for (const lens of ['poster', 'ledger']) for (const theme of ['light', 'dark'])
  for (const width of [360, 375, 390, 1000, ...(tab === 'fixtures' && lens === 'poster' ? [1280, 1440] : [])]) {
    const name = [tab, lens, theme, width].join('-')
    if (name.includes(process.env.MATRIX_ONLY ?? '')) cells.push({ name, tab, lens, theme, width })
  }

function freeze(instant) {
  const Real = Date, at = Date.parse(instant)
  globalThis.Date = class extends Real {
    constructor(...args) { if (args.length) super(...args); else super(at) }
    static now() { return at }
    // Next wraps the server's Date again and copies only what is the class's own.
    static parse(text) { return Real.parse(text) }
    static UTC(...parts) { return Real.UTC(...parts) }
  }
}

async function freePort() {
  const server = net.createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise(resolve => server.close(resolve))
  return port
}
const children = []
async function serve(app, checkout) {
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: '1' }
  const child = app === 'vite'
    ? spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: checkout, env, stdio: 'ignore' })
    : spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(`(${freeze})(${JSON.stringify(now)})`), 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)],
      { cwd: path.join(checkout, 'web'), env: { ...env, VERCEL_ENV: 'production' }, stdio: 'ignore' })
  children.push(child)
  for (let attempt = 0; attempt < 40; attempt++) {
    try { if ((await fetch(origin)).ok) return origin } catch { /* booting */ }
    assert.equal(child.exitCode, null, `${app} did not start`)
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error(`${app} did not start`)
}

async function capture(browser, origin, { tab, lens, theme, width }) {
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
  const png = Buffer.from(await page.screenshot({ type: 'png', fullPage: true }))
  await context.close()
  return { ...state, logs, png, image: decodePng(png) }
}

/** How two captures differ: the pixels, the box that holds them, and the largest step of one channel. */
function apart(a, b) {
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

async function compare(browser, origins, cell) {
  const taken = [[], []]
  let nearest = null
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const fresh = await Promise.all(origins.map(origin => capture(browser, origin, cell)))
    fresh.forEach((one, side) => taken[side].push(one))
    for (const [l, left] of taken[0].entries()) for (const [r, right] of taken[1].entries()) {
      if (l !== attempt && r !== attempt) continue
      const gap = apart(left.image, right.image)
      if (!nearest || gap.pixels < nearest.pixels) nearest = { ...gap, l, r }
    }
    if (!nearest.pixels) break
    // Pages of two sizes, or far apart, do not come together with another capture.
    if (attempt === 1 && nearest.pixels > 20_000) break
  }
  const own = taken.map(side => Math.max(0, ...side.slice(1).map(one => apart(side[0].image, one.image).pixels)))
  const faults = []
  if (nearest.pixels) faults.push(`differs: ${nearest.size ? `pages of ${nearest.size.slice(0, 2).join('x')} and ${nearest.size.slice(2).join('x')}` : `${nearest.pixels} pixels, up to ${nearest.most} of 255, in ${nearest.box.join(',')}`}; from itself ${own.join(' and ')}`)
  for (const [side, captures] of taken.entries()) for (const one of captures) {
    if (one.scrollWidth !== one.innerWidth) faults.push(`${sides[side]} scrolls sideways: ${one.scrollWidth} in ${one.innerWidth}`)
    for (const log of one.logs) faults.push(`${sides[side]} console: ${log}`)
    assert.deepEqual([one.theme, one.lens], [cell.theme, cell.lens], `${sides[side]} did not open ${cell.name}`)
  }
  const [left, right] = [taken[0][nearest.l], taken[1][nearest.r]]
  if (left.text !== right.text) faults.push('the words differ')
  if (left.title !== right.title) faults.push(`titles ${left.title} and ${right.title}`)
  writeFileSync(path.join(outDir, `${cell.name}-${sides[0]}.png`), left.png)
  writeFileSync(path.join(outDir, `${cell.name}-${sides[1]}${sides[0] === sides[1] ? '-2' : ''}.png`), right.png)
  const row = { cell: cell.name, size: [left.image.width, left.image.height], captures: taken[0].length, nearest: { ...nearest, pixels: Number.isFinite(nearest.pixels) ? nearest.pixels : 'another size' }, own, title: right.title, faults: [...new Set(faults)] }
  console.log(row.faults.length ? 'DIFF' : 'SAME', cell.name.padEnd(30), row.size.join('x').padEnd(10), row.faults.join('; ') || (row.captures > 1 ? `at capture ${row.captures}` : ''))
  return row
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const rows = []
const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
try {
  const origins = await Promise.all(sides.map((app, side) => serve(app, side && sides[0] === app ? root : checkouts[app])))
  const waiting = [...cells]
  await Promise.all(Array.from({ length: LANES }, async () => { for (let cell; (cell = waiting.shift());) rows.push(await compare(browser, origins, cell)) }))
} finally {
  await browser.close()
  for (const child of children) child.kill('SIGTERM')
}
rows.sort((a, b) => cells.findIndex(({ name }) => name === a.cell) - cells.findIndex(({ name }) => name === b.cell))
const wrong = rows.filter(row => row.faults.length)
writeFileSync(path.join(outDir, 'receipt.json'), JSON.stringify({ now, sides, cells: rows.length, same: rows.length - wrong.length, rows }, null, 2) + '\n')
console.log(`${rows.length - wrong.length} of ${rows.length} cells are the same in ${sides.join(' and ')} at ${now}`)
process.exit(wrong.length ? 1 : 0)
