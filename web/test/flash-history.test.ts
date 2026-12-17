import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { flashGate } from '../scripts/flash-gate.mjs'
import { SECOND, lastSecond } from '../scripts/flash-history.mjs'

// The gate compares every pair of frames in a third of a second, so the first case here takes about
// three seconds on an Apple Silicon Mac and about twice that on a CI runner; vitest's default is five.
vi.setConfig({ testTimeout: 30_000 })

// The frames a gate at a boundary starts from (Pass 1, finding 3). On a black 341 x 256 field
// the top 96 rows turn white four frames before a crossing and the next 96 rows four frames
// into it: 37.5% of the field each time and 75% between them, eight frames apart.
const width = 341, height = 256
const faces = [{ position: 'wall', x: 0, y: 0, width, height }]
function field(rows: number) {
  const rgb = new Uint8Array(width * height * 3)
  rgb.fill(255, 0, width * rows * 3)
  return rgb
}
/** The frame at `at`, counted from the crossing's first frame. */
const frame = (at: number) => field(at < -4 ? 0 : at < 4 ? 96 : 192)
const HOLD = 120, CROSSING = 108

it('judges a change late in a hold and one early in the crossing together', () => {
  // The hold by itself, and the crossing with only the frame before it: each sees one change.
  const hold = flashGate(width, height, faces)
  for (let at = -HOLD; at < 0; at++) hold.push(frame(at))
  expect(hold.result()).toMatchObject({ pass: true })
  expect(hold.result().maxFaceShare).toBeCloseTo(.375, 3)
  const oneLead = flashGate(width, height, faces)
  for (let at = -1; at < CROSSING; at++) oneLead.push(frame(at))
  expect(oneLead.result()).toMatchObject({ pass: true })
  expect(oneLead.result().maxFaceShare).toBeCloseTo(.375, 3)

  // The crossing's gate, started from the last second of the hold: it sees both.
  const led = lastSecond()
  for (let at = -HOLD; at < 0; at++) led.push(frame(at))
  expect(led.whole).toBe(true)
  expect(led.length).toBe(SECOND)
  const gate = led.seed(flashGate(width, height, faces))
  for (let at = 0; at < CROSSING; at++) gate.push(frame(at))
  const verdict = gate.result()
  expect(verdict.pass).toBe(false)
  expect(verdict.maxFaceShare).toBeCloseTo(.75, 3)
  expect(verdict.frames).toBe(SECOND + CROSSING)
})

it('keeps one second of frames, oldest first, and nothing from before a step that was not captured', () => {
  const led = lastSecond(3)
  const seen: number[] = []
  const gate = { push: (rgb: Uint8Array) => { seen.push(rgb[0]) } }
  for (const value of [1, 2]) led.push(Uint8Array.of(value))
  expect(led.whole).toBe(false)
  for (const value of [3, 4]) led.push(Uint8Array.of(value))
  expect([led.whole, led.length]).toEqual([true, 3])
  expect(led.seed(gate)).toBe(gate)
  expect(seen).toEqual([2, 3, 4])
  // A step with no capture breaks the run of frames: what was kept no longer leads up to the next one.
  led.gap()
  led.push(Uint8Array.of(5))
  expect([led.whole, led.length]).toEqual([false, 1])
})

it('is what the wall\'s runner starts every crossing\'s gate from', () => {
  // wall-flash.mjs drives a browser as it loads, so its wiring is read, not run.
  const runner = readFileSync(new URL('../scripts/wall-flash.mjs', import.meta.url), 'utf8')
  expect(runner).toContain('led.seed(flashGate(view.width, view.height, shapes))')
  expect(runner).toContain('assert.ok(led.whole,')
  expect(runner).not.toMatch(/gate\.flash\.push\(lead\)/)
})
