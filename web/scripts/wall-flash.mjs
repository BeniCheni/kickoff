// The flash gate on the gallery wall (WCAG 2.3.1), at the wall's own size.
// Browser-only instrumentation, as decoration-evidence.mjs: the stepped clock does not ship.
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/wall-flash.mjs http://localhost:5174 > wall-flash.json
// Env: WALL_QUERY (default ?date=2026-12-07&lens=poster), WALL_SIZE (default 1440x900),
//      WALL_NOW (default an hour after the snapshot's sync), CHROME_PATH.
//
// The page's Date is pinned to a fresh instant before it loads, so the staleness notice
// (over 24 hours since the sync) is not above the wall to push its foot out of the window.
// Before every capture the runner checks that its clip is the whole wall, and fails if not:
// a pass certifies every pixel of the wall, never part of it.
//
// It steps the page's clock at 60 frames a second and pushes every captured frame of
//   · the first hold, from first paint to the first crossing (the layer fading in, the
//     rift's flicker, the smoke, the rim fire, the push-in and the title's throb), and
//   · every crossing of the week, each with the whole second of frames before it and the whole
//     second after it: the photograph's dissolve, and the crossing from the last book back to
//     the first
// through web/scripts/flash-gate.mjs. The faces are the whole wall and each hung book.
//
// A crossing's gate starts from the last second of the hold before it (flash-history.mjs), the
// first hold's last second included, and runs on for a second of the hold after it. The gate
// counts flashes in any one second and caps any two frames a third of a second apart, so a
// change late in a hold and another early in the crossing are judged together, as are one late
// in the crossing and one early in the next hold. The runner fails if a crossing begins
// before a full second of frames in a row has been captured.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'
import { cropRgb, stepClock } from './decoration-evidence.mjs'
import { flashGate } from './flash-gate.mjs'
import { SECOND, lastSecond } from './flash-history.mjs'

const origin = process.argv[2] ?? 'http://localhost:5174'
const query = process.env.WALL_QUERY ?? '?date=2026-12-07&lens=poster'
const [width, height] = (process.env.WALL_SIZE ?? '1440x900').split('x').map(Number)
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const FIRST_HOLD = 4000, HOLD = 5000
// A crossing's gate is shown a second of frames either side of it. The captures of a hold begin
// a fifth of a second sooner than that second, so a crossing a few frames early still has it.
const LEAD = SECOND + 12, TAIL = SECOND
const synced = JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt
const now = Date.parse(process.env.WALL_NOW ?? new Date(Date.parse(synced) + 3600e3).toISOString())
assert.ok(Number.isFinite(now), 'WALL_NOW is an instant: ' + process.env.WALL_NOW)

// The wall's own box, rounded as the clip is, and the window it must sit inside.
function wallBox() {
  const box = document.querySelector('.gallery-wall').getBoundingClientRect()
  return { x: Math.round(box.left), y: Math.round(box.top), width: Math.round(box.width), height: Math.round(box.height),
    window: [innerWidth, innerHeight] }
}
function assertWhole(box, view, at) {
  const [w, h] = box.window
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= w && box.y + box.height <= h,
    `the wall is not wholly in the ${w} x ${h} window ${at}: ${JSON.stringify(box)}`)
  assert.deepEqual([view.x, view.y, view.width, view.height], [box.x, box.y, box.width, box.height],
    `the clip is not the whole wall ${at}`)
}
function wallFaces() {
  const wall = document.querySelector('.gallery-wall')
  const box = wall.getBoundingClientRect()
  const view = { x: Math.round(box.left), y: Math.round(box.top), width: Math.round(box.width), height: Math.round(box.height) }
  const shapes = [{ position: 'wall', x: 0, y: 0, width: view.width, height: view.height }]
  for (const el of wall.querySelectorAll('.wall-book')) {
    const r = el.getBoundingClientRect()
    const x = Math.max(0, Math.ceil(r.left - box.left)), y = Math.max(0, Math.ceil(r.top - box.top))
    const w = Math.min(view.width, Math.floor(r.right - box.left)) - x, h = Math.min(view.height, Math.floor(r.bottom - box.top)) - y
    if (w > 0 && h > 0) shapes.push({ position: el.dataset.position, x, y, width: w, height: h })
  }
  return { view, shapes }
}
const summary = ({ pass, areaPass, frames, maxFaceShare, maxWindowUnion, maxPairs, maxRedArea, maxFourPairArea, redPairs }) =>
  ({ pass, areaPass, frames, maxFaceShare: Number(maxFaceShare.toFixed(6)), maxWindowUnion: Number(maxWindowUnion.toFixed(6)), maxPairs, maxRedArea, maxFourPairArea, redPairs })

