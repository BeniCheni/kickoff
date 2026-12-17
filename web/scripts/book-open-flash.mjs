// The flash check on opening and closing a book (WCAG 2.3.1). Browser-only, as wall-flash.mjs.
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/book-open-flash.mjs http://127.0.0.1:4176 > book-open-flash.json
// Env: CHROME_PATH.
//
// A keyboard reader focuses the centre cover, presses Enter and then Escape: the book opens as
// a lightbox over the page and closes again. Each case pins the theme (light and dark), the
// decorative motion (off and on) and the page's clock, an hour after the snapshot's sync, before
// any script of the page runs. The windows are 390 x 844 (the phone's wall and the sheet),
// 1279 x 900 (the Rack and the plaque) and 1440 x 900 (the desk wall and the plaque), each from
// the top of the page and from y = 400.
//
// The rule (Beni's ruling "Exempt", Sat 12 Dec 2026) is wall-swap-flash.mjs's: opening a book,
// like closing it, is one step that a reader causes. WCAG 2.3.1 defines a flash as a pair of
// opposing changes, and one step is one change with no change back, so it is held to WCAG
// 2.3.1's area test, which still applies, and not to the 50% pair cap that automatic motion
// keeps. With motion on the cover grows into the book over 220 ms; that is the same one step.
// The worst pair is measured and printed for both steps of every case.
//
// The captures run back to back across each key press, on the whole window: for 1.2 seconds
// before it and for 1.2 seconds after it, and never fewer than 4 and 16, so they watch a whole
// second on each side, the span in which the area test counts flashes. A step fails
//   · if the captures, replayed at 60 frames a second, each held until the next was taken, fail
//     flash-gate.mjs's area test with the window as the one face;
//   · if the captures do not cover a full second before the key press and a full second after;
//   · if the estimated midpoints of two captures in a row are more than a seventh of a second
//     apart, the spacing of the slowest rhythm the area test fails: a change held for less
//     could fall between them, so what they saw decides nothing. The case is run again, up to
//     five times in all, and fails if its captures are still too sparse;
//   · if no two captures either side of the key press were taken within a third of a second,
//     so the step's own pair went unseen;
//   · if a pair over the 50% cap lies wholly before the key press, or wholly after the step's
//     own change has ended: those captures hold only motion that runs by itself, which keeps
//     the cap. The page reports the end. An opening ends when the cover's 220 ms growth is out
//     of the tree, the plaque is in it with focus inside and the photograph is decoded; a
//     closing ends when the book is out of the tree, the Back has arrived, focus is back on
//     the cover and the page's scroll is where it was. The end is never later than 400 ms
//     after the key (#474 review, finding 31);
//   · if the page does not report that end within two seconds of the captures;
//   · if Enter did not open the book with focus inside it, or Escape did not close it and
//     return focus to the same cover;
//   · or if the page is not back where it was once the book has closed, or scrolls sideways.
// wall-swap-flash.mjs's header says how the end is read and put on the captures' clock, and
// what a pass of sampled captures proves and what it does not.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'
import { AFTER, ATTEMPTS, BEFORE, COVER, GAP, REPORT, SETTLE, WATCH, clockShift, judge, pairText, readEnd, watchEnd } from './wall-swap-flash.mjs'

const WINDOWS = [[390, 844], [1279, 900], [1440, 900]]
const CASES = ['light', 'dark'].flatMap(theme => ['off', 'on'].flatMap(motion =>
  WINDOWS.flatMap(([width, height]) => [0, 400].map(y => ({ theme, motion, width, height, y })))))
const CENTRE = '[data-position="center"] .rack-face-hit'

function reading() {
  const active = document.activeElement
  return {
    scrollY, open: !!document.querySelector('.opened-book'), growing: !!document.querySelector('.book-growth'),
    inBook: !!active?.closest('.opened-book'), onFace: !!active?.matches('.rack-face-hit'),
    book: active?.closest('[data-date]')?.getAttribute('data-date') ?? null,
    wall: document.querySelector('.poster-rack')?.getAttribute('data-wall') ?? null,
    fits: document.documentElement.scrollWidth === innerWidth,
  }
}
/** The window's RGB, one triple a pixel. */
function field(png, width, height) {
  const p = decodePng(png)
  assert.deepEqual([p.width, p.height], [width, height], 'a capture the size of the window')
  const rgb = new Uint8Array(width * height * 3)
  for (let j = 0; j < width * height; j++) rgb.set(p.data.subarray(4 * j, 4 * j + 3), 3 * j)
  return rgb
}

