// The flash gate across the wall's breakpoint (WCAG 2.3.1), with a reader's focus held on a
// face. Browser-only, as wall-flash.mjs.
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/wall-swap-flash.mjs http://127.0.0.1:4176 > wall-swap-flash.json
// Env: CHROME_PATH.
//
// A keyboard reader, motion off, focuses the centre face, scrolls the page, and the window
// crosses 1280 px: widened from 1279 to 1440 the wall replaces the Rack, and narrowed from 1440
// to 1279 the Rack replaces the wall. Focus moves to the same book's face, and the page scrolls
// only as the swap's rule allows. Each case pins the theme (light and dark) and the page's
// clock before any script of the page runs: fresh, an hour after the snapshot's sync (no
// staleness notice), or stale, 48 hours after it (the notice above the Rack). The cases start
// at the top of the page, from a face partly in view, and from a face already wholly hidden.
//
// The rule (Beni's ruling "Exempt", Sat 12 Dec 2026). The project caps any pair of frames under
// a third of a second apart at half a face, and automatic motion keeps that cap: wall-flash.mjs
// and flash-gate.mjs hold every crossing to it. A resize across 1280 px is one step that a
// reader causes. WCAG 2.3.1 defines a flash as a pair of opposing changes, and one step is one
// change with no change back, so it is not a flash however much of the window it repaints. A
// one-step reader action is therefore held to WCAG 2.3.1's area test, which still applies: no
// more than three flashes, general or red, in any second over a quarter of a 341 x 256 px
// rectangle (`areaPass` in flash-gate.mjs). The worst pair is still measured and printed for
// every case, marked where it is over the cap, so the number stays in view.
//
// The captures run back to back across the resize: for 1.2 seconds before it and for 1.2 seconds
// after it, and never fewer than 4 and 16. The area test counts flashes in any one second, and
// a second that spans the resize counts too, so the captures must watch a whole one on each
// side. They are compared on the 1279 x 900 field the two windows share, at the same screen
// coordinates. A case fails
//   · if the captures, replayed at 60 frames a second, each held until the next was taken, fail
//     flash-gate.mjs's area test with that field as the one face;
//   · if the captures do not cover a full second before the width change and a full second
//     after it, so a flash rate over the area test's could have run with too few pairs counted;
//   · if the estimated midpoints of two captures in a row are more than a seventh of a second
//     apart (`GAP`). The slowest rhythm the area test fails is a change every seventh of a
//     second, four pairs in a second; captures further apart than that can step over a change,
//     so what they saw decides nothing. The case is run again, up to five times in all, and
//     fails if it is still too sparse;
//   · if no two captures either side of the width change were taken within a third of a
//     second, so the swap's own pair went unseen;
//   · if a pair over the cap lies wholly before the width change, or wholly after the step's
//     own change has ended: nothing the reader did caused it, so it is motion running by
//     itself, which keeps the cap. The end is read from the page, as set out below, and is
//     never later than `SETTLE` after the runner made the change;
//   · if the page does not report that end within two seconds of the captures;
//   · if the page did not end where the swap's rule puts it (`expectedScroll`): a case that
//     starts at the top of the page ends there, and every way of moving the page that is listed
//     below is logged, not `scrollBy` alone, so a move by one of them that the rule did not
//     expect fails;
//   · or if focus is not on the same book with its ring drawn, or the page scrolls sideways.
// The step's own pair over the cap does not fail a case, and neither does the gate's combined
// `pass`, which includes that cap. `judge` and `expectedScroll` are exported, so their verdicts can be checked
// without a browser, and book-open-flash.mjs judges a book's opening and closing by the same
// rule.
//
// Where a step ends (#474 review, finding 31). A step is the reader's from the moment the
// runner makes it until its own change has been drawn, and no longer: a second repaint 300 ms
// after a key is not the key's. The page says when the step ended. `watchEnd` is put into it
// just before the step and looks once every animation frame. The step has ended at the second
// frame in a row that finds the end state standing exactly as it first stood, with every
// picture the step brought in decoded; a frame that holds that state has been drawn by then.
//   · A resize ends with its new layout: the window at its new width, the wall or the Rack in
//     the tree as that width has it, focus on the same book's face there, and the page's own
//     scroll, which the swap's rule makes in the frame after the swap, done.
//   · A book's opening ends when the book is open: the cover's 220 ms growth, where motion is
//     on, is over and out of the tree, the plaque is in it with focus inside, and the book's
//     photograph is decoded.
//   · A book's closing has no animation of its own: the book leaves the tree in one commit.
//     It ends when the book is out of the tree, the Back the page asked for has arrived (the
//     history entry names no book), focus is back on a cover, and the page's scroll, which
//     the browser puts back with that entry, is where it was before the book opened.
// The watcher reads the page's `performance.now()`, and the captures are timed by this
// process's. `clockShift` puts the two on one scale: it asks the page for its clock five times
// and keeps the quickest answer. The page read its clock after that question was sent, so the
// send time bounds the difference from below, and the end is placed no later than it was. The
// end counts only where it comes before `SETTLE` (400 ms) after the step: `judge` takes the
// earlier of the two, so the boundary can move toward the step and never away from it. With
// no end reported, the step ends where it was made, and no pair after it is excused.
//
// What a pass proves, and what it does not (#474 review, finding 28). The captures are
// samples, not every frame the browser drew: one every 50 ms or so of a still page, and every
// 100 to 150 ms of the desk wall with its motion on, on the Mac this was written on. The
// browser does not say when it took a capture, only that it was between the request and the
// answer, so `judge` places each at the midpoint of the two. `GAP` therefore bounds the
// spacing of those estimated midpoints, and not the time between the moments of capture: two
// captures whose midpoints are 130 ms apart may have been taken 200 ms apart, and a state the
// page held for 150 ms between them is in neither (web/test/one-step-flash.test.ts keeps that
// trace, which passes). A pass says that the frames that were sampled pass the area test, and
// that their estimated midpoints were never further apart than `GAP`. It does not say that no
// state went unseen. A flicker faster than the captures can fall between them; automatic
// motion, which is where such a flicker would come from, is stepped frame by frame by
// wall-flash.mjs instead.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { decodePng } from '../../scripts/decode-png.mjs'
import { flashGate } from './flash-gate.mjs'

