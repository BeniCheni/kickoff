// The flash gate across the wall's breakpoint (WCAG 2.3.1), with a reader's focus held on a
// face. Browser-only, as wall-flash.mjs.
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/wall-swap-flash.mjs http://127.0.0.1:4176 > wall-swap-flash.json
// Env: CHROME_PATH.
//
// A reader at 1279 x 900 with motion off tabs to the Rack's centre face, scrolls the page, and
// widens the window to 1440. The wall replaces the Rack, focus moves to the same book's face,
// and the page scrolls only as far as the swap's rule allows. Each case pins the theme and the
// page's clock before any script of the page runs: the light and the dark theme, each with a
// fresh clock (an hour after the snapshot's sync, no staleness notice) scrolled to 320 and to 0,
// and a stale one (48 hours after it, the notice above the Rack) scrolled to 545 and to 0.
//
// The captures run back to back across the resize, 4 at 1279 and 16 at 1440, and are compared
// on the 1279 x 900 field the two windows share, at the same screen coordinates. They are
// replayed at 60 frames a second, each held until the next capture was taken, through
// flash-gate.mjs with that field as the one face. A case passes when the gate passes, focus is
// on the same book with its ring drawn, and some of the face shows below the band.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'
import { flashGate } from './flash-gate.mjs'

const origin = process.argv[2] ?? 'http://localhost:5174'
const query = '?date=2026-12-07&lens=poster'
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const synced = Date.parse(JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt)
const CLOCKS = { fresh: synced + 3600e3, stale: synced + 48 * 3600e3 }
const CASES = ['light', 'dark'].flatMap(theme => [['fresh', 320], ['stale', 545], ['fresh', 0], ['stale', 0]]
  .map(([clock, y]) => ({ theme, clock, y })))
const NARROW = 1279, WIDE = 1440, HEIGHT = 900
const centre = '.rack-slide[data-position="center"] .rack-face-hit'

