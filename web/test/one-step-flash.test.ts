import { expect, it, vi } from 'vitest'
import { COVER, GAP, SETTLE, clockShift, judge, pairText } from '../scripts/wall-swap-flash.mjs'

// The gate compares every pair of captures in a third of a second, so a case here takes one to six
// seconds on an Apple Silicon Mac and about twice that on a CI runner; vitest's default is five.
vi.setConfig({ testTimeout: 30_000 })

// The verdict on one step a reader causes (a resize across 1280 px, a book opening or closing),
// on made-up captures taken back to back: `lead` of them before the step, one every 50 ms, and
// `after` of them from the step on, one every `every` ms. A capture shows what `paint` gives for
// the moment it began, counted from the step.
const width = 341, height = 256
const black = new Uint8Array(width * height * 3)
const white = new Uint8Array(width * height * 3).fill(255)
/** Black, with the top 96 rows white: 37.5% of the field. */
const strip = new Uint8Array(width * height * 3)
strip.fill(255, 0, width * 96 * 3)
type Paint = (sinceStep: number) => Uint8Array
/** 22 captures at 50 ms begin 1,050 ms apart, first to last: a full second of lead. */
const SECOND = 22
function captures(after: number, paint: Paint, { lead = SECOND, every = 50 } = {}) {
  const step = 50 * lead
  return Array.from({ length: lead + after }, (_, i) => {
    const start = i < lead ? 50 * i : step + every * (i - lead)
    return { start, end: start + (i < lead ? 50 : every), side: i < lead ? 'before' : 'after', rgb: paint(start - step) }
  })
}
const step = (to: Uint8Array): Paint => sinceStep => sinceStep < 0 ? black : to
/** A full-field strobe at 4 flashes a second from the step on: white for an eighth of a second, black for the next. */
const strobe: Paint = sinceStep => sinceStep < 0 || Math.floor(sinceStep / 125) % 2 ? black : white

it('passes one clean step that repaints the whole field, and says it is one step', () => {
  const verdict = judge(captures(26, step(white)), width, height, 'the Enter key')
  expect(verdict).toMatchObject({ pass: true, reasons: [], inconclusive: false, overCap: true, worstPair: { share: 1, beforeStep: false, afterStep: false }, gate: { areaPass: true } })
  expect(verdict.led).toBeGreaterThanOrEqual(COVER)
  expect(verdict.covered).toBeGreaterThanOrEqual(COVER)
  expect(verdict.maxGap).toBe(50)
  expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, one step)')
})

it('counts a 220 ms opening as part of the step', () => {
  // The field fills from the top over 220 ms: a quarter more of it in each capture. The first
  // and last captures of the growth are 75% apart, both after the key, and both the step's.
  const growth: Paint = sinceStep => {
    const rows = Math.round(height * Math.min(1, Math.max(0, (sinceStep + 50) / 200)))
    const rgb = new Uint8Array(width * height * 3)
    rgb.fill(255, 0, width * rows * 3)
    return rgb
  }
  // The page reports the opening over 230 ms after the key (Pass 2.5, finding 31).
  const verdict = judge(captures(26, growth), width, height, 'the Enter key', 50 * SECOND, 50 * SECOND + 230)
  expect(verdict).toMatchObject({ pass: true, reasons: [], overCap: true, worstPair: { beforeStep: false, afterStep: false } })
})

it('fails a strobe at 4 flashes a second once the captures watch a full second', () => {
  const verdict = judge(captures(30, strobe), width, height, 'the Enter key')
  expect(verdict.pass).toBe(false)
  expect(verdict.gate.areaPass).toBe(false)
  expect(verdict.reasons).toContain('the 60 Hz replay fails the area test')
})

it('fails a run that stops short of a second after the step, whatever it saw', () => {
  // Sixteen captures at 50 ms end 0.8 s after the step: too soon for the area test to count
  // the same strobe, which is why a short run cannot pass.
  const short = judge(captures(16, strobe), width, height, 'the Enter key')
  expect(short.gate.areaPass).toBe(true)
  expect(short.pass).toBe(false)
  expect(short.reasons).toContain('the captures cover 750 ms after the Enter key, not a full second')
  const clean = judge(captures(16, step(white)), width, height, 'the width change')
  expect(clean.reasons).toEqual(['the captures cover 750 ms after the width change, not a full second'])
  expect(clean.inconclusive).toBe(true)
})