const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
try {
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('kickoff-motion', 'on') } catch { /* the page's own default */ } })
  // A fresh Date, set before any script of the page runs; it keeps time from there.
  await page.evaluateOnNewDocument(target => {
    const Real = Date, shift = target - Real.now()
    globalThis.Date = class extends Real {
      constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
      static now() { return Real.now() + shift }
    }
  }, now)
  await page.evaluateOnNewDocument(stepClock)
  await page.evaluateOnNewDocument(() => { window.captureResizes = 0; addEventListener('resize', () => { window.captureResizes++ }) })
  await page.goto(origin + '/' + query, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.gallery-wall', { polling: 50 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll('.gallery-wall img')].map(img => img.decode().catch(() => {})))
  })
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null
  })
  const markers = await page.$$eval('.rack-marker', els => els.length)
  const step = async frame => {
    await page.evaluate(at => window.advancePoster(at), frame * 1000 / 60)
    // A separate protocol task, so React commits its sample before the capture.
    return page.evaluate(() => {
      const wall = document.querySelector('.gallery-wall')
      const r = wall.getBoundingClientRect()
      return {
        // As wallBox reads it.
        box: { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), window: [innerWidth, innerHeight] },
        crossing: wall.hasAttribute('data-crossing'),
        date: wall.querySelector('.wall-book[data-position="center"]')?.getAttribute('data-date'),
        layer: !!wall.querySelector('canvas.wall-layer'),
        showing: [...wall.querySelectorAll('.wall-photograph[data-showing] picture')].map(p => p.dataset.photograph),
        mix: Number(wall.querySelector('.wall-photographs').style.getPropertyValue('--wall-mix') || 0),
        shake: [...wall.querySelectorAll('.wall-photograph, .wall-photograph img, .wall-book')].some(el => /translate|matrix\([^)]*,\s*[^0)\s][^,)]*,\s*[^,)]*\)$/.test(getComputedStyle(el).transform) && !/^matrix\((\S+), 0, 0, \1, 0, 0\)$/.test(getComputedStyle(el).transform)),
      }
    })
  }
  const { view, shapes } = await page.evaluate(wallFaces)
  assertWhole(await page.evaluate(wallBox), view, 'at load')
  const banner = await page.evaluate(() => !!document.querySelector('.staleness'))
  // Every capture follows a step, and the step's own reading of the wall must match the clip.
  let checked
  const capture = async () => {
    assert.ok(checked, 'a capture without a reading of the wall before it')
    assertWhole(checked, view, 'before a capture')
    checked = undefined
    return cropRgb(decodePng(await page.screenshot({ captureBeyondViewport: false })), view)
  }
  const frameOf = ms => Math.round(ms * 60 / 1000)

  // The first hold.
  const hold = flashGate(view.width, view.height, shapes)
  // The last second of frames, kept for the gate of the crossing that follows them.
  const led = lastSecond()
  let previous, layerAt
  let i = 0
  for (; i < frameOf(FIRST_HOLD) - 1; i++) {
    previous = await step(i)
    checked = previous.box
    assert.ok(!previous.crossing, 'a crossing began inside the first hold, at frame ' + i)
    if (previous.layer) layerAt ??= i * 1000 / 60
    const frame = await capture()
    hold.push(frame)
    led.push(frame)
  }
  assert.ok(layerAt !== undefined && layerAt <= 2000, 'the wall\'s layer is live within two seconds of load: ' + layerAt)
  const first = previous.date
  const results = []
  // Every crossing, the last book's back to the first included.
  let gate, from, mixes
  // A hold is stepped without a capture between the second after one crossing and the second
  // before the next: those two seconds are what the crossings' gates need of it.
  // The first hold is nearly over when this loop starts, and every frame of it so far was
  // captured, so its captures simply go on.
  let rested = i - frameOf(HOLD)
  for (; i < 60 * (12 + markers * 10) && results.length < markers; i++) {
    const state = await step(i)
    checked = state.box
    assert.ok(!state.shake, 'something on the wall was displaced at frame ' + i + ' (G7-1)')
    if (!gate && !state.crossing) {
      if (i - rested >= frameOf(HOLD) - LEAD) led.push(await capture())
      else led.gap()
      previous = state
      continue
    }
    if (!gate) {
      assert.ok(led.whole, 'a crossing began at frame ' + i + ' with ' + led.length + ' frames captured in a row before it, not a full second')
      gate = { flash: led.seed(flashGate(view.width, view.height, shapes)), start: i, tail: 0, led: led.length }
      from = previous.date; mixes = []
    }
    if (state.crossing) {
      assert.equal(gate.tail, 0, 'a crossing began again at frame ' + i + ', inside the second after the last one')
      mixes.push(state.mix)
    }
    gate.flash.push(await capture())
    if (!state.crossing && ++gate.tail >= TAIL) {
      const frames = i - gate.start - gate.tail + 1
      assert.ok(Math.abs(frames * 1000 / 60 - 1800) <= 2 * 1000 / 60 + .01, 'a crossing takes 1.8 s: ' + frames + ' frames')
      assert.ok(mixes.every((m, k) => !k || m >= mixes[k - 1]), 'the photograph\'s dissolve only ever goes forward')
      assert.ok(mixes.at(-1) > .98 && mixes[0] < .02, 'the dissolve runs the whole crossing: ' + mixes[0] + ' to ' + mixes.at(-1))
      // `frames` is the crossing's own length, and `gated` every frame its gate saw: the second
      // before it, the crossing, and the second after it.
      const { frames: gated, ...verdict } = summary(gate.flash.result())
      results.push({ from, to: state.date, startFrame: gate.start, frames, framesBefore: gate.led, framesAfter: gate.tail, gated, ...verdict })
      console.error(`crossing ${results.length}/${markers}: ${from} to ${state.date} · pass ${results.at(-1).pass} · worst face share ${results.at(-1).maxFaceShare}`)
      rested = i - gate.tail + 1
      gate = null; led.gap()
    }
    previous = state
  }
  assert.equal(results.length, markers, 'every crossing of the week was sampled')
  assert.equal(results.at(-1).to, first, 'the last crossing returns to the first book')
  assert.equal(await page.evaluate(() => window.captureResizes), 0, 'the capture resized the page')
  const report = { when: new Date().toISOString(), pageNow: new Date(now).toISOString(), origin, query, window: [width, height],
    wall: view, wholeWall: true, stalenessNotice: banner, gpu, layerLiveAtMs: layerAt,
    faces: shapes.map(s => s.position), firstHold: summary(hold.result()), crossings: results }
  report.pass = report.firstHold.pass && results.every(row => row.pass)
  console.log(JSON.stringify(report, null, 2))
  console.error('first hold: pass ' + report.firstHold.pass + ' · worst face share ' + report.firstHold.maxFaceShare + ' · overall ' + (report.pass ? 'PASS' : 'FAIL'))
  if (!report.pass) process.exitCode = 1
} finally {
  await browser.close()
}