const NARROW = 1279, WIDE = 1440, HEIGHT = 900
/** The cap automatic motion keeps on one pair, and its window. A reader's one step is measured
 *  against it and not failed by it. */
export const CAP = .5, WINDOW = 1000 / 3
/** The captures of one step: at least this many before it and after it, going on each side for
 *  WATCH ms. `judge` fails a run that covers less than COVER ms on either side of the step, the
 *  one second in which the area test counts flashes. */
export const BEFORE = 4, AFTER = 16, WATCH = 1200, COVER = 1000
/** The furthest apart two captures in a row may be: the spacing of the slowest rhythm the area
 *  test fails, eight changes (four pairs) in one second. */
export const GAP = 1000 / 7
/** The longest a step may take to end: the book's 220 ms opening, and the page's own commit,
 *  focus and scroll after it. A pair that begins later than this after the step is not the
 *  step's, whatever the page reports; where the page reports an earlier end, that is the
 *  boundary. This figure does not grow. */
export const SETTLE = 400
/** How long the runner waits for the page to report a step's end once the captures are in. */
export const REPORT = 2000
/** How many times a case is run while its captures alone fall short. A case with any other
 *  reason to fail is not run again. */
export const ATTEMPTS = 5
/** How much of an already hidden face the page brings in (PosterRack's FOCUS_STRIP). */
export const STRIP = 32

const lin = Float64Array.from({ length: 256 }, (_, v) => v <= 10.31475 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4)
/**
 * The verdict on the captures of one step a reader caused. Each frame is `{ start, end, side,
 * rgb }`: when the capture began and ended (ms), which side of the step it was taken on (the
 * window's width, for a resize), and the RGB of the field. `step` names the step in a reason.
 * `acted` is when the runner had made the step, on the captures' clock; without it, the start
 * of the first capture after the step stands in. `ended` is when the page reported the step's
 * own change over, on the same clock (`watchEnd`, `clockShift`). The step is the reader's
 * until then or until `SETTLE` after it was made, whichever comes first. With no `ended` the
 * step is over as soon as it is made: only a pair across it is the reader's. `stepEnd` says
 * where the boundary fell, in ms after the step, and what set it: the page's report, the
 * limit, or the step itself. A capture's time is the midpoint of its request and its answer,
 * an estimate.
 *
 * `inconclusive` says the captures themselves fell short (too few, too far apart, or none
 * across the step), and `short` holds those reasons: the verdict fails, and says nothing about
 * the page.
 */