it('fails a full-field pair that lies wholly before the step, and does not call it one step', () => {
  // The field turns white between two captures half a second before the reader does anything.
  const verdict = judge(captures(26, sinceStep => sinceStep < -500 ? black : white), width, height, 'the Enter key')
  expect(verdict.pass).toBe(false)
  expect(verdict.reasons).toContain('a pair of captures before the Enter key changed 100.00% of the field: motion that runs by itself keeps the 50% cap')
  expect(verdict.worstPair.beforeStep).toBe(true)
  expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, before the step)')
})

it('fails a full-field pair that lies wholly after the step has settled (Pass 1, finding 1)', () => {
  // Nothing changes at the key. The field turns white 800 ms later, by itself.
  const late: Paint = sinceStep => sinceStep < 800 ? black : white
  for (const acted of [undefined, 50 * SECOND]) {
    const verdict = judge(captures(26, late), width, height, 'the Enter key', acted)
    expect(verdict.pass).toBe(false)
    expect(verdict.inconclusive).toBe(false)
    expect(verdict.crossPair).toMatchObject({ share: 0 })
    expect(verdict.reasons).toEqual(['a pair of captures after the Enter key had settled changed 100.00% of the field: motion that runs by itself keeps the 50% cap'])
    expect(verdict.worstPair).toMatchObject({ share: 1, beforeStep: false, afterStep: true })
    expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, after the step settled)')
  }
  // The same jump inside the step's own time is the step, where the page reports the step
  // still under way then. With nothing reported it is not (Pass 2.5, finding 31).
  const inside: Paint = sinceStep => sinceStep < SETTLE - 100 ? black : white
  expect(judge(captures(26, inside), width, height, 'the Enter key', 50 * SECOND, 50 * SECOND + SETTLE).pass).toBe(true)
  expect(judge(captures(26, inside), width, height, 'the Enter key', 50 * SECOND).pass).toBe(false)
})

it('counts the flashes of a second that spans the step (Pass 1, finding 2)', () => {
  // The top 96 rows invert every 100 ms from 550 ms before the step to 150 ms after it: four
  // pairs of opposing changes on 37.5% of the field, in one second that the step falls inside.
  const straddle: Paint = sinceStep => sinceStep >= -550 && sinceStep < 150 && Math.floor((sinceStep + 550) / 100) % 2 === 0 ? strip : black
  const watched = judge(captures(26, straddle), width, height, 'the Enter key')
  expect(watched.gate).toMatchObject({ areaPass: false, maxPairs: 4 })
  expect(watched.reasons).toEqual(['the 60 Hz replay fails the area test'])
  expect(watched.worstPair.share).toBeCloseTo(.375, 3)
  // Four captures before the step see two of the four pairs, so they cannot pass it.
  const four = judge(captures(26, straddle, { lead: 4 }), width, height, 'the Enter key')
  expect(four.gate.areaPass).toBe(true)
  expect(four.pass).toBe(false)
  expect(four.inconclusive).toBe(true)
  expect(four.reasons).toEqual(['the captures cover 150 ms before the Enter key, not a full second'])
})

it('rejects captures too far apart to see four flashes in a second (Pass 1, finding 23)', () => {
  // The top 96 rows invert every 125 ms for one second after the step: four pairs.
  const flicker: Paint = sinceStep => sinceStep >= 0 && sinceStep < 1000 && Math.floor(sinceStep / 125) % 2 === 0 ? strip : black
  const close = judge(captures(26, flicker), width, height, 'the Enter key')
  expect(close.gate).toMatchObject({ areaPass: false, maxPairs: 4 })
  expect(close.inconclusive).toBe(false)
  // At 150 ms the captures count three pairs and at 250 ms one: either would pass on what
  // it saw, over a full second, with the step's own pair in hand.
  for (const [every, apart, pairs] of [[150, 150, 3], [250, 250, 1]]) {
    const sparse = judge(captures(16, flicker, { every }), width, height, 'the Enter key')
    expect(sparse.gate).toMatchObject({ areaPass: true, maxPairs: pairs })
    expect(sparse.covered).toBeGreaterThanOrEqual(COVER)
    expect(sparse.maxGap).toBe(apart)
    expect(sparse.pass).toBe(false)
    expect(sparse.inconclusive).toBe(true)
    expect(sparse.short).toEqual(sparse.reasons)
    expect(sparse.reasons).toEqual([`the midpoints of captures ${SECOND + 1} and ${SECOND + 2} are ${apart} ms apart, over 143 ms: a change held for less could fall between them`])
  }
  // The bound is the spacing of the slowest rhythm the area test fails: eight changes in a second.
  expect(GAP).toBeCloseTo(1000 / 7, 6)
  expect(judge(captures(12, step(white), { every: 140 }), width, height, 'the Enter key').pass).toBe(true)
})

