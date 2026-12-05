import { expect, it } from 'vitest'
import { flashGate } from '../scripts/flash-gate.mjs'

it.each([
  [21823, true],
  [21824, false],
  [341 * 128, false],
] as const)('applies the saturated-red area mark at %i pixels', (pixels, pass) => {
  const width = 341, height = 256
  const gate = flashGate(width, height, [{ position: 'centre', x: 0, y: 0, width, height }])
  const black = new Uint8Array(width * height * 3)
  const red = black.slice()
  for (let p = 0; p < pixels; p++) red[3 * p] = 178
  // Four samples per half-cycle at 60 Hz. Only the hue detector fires.
  for (let frame = 0; frame < 20; frame++) gate.push(frame % 8 < 4 ? black : red)
  expect(gate.result()).toMatchObject({ maxFaceShare: 0, maxFourPairArea: 0, maxRedArea: pixels, areaPass: pass, pass })
})