export function judge(frames, width, height, step = 'the width change', acted, ended) {
  const at = frame => (frame.start + frame.end) / 2
  const light = frames.map(({ rgb }) => {
    const out = new Float32Array(width * height)
    for (let j = 0; j < out.length; j++) out[j] = .2126 * lin[rgb[3 * j]] + .7152 * lin[rgb[3 * j + 1]] + .0722 * lin[rgb[3 * j + 2]]
    return out
  })
  const reasons = [], short = []
  // The first capture on the far side of the step. Every capture ahead of it was taken before
  // the reader did anything.
  const first = frames.findIndex(frame => frame.side !== frames[0].side)
  const stepAt = first < 0 ? frames.length : first
  // The step is the reader's from the moment it is made until its own change has ended, as
  // the page reported it, and never for longer than SETTLE. A capture that began after that
  // shows the page left to itself again.
  const made = acted ?? (first < 0 ? Infinity : frames[first].start)
  const reported = typeof ended === 'number' && !Number.isNaN(ended)
  const settled = reported ? Math.min(made + SETTLE, Math.max(made, ended)) : made
  const from = !reported ? 'step' : ended < made + SETTLE ? 'page' : 'limit'
  let worst = { i: -1, j: -1, gap: 0, share: 0, beforeStep: false, afterStep: false }, cross = null, ahead = null, late = null
  for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) {
    // Two captures may have been this close: the later one began before the earlier one ended
    // plus the window.
    if (frames[j].start - frames[i].end >= WINDOW) continue
    let n = 0
    for (let k = 0; k < light[i].length; k++) if (Math.abs(light[i][k] - light[j][k]) >= .1) n++
    const pair = { i, j, gap: Number((at(frames[j]) - at(frames[i])).toFixed(1)), share: Number((n / light[i].length).toFixed(6)),
      beforeStep: j < stepAt, afterStep: i >= stepAt && frames[i].start >= settled }
    if (pair.share > worst.share) worst = pair
    // A pair wholly before the step is not the reader's: motion that runs by itself.
    if (pair.beforeStep && (!ahead || pair.share > ahead.share)) ahead = pair
    // Neither is a pair wholly after the step has settled.
    if (pair.afterStep && (!late || pair.share > late.share)) late = pair
    // The step's own pair: either side of it, certainly inside the window.
    if (frames[i].side !== frames[j].side && frames[j].end - frames[i].start < WINDOW && (!cross || pair.share > cross.share)) cross = pair
  }
  if (!cross) short.push(`no pair across ${step} was captured within a third of a second`)
  if (ahead && ahead.share > CAP) reasons.push(`a pair of captures before ${step} changed ${(100 * ahead.share).toFixed(2)}% of the field: motion that runs by itself keeps the ${100 * CAP}% cap`)
  if (late && late.share > CAP) reasons.push(`a pair of captures after ${step} had settled changed ${(100 * late.share).toFixed(2)}% of the field: motion that runs by itself keeps the ${100 * CAP}% cap`)
  // From the first capture to the start of the last one before the step, and from the first
  // capture after it to the start of the last one: what was certainly watched. Under a second
  // of either, a flash rate over the area test's can pass uncounted: a second that spans the
  // step counts as much as one after it.
  const led = stepAt < 1 ? 0 : frames[stepAt - 1].start - frames[0].start
  if (led < COVER) short.push(`the captures cover ${Math.round(led)} ms before ${step}, not a full second`)
  const covered = first < 0 ? 0 : frames.at(-1).start - frames[first].start
  if (covered < COVER) short.push(`the captures cover ${Math.round(covered)} ms after ${step}, not a full second`)
  // Captures too far apart can step over a change, so a count made from them decides nothing.
  let maxGap = 0, widest = 0
  for (let k = 1; k < frames.length; k++) if (at(frames[k]) - at(frames[k - 1]) > maxGap) { maxGap = at(frames[k]) - at(frames[k - 1]); widest = k }
  if (maxGap > GAP) short.push(`the midpoints of captures ${widest} and ${widest + 1} are ${Math.round(maxGap)} ms apart, over ${Math.round(GAP)} ms: a change held for less could fall between them`)
  reasons.push(...short)
  const gate = flashGate(width, height, [{ position: 'shared field', x: 0, y: 0, width, height }])
  for (let t = at(frames[0]) - 100, k = 0; t <= at(frames.at(-1)) + 340; t += 1000 / 60) {
    while (k + 1 < frames.length && at(frames[k + 1]) <= t) k++
    gate.push(frames[k].rgb)
  }
  // The area test alone: the gate's combined `pass` also holds every pair to the cap.
  const { areaPass, maxPairs, maxFaceShare } = gate.result()
  if (!areaPass) reasons.push('the 60 Hz replay fails the area test')
  return { pass: !reasons.length, reasons, short, inconclusive: short.length > 0, worstPair: worst, overCap: worst.share > CAP, crossPair: cross,
    stepEnd: { after: Number.isFinite(settled) ? Math.round(settled - made) : null, from },
    led: Math.round(led), covered: Math.round(covered), maxGap: Math.round(maxGap), gate: { areaPass, maxFaceShare: Number(maxFaceShare.toFixed(6)), maxPairs } }
}
/** A worst pair as a case's line prints it. "One step" is said only of a pair that is the
 *  step's: one wholly before it, or wholly after it has settled, is marked as that, and fails
 *  the case. */
