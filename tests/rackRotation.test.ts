import { expect, it } from 'vitest'
import { CROSS, FIRST_HOLD, HOLD, SWAP, crossingFrame, loopFrame, rackClock, rackLoop, stockLane } from '../src/lib/rackRotation'

it('holds 4 s first and 5 s after, with the crossing and swap the flash gate measured', () => {
  expect([FIRST_HOLD, HOLD, CROSS, SWAP]).toEqual([4000, 5000, 1800, 1450])
})

it('visits every book, the Register included, then crosses from the last to the first and keeps turning', () => {
  expect(loopFrame(FIRST_HOLD - 1, 4, 2).wait).toBe(1)
  for (let step = 0; step < 9; step++) {
    const t = FIRST_HOLD + step * (HOLD + CROSS)
    expect(loopFrame(t, 4, 2).crossing).toMatchObject({ from: (2 + step) % 4, to: (3 + step) % 4 })
    expect(loopFrame(t + CROSS, 4, 2)).toMatchObject({ index: (3 + step) % 4, done: false, wait: HOLD })
  }
  // A single book has nothing to cross to.
  expect(loopFrame(0, 1, 0).done).toBe(true)
})

it('changes the marker at 1450, the single text block at zero opacity, and settles at 1670', () => {
  for (const [ms, marker, text, opacity] of [[1449,0,0,1], [1450,1,0,1], [1505,1,0,.5], [1560,1,1,0], [1615,1,1,.5], [1670,1,1,1]]) {
    expect(crossingFrame(0, 1, ms!)).toMatchObject({ marker, text, opacity })
  }
})

it('resumes at the same active millisecond after a suspension', () => {
  let now = 20
  const clock = rackClock(() => now)
  clock.start()
  now += 9500
  clock.suspend()
  now += 400000
  clock.start()
  now += 15
  expect(clock.read()).toBe(9515)
})

it('shows a chosen book at once with a fresh 5 s hold, during a hold, a crossing or a suspension, and loops on from it', () => {
  let now = 0
  const loop = rackLoop(4, () => now)
  loop.start()
  now = 1000
  expect(loop.select(3, 0)).toMatchObject({ index: 3, wait: HOLD })
  now += HOLD
  expect(loop.frame(0).crossing).toMatchObject({ from: 3, to: 0, progress: 0 })
  now += 500
  expect(loop.select(2, 0)).toMatchObject({ index: 2, wait: HOLD })
  loop.suspend()
  now += 60000
  expect(loop.select(1, 0)).toMatchObject({ index: 1, wait: HOLD })
  loop.start()
  now += HOLD - 1
  expect(loop.frame(0)).toMatchObject({ index: 1, wait: 1 })
  now += 1
  expect(loop.frame(0).crossing).toMatchObject({ from: 1, to: 2 })
})

it('follows the resting book through the first hold, then fixes the start', () => {
  let now = 0
  const loop = rackLoop(4, () => now)
  loop.start()
  expect(loop.frame(0).index).toBe(0)
  expect(loop.frame(2).index).toBe(2)
  now = FIRST_HOLD
  expect(loop.frame(2).crossing).toMatchObject({ from: 2, to: 3 })
  now += CROSS + HOLD
  expect(loop.frame(0).crossing).toMatchObject({ from: 3, to: 0 })
})

it('moves two stocks in the same direction and hides the three-card wrap across the centre', () => {
  expect(stockLane(0, 1, .5, 2)).toBe(-.5)
  expect(stockLane(1, 0, .5, 2)).toBe(.5)
  expect(stockLane(-1, 1, .5, 3)).toBeNull()
  expect(stockLane(-1, 2, .5, 4)).toBe(-1.5)
})
