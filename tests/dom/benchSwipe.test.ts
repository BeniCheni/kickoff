import { afterEach, expect, it, vi } from 'vitest'
import { measure } from '../harness/Bench'

// The bench's own frame loop, driven with chosen rAF timestamps and a lift that
// lands between two of them, as a phone's touch does.
function bench() {
  document.body.innerHTML = '<div class="rack-faces"></div><div class="book-shelf"></div>'
    + '<button class="rack-marker" aria-current="true" aria-label="Saturday"></button>'
  Element.prototype.scrollIntoView = () => {}
  let callback: FrameRequestCallback | undefined
  const frame = {
    document, scrollY: 0, scrollTo() {},
    performance: { now: () => 0, getEntriesByName: () => [], getEntriesByType: () => [] },
    requestAnimationFrame: (next: FrameRequestCallback) => { callback = next; return 1 },
    cancelAnimationFrame() {},
  } as unknown as Window
  const report = vi.fn()
  const stop = measure(frame, 'Swipes', 'shipping', report)
  const rack = document.querySelector('.rack-faces')!
  let at = 0
  const tick = (delta: number) => { at += delta; callback!(at) }
  const pointer = (type: string, timeStamp: number) => {
    const event = new Event(type, { bubbles: true })
    Object.defineProperty(event, 'timeStamp', { value: timeStamp })
    rack.dispatchEvent(event)
  }
  return { report, stop, tick, pointer, now: () => at }
}

afterEach(() => { document.body.innerHTML = '' })

it('judges a swipe from its lift, splitting the frame that holds the lift and settling on the judged part only', () => {
  const { report, stop, tick, pointer, now } = bench()
  tick(16)
  for (let swipe = 0; swipe < 5; swipe++) {
    pointer('pointerdown', now() + 1)
    tick(16); tick(16); tick(16)
    // The lift lands 48 ms into a 50 ms frame.
    pointer('pointerup', now() + 48)
    document.querySelector('.rack-marker')!.setAttribute('aria-label', 'Swipe ' + swipe)
    for (let i = 0; i < 20 && !report.mock.calls.length; i++) tick(i ? 16 : 50)
    tick(16); tick(16)
  }
  stop()
  const result = report.mock.calls[0]![0]
  expect(result.crossings).toHaveLength(5)
  for (const crossing of result.crossings) {
    // 2 ms after the lift, then 14 frames of 16 ms: the Rack settles at 226 ms.
    expect(crossing).toMatchObject({ frames: 15, over33: 0, longFrames: [] })
    expect(crossing.beforeLift).toMatchObject({ frames: 4, worst: 48, over33: 1 })
    expect(crossing.beforeLift.longFrames).toEqual([{ frameIndex: 4, fromStartMs: 0, durationMs: 48, frameFromLift: 0 }])
  }
  expect(result).toMatchObject({ frames: 75, over33: 0, beforeLift: { frames: 20, over33: 5 } })
})