export const pairText = ({ worstPair, overCap }) =>
  `worst pair ${(100 * worstPair.share).toFixed(2)}%${!overCap ? '' : worstPair.beforeStep ? ` (over ${100 * CAP}%, before the step)`
    : worstPair.afterStep ? ` (over ${100 * CAP}%, after the step settled)` : ` (over ${100 * CAP}%, one step)`}`

/**
 * Runs in the page, just before a reader's step: leaves on `window.kickoffStepEnd` a promise of
 * the page's `performance.now()` at the end of the step's own change, as the header sets out.
 * `kind` is 'resize', 'open' or 'close'. `want` is the end state the runner expects: the
 * window's width, whether the wall hangs and the focused book's date for a resize; the scroll
 * the page comes back to for a close. A page that never reaches it never resolves.
 */
export function watchEnd(kind, want) {
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const names = new WeakMap()
  let count = 0
  const id = node => { if (!node) return 'none'; if (!names.has(node)) names.set(node, String(++count)); return names.get(node) }
  // The end state as one string, or null while the page is not in it.
  const reached = () => {
    const active = document.activeElement, book = document.querySelector('.opened-book')
    if (document.querySelector('.book-growth')) return null
    if (kind === 'open') {
      if (!book || !active?.closest('.opened-book')) return null
      if (![...book.querySelectorAll('img')].every(img => img.complete)) return null
      return ['open', id(active), scrollY, book.querySelector('.book-plaque')?.getAttribute('data-scroller')].join(' ')
    }
    if (book || document.documentElement.hasAttribute('data-book-open')) return null
    if (!active?.matches('.rack-face-hit')) return null
    if (kind === 'close') {
      if (history.state?.kickoffBook != null || scrollY !== want.y) return null
      return ['close', id(active), scrollY].join(' ')
    }
    if (innerWidth !== want.width || !!document.querySelector('.gallery-wall') !== want.wall) return null
    if (!active.closest(want.wall ? '.wall-book' : '.rack-slide') || active.closest('[data-date]')?.getAttribute('data-date') !== want.book) return null
    return ['resize', id(active), scrollY].join(' ')
  }
  window.kickoffStepEnd = (async () => {
    for (let held = null, frames = 0; ;) {
      await frame()
      const seen = reached()
      if (seen === null) { held = null; continue }
      if (seen !== held) {
        held = seen; frames = 0
        // A picture the step brought in is the step's until it can be drawn.
        await Promise.all([...document.querySelectorAll('.opened-book img')].map(img => img.decode().catch(() => {})))
        continue
      }
      // The frame before this one found the same state and has drawn it.
      if (++frames === 2) return performance.now()
    }
  })()
}
/** What the runner reads after the captures: the end, or null where the page reported none in time. */
export const readEnd = page => page.evaluate(wait => Promise.race([window.kickoffStepEnd, new Promise(resolve => setTimeout(resolve, wait, null))]), REPORT)
/**
 * The page's clock on the captures' clock. `shift` added to the page's `performance.now()` is
 * this process's, taken from the quickest of five answers. The page read its clock at some
 * moment after the question was sent, so the send time is a lower bound on the difference:
 * a time moved by it is never later here than it really was. `spread` is how long that answer
 * took, the most the bound can be out by.
 */