const lin = Float64Array.from({ length: 256 }, (_, v) => v <= 10.31475 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4)
/** The shared field of a capture: its RGB, for the gate, and its luminance, for the pairs. */
function field(png) {
  const p = decodePng(png)
  assert.ok(p.width >= NARROW && p.height >= HEIGHT, 'a capture smaller than the shared field')
  const rgb = new Uint8Array(NARROW * HEIGHT * 3), light = new Float32Array(NARROW * HEIGHT)
  for (let y = 0, j = 0; y < HEIGHT; y++) for (let x = 0; x < NARROW; x++, j++) {
    const i = 4 * (y * p.width + x)
    rgb.set(p.data.subarray(i, i + 3), 3 * j)
    light[j] = .2126 * lin[p.data[i]] + .7152 * lin[p.data[i + 1]] + .0722 * lin[p.data[i + 2]]
  }
  return { rgb, light, png: p }
}
/** Pixels in the face's ring band, 2 to 7 px inside its edges, drawn in the outline's colour. */
function ring({ png }, face, colour) {
  const [R, G, B] = colour.match(/\d+/g).map(Number)
  let n = 0
  for (let y = Math.max(0, Math.floor(face.top)); y < Math.min(png.height, Math.ceil(face.bottom)); y++)
    for (let x = Math.max(0, Math.floor(face.left)); x < Math.min(png.width, Math.ceil(face.right)); x++) {
      const edge = Math.min(x + .5 - face.left, face.right - x - .5, y + .5 - face.top, face.bottom - y - .5)
      const i = 4 * (y * png.width + x)
      if (edge >= 2 && edge <= 7 && png.data[i] === R && png.data[i + 1] === G && png.data[i + 2] === B) n++
    }
  return n
}
function reading() {
  const face = document.activeElement, band = document.querySelector('.imprint-band')
  const r = face.getBoundingClientRect()
  return {
    scrollY, wall: !!document.querySelector('.gallery-wall'), notice: !!document.querySelector('.staleness'),
    book: face.closest('[data-date]')?.getAttribute('data-date'), focusVisible: face.matches(':focus-visible'),
    outline: getComputedStyle(face).outlineColor, face: { top: r.top, bottom: r.bottom, left: r.left, right: r.right },
    band: Math.max(0, band.getBoundingClientRect().bottom), height: innerHeight,
    fits: document.documentElement.scrollWidth === innerWidth,
  }
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
const results = []
try {
  for (const { theme, clock, y } of CASES) {
    const context = await browser.createBrowserContext()
    try {
      const page = await context.newPage()
      await page.setViewport({ width: NARROW, height: HEIGHT, deviceScaleFactor: 1 })
      await page.evaluateOnNewDocument((target, theme) => {
        localStorage.setItem('kickoff-motion', 'off')
        localStorage.setItem('kickoff-theme', theme)
        const Real = Date, shift = target - Real.now()
        globalThis.Date = class extends Real {
          constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
          static now() { return Real.now() + shift }
        }
      }, CLOCKS[clock], theme)
      await page.goto(origin + '/' + query, { waitUntil: 'networkidle0' })
      await page.waitForSelector(centre)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.querySelectorAll('.rack-faces img')].map(img => img.decode().catch(() => {})))
      })
      // A keyboard reader: the Tab makes the focus visible, as a reader's would be.
      await page.keyboard.press('Tab')
      await page.$eval(centre, face => face.focus({ preventScroll: true }))
      await page.evaluate(y => scrollTo(0, y), y)
      await new Promise(resolve => setTimeout(resolve, 240))
      const before = await page.evaluate(reading)
      assert.ok(!before.wall && before.focusVisible && before.scrollY === y, `the Rack, focused, at ${y}: ${JSON.stringify(before)}`)
      assert.equal(before.notice, clock === 'stale', 'the staleness notice stands only with the stale clock')
      const cdp = await page.createCDPSession()
      const shots = []
      const take = async () => {
        const start = performance.now()
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true })
        shots.push({ at: (start + performance.now()) / 2, png: Buffer.from(data, 'base64') })
      }
      for (let i = 0; i < 4; i++) await take()
      await page.setViewport({ width: WIDE, height: HEIGHT, deviceScaleFactor: 1 })
      for (let i = 0; i < 16; i++) await take()
      const after = await page.evaluate(reading)
      const frames = shots.map(shot => ({ at: shot.at, ...field(shot.png) }))
      // The worst pair under a third of a second apart, as the gate counts them.
      let worst = 0
      for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length && frames[j].at - frames[i].at < 1000 / 3; j++) {
        let n = 0
        for (let k = 0; k < frames[i].light.length; k++) if (Math.abs(frames[i].light[k] - frames[j].light[k]) >= .1) n++
        worst = Math.max(worst, n / frames[i].light.length)
      }
      const gate = flashGate(NARROW, HEIGHT, [{ position: 'shared field', x: 0, y: 0, width: NARROW, height: HEIGHT }])
      for (let t = frames[0].at - 100, at = 0; t <= frames.at(-1).at + 340; t += 1000 / 60) {
        while (at + 1 < frames.length && frames[at + 1].at <= t) at++
        gate.push(frames[at].rgb)
      }
      const { pass, areaPass, maxPairs, maxFaceShare } = gate.result()
      const rings = ring(frames.at(-1), after.face, after.outline)
      const shows = after.face.bottom > after.band && after.face.top < after.height
      const ok = pass && after.wall && after.book === before.book && after.focusVisible && rings > 0 && shows && after.fits
      results.push({
        theme, clock, y, pass: ok, gate: { pass, areaPass, maxFaceShare: Number(maxFaceShare.toFixed(6)), maxPairs },
        worstPair: Number(worst.toFixed(6)), scroll: [before.scrollY, after.scrollY], book: after.book, sameBook: after.book === before.book,
        focusVisible: after.focusVisible, ring: rings, face: [after.face.top, after.face.bottom], band: after.band, shows, fits: after.fits,
      })
      console.error(`${theme} ${clock} ${y}: ${ok ? 'pass' : 'FAIL'} · worst pair ${(100 * worst).toFixed(2)}% · scroll ${before.scrollY} to ${after.scrollY} · ring ${rings}`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
const report = { when: new Date().toISOString(), origin, query, windows: [[NARROW, HEIGHT], [WIDE, HEIGHT]], clocks: Object.fromEntries(Object.entries(CLOCKS).map(([k, v]) => [k, new Date(v).toISOString()])), cases: results }
report.pass = results.length === CASES.length && results.every(row => row.pass)
console.log(JSON.stringify(report, null, 2))
console.error('overall ' + (report.pass ? 'PASS' : 'FAIL'))
if (!report.pass) process.exitCode = 1