async function main() {
  const origin = process.argv[2] ?? 'http://localhost:5174'
  const query = '?date=2026-12-07&lens=poster'
  const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  const synced = Date.parse(JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt)
  const now = synced + 3600e3
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
  const results = []
  try {
    for (const { theme, motion, width, height, y } of CASES) {
      const retried = []
      for (let attempt = 1; ; attempt++) {
        const context = await browser.createBrowserContext()
        try {
          const page = await context.newPage()
          await page.setViewport({ width, height, deviceScaleFactor: 1 })
          await page.evaluateOnNewDocument((target, theme, motion) => {
            localStorage.setItem('kickoff-motion', motion)
            localStorage.setItem('kickoff-theme', theme)
            const Real = Date, shift = target - Real.now()
            globalThis.Date = class extends Real {
              constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
              static now() { return Real.now() + shift }
            }
          }, now, theme, motion)
          await page.goto(origin + '/' + query, { waitUntil: 'networkidle0' })
          await page.waitForSelector(CENTRE)
          await page.evaluate(async () => {
            await document.fonts.ready
            await Promise.all([...document.querySelectorAll('.rack-faces img, .gallery-wall img')].map(img => img.decode().catch(() => {})))
          })
          // A keyboard reader: the Tab makes the focus visible, as a reader's would be.
          await page.keyboard.press('Tab')
          await page.$eval(CENTRE, face => face.focus({ preventScroll: true }))
          await page.evaluate(y => scrollTo(0, y), y)
          await new Promise(resolve => setTimeout(resolve, 240))
          const before = await page.evaluate(reading)
          assert.ok(before.onFace && !before.open && before.scrollY === y, `focused on a cover at ${y} before the book opens: ${JSON.stringify(before)}`)
          const cdp = await page.createCDPSession()
          // One key press, with the captures either side of it.
          const step = async key => {
            const clock = await clockShift(page)
            const shots = []
            const take = async side => {
              const start = performance.now()
              const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true })
              shots.push({ start, end: performance.now(), side, png: Buffer.from(data, 'base64') })
            }
            // A whole second either side of the key: a second that spans it counts too.
            const began = performance.now()
            do await take('before'); while (shots.length < BEFORE || shots.at(-1).start - began < WATCH)
            const lead = shots.length
            await page.evaluate(watchEnd, key === 'Enter' ? 'open' : 'close', { y })
            const acted = performance.now()
            await page.keyboard.press(key)
            const stepped = performance.now()
            do await take('after'); while (shots.length - lead < AFTER || shots.at(-1).start - stepped < WATCH)
            // The book has grown or gone before the page is read: 220 ms with motion on.
            await new Promise(resolve => setTimeout(resolve, 400))
            const reported = await readEnd(page)
            const ended = reported === null ? null : reported + clock.shift
            const verdict = judge(shots.map(shot => ({ ...shot, rgb: field(shot.png, width, height) })), width, height, `the ${key} key`, acted, ended)
            if (ended === null) verdict.reasons.push(`the page did not report the end of the step within ${REPORT / 1000} seconds`)
            return { ...verdict, stepEnd: { ...verdict.stepEnd, reported: ended === null ? null : Math.round(ended - acted), clockSpread: Number(clock.spread.toFixed(2)) } }
          }
          const opening = await step('Enter')
          const opened = await page.evaluate(reading)
          const closing = await step('Escape')
          const after = await page.evaluate(reading)
          const reasons = [...opening.reasons.map(reason => 'open: ' + reason), ...closing.reasons.map(reason => 'close: ' + reason)]
          if (!(opened.open && !opened.growing && opened.inBook)) reasons.push('Enter did not open the book with focus inside it')
          if (!(!after.open && after.onFace && after.book === before.book)) reasons.push('Escape did not close the book and return focus to the same cover')
          // Under an open book the week's rows leave the document, so the page is shorter and the
          // browser clamps its scroll (400 reads 289 at 1279 px); closed, the page is back where it
          // was. The book covers the page meanwhile, so only the return is checked.
          if (after.scrollY !== y) reasons.push(`the page did not come back to where it was: ${y} to ${after.scrollY}`)
          if (!(before.fits && opened.fits && after.fits)) reasons.push('the page scrolls sideways')
          const row = {
            theme, motion, window: [width, height], y, pass: !reasons.length, reasons, wall: before.wall, book: before.book,
            open: { worstPair: opening.worstPair, overCap: opening.overCap, crossPair: opening.crossPair, led: opening.led, covered: opening.covered, maxGap: opening.maxGap, stepEnd: opening.stepEnd, gate: opening.gate },
            close: { worstPair: closing.worstPair, overCap: closing.overCap, crossPair: closing.crossPair, led: closing.led, covered: closing.covered, maxGap: closing.maxGap, stepEnd: closing.stepEnd, gate: closing.gate },
            scroll: [before.scrollY, opened.scrollY, after.scrollY], attempts: attempt, retried,
          }
          // Captures that fell short decide nothing about the page: the case runs again. Any
          // other reason to fail stands as it is.
          const short = [...opening.short.map(reason => 'open: ' + reason), ...closing.short.map(reason => 'close: ' + reason)]
          if (reasons.length && reasons.length === short.length && attempt < ATTEMPTS) {
            retried.push(short)
            console.error(`${theme} motion ${motion} ${width}x${height} y${y}: the captures fell short, running the case again · ${short.join('; ')}`)
            continue
          }
          results.push(row)
          console.error(`${theme} motion ${motion} ${width}x${height} y${y}: ${row.pass ? 'pass' : 'FAIL'} · open ${pairText(opening)} · close ${pairText(closing)} · widest gap ${Math.max(opening.maxGap, closing.maxGap)} ms · ended ${opening.stepEnd.reported ?? 'unreported'} and ${closing.stepEnd.reported ?? 'unreported'} ms after the keys${reasons.length ? ' · ' + reasons.join('; ') : ''}`)
          break
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
  const report = {
    when: new Date().toISOString(), origin, query, now: new Date(now).toISOString(),
    captures: { watch: WATCH, cover: COVER, gap: Number(GAP.toFixed(1)), settle: SETTLE, attempts: ATTEMPTS }, cases: results,
  }
  report.pass = results.length === CASES.length && results.every(row => row.pass)
  console.log(JSON.stringify(report, null, 2))
  console.error('overall ' + (report.pass ? 'PASS' : 'FAIL'))
  if (!report.pass) process.exitCode = 1
}

await main()