export async function clockShift(page) {
  let best = { shift: 0, spread: Infinity }
  for (let n = 0; n < 5; n++) {
    const sent = performance.now()
    const there = await page.evaluate(() => performance.now())
    const spread = performance.now() - sent
    if (spread < best.spread) best = { shift: sent - there, spread }
  }
  return best
}

const shows = (face, band, height) => face.bottom > band && face.top < height
const near = (a, b) => Math.abs(a - b) <= 1
/**
 * Where the swap's rule leaves the page, checked from what the page did. `before` is the face
 * and band in the tree the reader left; `calls` the page's own scrolls after the swap, each with
 * the face and band as they stood when it scrolled; `after` the face, band and scroll at the end.
 *  · A face that shows at all after the swap does not move: no scroll of the page's own.
 *  · A face the swap hid, that showed before it, goes back to its old top in the window, if the
 *    band does not cover it there (Anchor).
 *  · Any other hidden face comes in by the least scroll that shows STRIP px of it: its foot that
 *    far below the band, or its head that far above the window's foot.
 *  · A page that was at the top stays there. With no call logged, the face showing is not
 *    enough: the page may have been moved some way the log does not see (#25).
 */
export function expectedScroll(before, calls, after) {
  const reasons = []
  if (before.scrollY === 0 && after.scrollY !== 0) reasons.push(`the page started at the top and ended at ${after.scrollY}`)
  if (!calls.length) {
    if (!shows(after.face, after.band, after.height)) reasons.push('the face is hidden and the page did not bring it in')
    return { rule: 'none', reasons }
  }
  if (calls.length > 1) return { rule: 'more than one scroll', reasons: [...reasons, `the page scrolled ${calls.length} times: ${calls.map(call => call.how).join(', ')}`] }
  const [call] = calls
  if (shows(call.face, call.band, call.height)) reasons.push('the page scrolled a face that showed')
  const height = call.face.bottom - call.face.top, by = call.face.top - before.face.top
  const back = { top: call.face.top - by, bottom: call.face.bottom - by }
  let rule, want
  if (shows(before.face, before.band, before.height) && shows(back, call.band, call.height)) {
    rule = 'restore'; want = { top: before.face.top }
  } else {
    const strip = Math.min(STRIP, height)
    rule = 'strip'
    want = call.face.bottom <= call.band ? { bottom: call.band + strip } : { top: call.height - strip }
  }
  if (want.top !== undefined && !near(after.face.top, want.top)) reasons.push(`${rule}: the face's top is at ${after.face.top}, not ${want.top}`)
  if (want.bottom !== undefined && !near(after.face.bottom, want.bottom)) reasons.push(`${rule}: the face's foot is at ${after.face.bottom}, not ${want.bottom}`)
  if (!near(after.scrollY, call.after)) reasons.push(`the page moved again after its scroll: ${call.after} to ${after.scrollY}`)
  return { rule, want, reasons }
}

/** The shared field of a capture, and the decoded capture for the ring count. */
function field(png) {
  const p = decodePng(png)
  assert.ok(p.width >= NARROW && p.height >= HEIGHT, 'a capture smaller than the shared field')
  const rgb = new Uint8Array(NARROW * HEIGHT * 3)
  for (let y = 0, j = 0; y < HEIGHT; y++) for (let x = 0; x < NARROW; x++, j++) rgb.set(p.data.subarray(4 * (y * p.width + x), 4 * (y * p.width + x) + 3), 3 * j)
  return { rgb, png: p }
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
    fits: document.documentElement.scrollWidth === innerWidth, calls: window.swapScrolls.slice(),
  }
}

/** Each case: the way the window crosses, the clock, the scroll, and the rules it may end under. */
const CASES = ['light', 'dark'].flatMap(theme => [
  ['widen', 'fresh', 320, ['restore']], ['widen', 'stale', 545, ['restore']],
  ['widen', 'fresh', 0, ['none']], ['widen', 'stale', 0, ['none']],
  // The face already wholly under the Rack's band (#24).
  ['widen', 'fresh', 480, ['strip']], ['widen', 'stale', 555, ['strip']],
  // Narrowing: the wall's face already wholly under the band at 880 (#24). At 965 the browser's
  // anchoring sometimes leaves the Rack's face partly in view, and then nothing scrolls.
  ['narrow', 'fresh', 880, ['strip']], ['narrow', 'stale', 965, ['strip', 'none']],
  ['narrow', 'fresh', 320, ['none']], ['narrow', 'stale', 545, ['none']],
  ['narrow', 'fresh', 0, ['none']], ['narrow', 'stale', 0, ['none']],
].map(([way, clock, y, rules]) => ({ theme, way, clock, y, rules })))

