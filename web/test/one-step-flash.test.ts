import { expect, it } from 'vitest'
import { COVER, judge, pairText } from '../scripts/wall-swap-flash.mjs'

// The verdict on one step a reader causes (a resize across 1280 px, a book opening or closing),
// on made-up captures: one every 50 ms, back to back, four of them before the step.
const width = 341, height = 256
const black = new Uint8Array(width * height * 3)
const white = new Uint8Array(width * height * 3).fill(255)
type Paint = (sinceStep: number) => Uint8Array
function captures(after: number, afterStep: Paint, beforeStep: Paint = () => black) {
  return Array.from({ length: 4 + after }, (_, i) => {
    const side = i < 4 ? 'before' : 'after'
    return { start: 50 * i, end: 50 * i + 50, side, rgb: side === 'before' ? beforeStep(i) : afterStep(50 * (i - 4)) }
  })
}
/** A full-field strobe at 4 flashes a second: white for an eighth of a second, black for the next. */
const strobe: Paint = sinceStep => Math.floor(sinceStep / 125) % 2 ? black : white

it('passes one clean step that repaints the whole field, and says it is one step', () => {
  const verdict = judge(captures(26, () => white), width, height, 'the Enter key')
  expect(verdict).toMatchObject({ pass: true, reasons: [], overCap: true, worstPair: { share: 1, beforeStep: false }, gate: { areaPass: true } })
  expect(verdict.covered).toBeGreaterThanOrEqual(COVER)
  expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, one step)')
})

it('fails a strobe at 4 flashes a second once the captures watch a full second', () => {
  const verdict = judge(captures(30, strobe), width, height, 'the Enter key')
  expect(verdict.pass).toBe(false)
  expect(verdict.gate.areaPass).toBe(false)
  expect(verdict.reasons).toEqual(['the 60 Hz replay fails the area test'])
})

it('fails a run that stops short of a second after the step, whatever it saw', () => {
  // Sixteen captures at 50 ms end 0.8 s after the step: too soon for the area test to count
  // the same strobe, which is why a short run cannot pass.
  const short = judge(captures(16, strobe), width, height, 'the Enter key')
  expect(short.gate.areaPass).toBe(true)
  expect(short.pass).toBe(false)
  expect(short.reasons).toEqual(['the captures cover 750 ms after the Enter key, not a full second'])
  const clean = judge(captures(16, () => white), width, height, 'the width change')
  expect(clean.reasons).toEqual(['the captures cover 750 ms after the width change, not a full second'])
})

it('fails a full-field pair that lies wholly before the step, and does not call it one step', () => {
  // The field turns white between the second and third captures, before the reader does anything.
  const verdict = judge(captures(26, () => white, i => i < 2 ? black : white), width, height, 'the Enter key')
  expect(verdict.pass).toBe(false)
  expect(verdict.reasons).toContain('a pair of captures before the Enter key changed 100.00% of the field: motion that runs by itself keeps the 50% cap')
  expect(verdict.worstPair.beforeStep).toBe(true)
  expect(pairText(verdict)).toBe('worst pair 100.00% (over 50%, before the step)')
})
