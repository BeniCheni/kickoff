import { expect, it, vi } from 'vitest'
import { COVER, GAP, SETTLE, judge, pairText } from '../scripts/wall-swap-flash.mjs'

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
  const verdict = judge(captures(26, growth), width, height, 'the Enter key', 50 * SECOND)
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
  // The same jump inside the step's own time is the step.
  const inside: Paint = sinceStep => sinceStep < SETTLE - 100 ? black : white
  expect(judge(captures(26, inside), width, height, 'the Enter key', 50 * SECOND).pass).toBe(true)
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
    expect(sparse.reasons).toEqual([`captures ${SECOND + 1} and ${SECOND + 2} are ${apart} ms apart, over 143 ms: a change held for less could fall between them`])
  }
  // The bound is the spacing of the slowest rhythm the area test fails: eight changes in a second.
  expect(GAP).toBeCloseTo(1000 / 7, 6)
  expect(judge(captures(12, step(white), { every: 140 }), width, height, 'the Enter key').pass).toBe(true)
})