async function main() {
  const origin = process.argv[2] ?? 'http://localhost:5174'
  const query = '?date=2026-12-07&lens=poster'
  const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  const synced = Date.parse(JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt)
  const clocks = { fresh: synced + 3600e3, stale: synced + 48 * 3600e3 }
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
  const results = []
  try {
    for (const { theme, way, clock, y, rules } of CASES) {
      const [from, to] = way === 'widen' ? [NARROW, WIDE] : [WIDE, NARROW]
      const centre = (way === 'widen' ? '.rack-slide' : '.wall-book') + '[data-position="center"] .rack-face-hit'
      const retried = []
      for (let attempt = 1; ; attempt++) {
        const context = await browser.createBrowserContext()
        try {
          const page = await context.newPage()
          await page.setViewport({ width: from, height: HEIGHT, deviceScaleFactor: 1 })
          await page.evaluateOnNewDocument((target, theme) => {
            localStorage.setItem('kickoff-motion', 'off')
            localStorage.setItem('kickoff-theme', theme)
            const Real = Date, shift = target - Real.now()
            globalThis.Date = class extends Real {
              constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
              static now() { return Real.now() + shift }
            }
            // The page's own scrolls, each with the focused face and the band as they stood. These
            // calls are logged, and no others: the window's scrollBy, scrollTo and scroll, the
            // same three and scrollTop on the page's own scroller, any element's scrollIntoView, and
            // a focus() that does not ask for preventScroll.
            window.swapScrolls = []
            const record = (how, move) => {
              const r = (document.activeElement ?? document.body).getBoundingClientRect()
              const band = Math.max(0, document.querySelector('.imprint-band')?.getBoundingClientRect().bottom ?? 0)
              const from = scrollY
              const result = move()
              window.swapScrolls.push({ how, by: scrollY - from, face: { top: r.top, bottom: r.bottom }, band, height: innerHeight, after: scrollY })
              return result
            }
            const logged = (owner, name, how, counts = () => true) => {
              const original = owner[name]
              owner[name] = function (...args) {
                return counts(this, args) ? record(how, () => original.apply(this, args)) : original.apply(this, args)
              }
            }
            const scroller = el => el === document.scrollingElement
            for (const name of ['scrollBy', 'scrollTo', 'scroll']) {
              logged(window, name, name)
              logged(Element.prototype, name, name, scroller)
            }
            logged(Element.prototype, 'scrollIntoView', 'scrollIntoView')
            logged(HTMLElement.prototype, 'focus', 'focus', (_, [options]) => !options?.preventScroll)
            const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')
            Object.defineProperty(Element.prototype, 'scrollTop', {
              ...scrollTop,
              set(value) {
                return scroller(this) ? record('scrollTop', () => scrollTop.set.call(this, value)) : scrollTop.set.call(this, value)
              },
            })
          }, clocks[clock], theme)
          await page.goto(origin + '/' + query, { waitUntil: 'networkidle0' })
          await page.waitForSelector(centre)
          await page.evaluate(async () => {
            await document.fonts.ready
            await Promise.all([...document.querySelectorAll('.rack-faces img, .gallery-wall img')].map(img => img.decode().catch(() => {})))
          })
          // A keyboard reader: the Tab makes the focus visible, as a reader's would be.
          await page.keyboard.press('Tab')
          await page.$eval(centre, face => face.focus({ preventScroll: true }))
          await page.evaluate(y => scrollTo(0, y), y)
          await new Promise(resolve => setTimeout(resolve, 240))
          await page.evaluate(() => { window.swapScrolls = [] })
          const before = await page.evaluate(reading)
          assert.ok(before.wall === (way === 'narrow') && before.focusVisible && before.scrollY === y, `focused at ${y} before the swap: ${JSON.stringify(before)}`)
          assert.equal(before.notice, clock === 'stale', 'the staleness notice stands only with the stale clock')
          const cdp = await page.createCDPSession()
          const scale = await clockShift(page)
          const shots = []
          const take = async width => {
            const start = performance.now()
            const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true })
            shots.push({ start, end: performance.now(), png: Buffer.from(data, 'base64'), width, side: width })
          }
          // A whole second either side of the width change: a second that spans it counts too.
          const began = performance.now()
          do await take(from); while (shots.length < BEFORE || shots.at(-1).start - began < WATCH)
          const lead = shots.length
          await page.evaluate(watchEnd, 'resize', { width: to, wall: way === 'widen', book: before.book })
          const acted = performance.now()
          await page.setViewport({ width: to, height: HEIGHT, deviceScaleFactor: 1 })
          const stepped = performance.now()
          do await take(to); while (shots.length - lead < AFTER || shots.at(-1).start - stepped < WATCH)
          const reported = await readEnd(page)
          const ended = reported === null ? null : reported + scale.shift
          const after = await page.evaluate(reading)
          const frames = shots.map(shot => ({ ...shot, ...field(shot.png) }))
          for (const frame of frames) assert.equal(frame.png.width, frame.width, 'a capture as wide as the window it was taken in')
          const verdict = judge(frames, NARROW, HEIGHT, undefined, acted, ended)
          const scroll = expectedScroll(before, after.calls, after)
          const rings = ring(frames.at(-1), after.face, after.outline)
          const reasons = [...verdict.reasons, ...scroll.reasons]
          if (ended === null) reasons.push(`the page did not report the end of the swap within ${REPORT / 1000} seconds`)
          if (!rules.includes(scroll.rule)) reasons.push(`ended under "${scroll.rule}", where this case expects ${rules.join(' or ')}`)
          if (!(after.wall === (way === 'widen') && after.book === before.book && after.focusVisible)) reasons.push('focus is not on the same book\'s face, visibly, in the new tree')
          if (!(rings > 0)) reasons.push('no ring pixels on the face')
          if (!after.fits) reasons.push('the page scrolls sideways')
          const row = {
            theme, way, clock, y, pass: !reasons.length, reasons, rule: scroll.rule, want: scroll.want,
            worstPair: verdict.worstPair, overCap: verdict.overCap, crossPair: verdict.crossPair, gate: verdict.gate,
            captures: frames.length, led: verdict.led, covered: verdict.covered, maxGap: verdict.maxGap, attempts: attempt, retried,
            stepEnd: { ...verdict.stepEnd, reported: ended === null ? null : Math.round(ended - acted), clockSpread: Number(scale.spread.toFixed(2)) },
            scroll: [before.scrollY, after.scrollY], calls: after.calls.map(call => [call.how, call.by]),
            face: [[before.face.top, before.face.bottom], [after.face.top, after.face.bottom]], band: [before.band, after.band],
            book: after.book, focusVisible: after.focusVisible, ring: rings, fits: after.fits,
          }
          // Captures that fell short decide nothing about the page: the case runs again. Any
          // other reason to fail stands as it is.
          if (reasons.length && reasons.length === verdict.short.length && attempt < ATTEMPTS) {
            retried.push(verdict.short)
            console.error(`${theme} ${way} ${clock} ${y}: the captures fell short, running the case again · ${verdict.short.join('; ')}`)
            continue
          }
          results.push(row)
          console.error(`${theme} ${way} ${clock} ${y}: ${row.pass ? 'pass' : 'FAIL'} · ${row.rule} · ${pairText(row)} · widest gap ${row.maxGap} ms · step ended ${row.stepEnd.reported ?? 'unreported'} ms after it · scroll ${row.scroll.join(' to ')} · ring ${rings}${reasons.length ? ' · ' + reasons.join('; ') : ''}`)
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
    when: new Date().toISOString(), origin, query, windows: [[NARROW, HEIGHT], [WIDE, HEIGHT]], strip: STRIP,
    clocks: Object.fromEntries(Object.entries(clocks).map(([k, v]) => [k, new Date(v).toISOString()])),
    captures: { watch: WATCH, cover: COVER, gap: Number(GAP.toFixed(1)), settle: SETTLE, attempts: ATTEMPTS }, cases: results,
  }
  report.pass = results.length === CASES.length && results.every(row => row.pass)
  console.log(JSON.stringify(report, null, 2))
  console.error('overall ' + (report.pass ? 'PASS' : 'FAIL'))
  if (!report.pass) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