// Pass 2.5, finding 31. The step was the reader's for 400 ms whatever the page did in them, so a
// second, unrelated repaint 300 ms after a key was excused as the key's. The page now reports
// when the step's own change ended, and the reader's exemption stops there. These verdicts turn
// on the pair cap, which is a share of the field, so they are given a small field (96 x 64) and
// take a tenth of a second each.
const W = 96, H = 64
const fill = (rows: number) => { const rgb = new Uint8Array(W * H * 3); rgb.fill(255, 0, W * rows * 3); return rgb }
const none = fill(0), quarter = fill(H / 4), all = fill(H)
const KEY = 50 * SECOND
/** Nothing until the key, a quarter of the field at the key, and all of it `at` ms later, by itself. */
const second = (at: number): Paint => sinceStep => sinceStep < 0 ? none : sinceStep < at ? quarter : all
const verdictOf = (paint: Paint, ended?: number | null) => judge(captures(26, paint), W, H, 'the Enter key', KEY, ended)
const late = (share: string) => `a pair of captures after the Enter key had settled changed ${share}% of the field: motion that runs by itself keeps the 50% cap`

it('holds a second repaint to the cap once the step has ended, 300 ms after the key (Pass 2.5, finding 31)', () => {
  // The key repaints a quarter of the field at once, and the page reports that done 40 ms later.
  const verdict = verdictOf(second(300), KEY + 40)
  expect(verdict.pass).toBe(false)
  expect(verdict.inconclusive).toBe(false)
  expect(verdict.reasons).toEqual([late('75.00')])
  expect(verdict.stepEnd).toEqual({ after: 40, from: 'page' })
  expect(verdict.gate.areaPass).toBe(true)
  expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, one step)')
  // The step's own pair is still the reader's: nothing to a quarter, across the key.
  expect(verdict.crossPair).toMatchObject({ share: .25 })
  // Under the old rule the same trace passed, as it still would if the page reported its
  // step under way for the whole 400 ms: 300 ms is inside them.
  expect(verdictOf(second(300), KEY + SETTLE).pass).toBe(true)
  // With nothing reported, nothing after the key is excused: the review's own call fails.
  expect(verdictOf(second(300)).reasons).toEqual([late('75.00')])
  // At +450 ms it failed before, and it still does.
  expect(verdictOf(second(450), KEY + 40).reasons).toEqual([late('75.00')])
  // A quarter step alone, reported done at the same moment, passes.
  expect(verdictOf(sinceStep => sinceStep < 0 ? none : quarter, KEY + 40)).toMatchObject({ pass: true, reasons: [] })
})

it('still counts the book\u2019s opening as the step, up to the end the page reports (finding 31, the control)', () => {
  // The cover grows into the book over 200 ms, a quarter more of the field in each capture,
  // and the page reports the opening over 230 ms after the key.
  const growth: Paint = sinceStep => fill(Math.round(H * Math.min(1, Math.max(0, (sinceStep + 50) / 200))))
  const opening = verdictOf(growth, KEY + 230)
  expect(opening).toMatchObject({ pass: true, reasons: [], overCap: true, worstPair: { beforeStep: false, afterStep: false }, stepEnd: { after: 230, from: 'page' } })
  // The first and last captures of the growth are 75% apart, both after the key, both the step's.
  expect(opening.worstPair.share).toBe(1)
  // The same opening, and then the field goes dark at +300 ms: that is not the opening's.
  const after = verdictOf(sinceStep => sinceStep < 300 ? growth(sinceStep) : none, KEY + 230)
  expect(after.pass).toBe(false)
  expect(after.reasons).toEqual([late('100.00')])
  // An end reported before the cover had grown would have failed the opening itself: the
  // runner has to wait for the growth to leave the tree, as `watchEnd` does.
  expect(verdictOf(growth, KEY).reasons).toEqual([late('75.00')])
})

it('takes the earlier of the reported end and 400 ms, so the boundary never moves later (finding 31)', () => {
  // An end reported at or after 400 ms changes nothing: 400 ms stands.
  for (const ended of [KEY + SETTLE, KEY + 900, Infinity]) {
    const verdict = verdictOf(second(450), ended)
    expect(verdict.reasons).toEqual([late('75.00')])
    expect(verdict.stepEnd).toEqual({ after: SETTLE, from: 'limit' })
    expect(verdictOf(second(300), ended).pass).toBe(true)
  }
  // No end reported: the step is over where it was made.
  for (const ended of [undefined, null, NaN]) {
    const verdict = verdictOf(second(300), ended)
    expect(verdict.reasons).toEqual([late('75.00')])
    expect(verdict.stepEnd).toEqual({ after: 0, from: 'step' })
  }
  // An end reported before the step was made is the step's own moment, and no earlier.
  expect(verdictOf(second(300), KEY - 500).stepEnd).toEqual({ after: 0, from: 'page' })
  // Whatever end is reported, a verdict is never kinder than under the limit, and never
  // harsher than with nothing reported.
  for (const at of [50, 150, 300, 350, 450, 800]) {
    const limit = verdictOf(second(at), KEY + SETTLE), nothing = verdictOf(second(at))
    for (const ended of [KEY - 500, KEY, KEY + 40, KEY + 200, KEY + 399, KEY + 401, KEY + 2000]) {
      const reported = verdictOf(second(at), ended)
      for (const reason of limit.reasons) expect(reported.reasons, `${at} ${ended - KEY}`).toContain(reason)
      for (const reason of reported.reasons) expect(nothing.reasons, `${at} ${ended - KEY}`).toContain(reason)
      expect(reported.stepEnd.after, `${at} ${ended - KEY}`).toBeLessThanOrEqual(SETTLE)
    }
  }
})

it('puts the page\u2019s clock on the captures\u2019 clock from the quickest answer, and never late (finding 31)', async () => {
  // A page whose clock reads 1,000 ms behind this one, answering after 30, 2, 40, 20 and 25 ms.
  const waits = [30, 2, 40, 20, 25]
  const page = { evaluate: async () => {
    const wait = waits.shift()!, asked = performance.now()
    while (performance.now() - asked < wait) { /* the answer is on its way */ }
    return performance.now() - 1000
  } }
  const clock = await clockShift(page)
  expect(waits).toEqual([])
  // The true difference is 1,000 ms. The bound is under it by no more than the quickest answer took.
  expect(clock.shift).toBeLessThanOrEqual(1000)
  expect(clock.shift).toBeGreaterThan(1000 - clock.spread - .5)
  // It is the 2 ms answer that was kept: the others took 20 ms or more.
  expect(clock.spread).toBeLessThan(15)
})

// Pass 2.5, finding 28. The browser does not say when it took a capture, so the judge places it
// at the midpoint of the request and the answer, and GAP bounds the spacing of those midpoints.
// This trace is the limit of that, kept so the scripts' headers go on saying it.
it('bounds the spacing of estimated midpoints, not of the moments of capture (Pass 2.5, finding 28)', () => {
  // Captures every 50 ms, 4 ms each, but for two that took 80 ms: asked at 560 and 690 ms
  // after the key, answered at 640 and 770. Their midpoints are 130 ms apart, under GAP. The
  // browser took the first 5 ms after it was asked and the second 5 ms before it answered:
  // 200 ms apart. The field is lit from 601 to 751 ms, for 150 ms, between the two.
  const pulse = (t: number) => t >= 601 && t < 751
  const ordinary = (t: number) => ({ start: t, end: t + 4, taken: t + 2 })
  const trace = [
    ...Array.from({ length: 23 }, (_, i) => ordinary(50 * i - 1150)),
    ...Array.from({ length: 11 }, (_, i) => ordinary(50 * i)),
    { start: 560, end: 640, taken: 565 }, { start: 690, end: 770, taken: 765 },
    ...Array.from({ length: 12 }, (_, i) => ordinary(780 + 50 * i)),
  ]
  const frames = trace.map(({ start, end, taken }) => ({ start, end, side: start < 0 ? 'before' : 'after', rgb: pulse(taken) ? all : none }))
  const verdict = judge(frames, W, H, 'the Enter key', 0, 20)
  expect(trace[35]!.taken - trace[34]!.taken).toBe(200)
  expect(verdict.maxGap).toBe(130)
  expect(verdict.maxGap).toBeLessThan(GAP)
  // No capture was taken while the field was lit, so the judge saw nothing of it and passes.
  expect(trace.some(({ taken }) => pulse(taken))).toBe(false)
  expect(verdict).toMatchObject({ pass: true, reasons: [], inconclusive: false, worstPair: { share: 0 } })
  // Timed by when they were taken, the same two captures would have been refused.
  expect(trace[35]!.taken - trace[34]!.taken).toBeGreaterThan(GAP)
})
