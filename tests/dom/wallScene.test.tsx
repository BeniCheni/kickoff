import { afterEach, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { hiddenTabRig, installMatchMedia, intersectionRig } from './rig'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); delete document.documentElement.dataset.drift })

// The wall as PosterRack hangs it: the geometry's inline boxes, two photographs, five books.
function Wall({ photograph = 'wall-mon' }: { photograph?: string }) {
  return <section className="gallery-wall" style={{ width: 1440, height: 792 }}>
    <div className="wall-photographs">
      <div className="wall-photograph" data-showing=""><picture className="wall-picture" data-photograph={photograph}><img alt="" /></picture></div>
      <div className="wall-photograph" style={{ opacity: 0 }}><picture className="wall-picture" data-photograph="wall-fri"><img alt="" /></picture></div>
    </div>
    <div className="wall-void" />
    <div className="wall-book" data-position="left" style={{ left: 218, top: 232, width: 248, height: 488 }}><h2 className="book-title">Left</h2></div>
    <div className="wall-book" data-position="center" style={{ left: 480, top: 148, width: 480, height: 600 }}><h2 className="book-title">Centre</h2></div>
  </section>
}

async function wallScene(make: () => { draw: ReturnType<typeof vi.fn>; release: ReturnType<typeof vi.fn> } | null, photograph?: string) {
  // Each page visit owns a clock with a fresh time origin.
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  const io = intersectionRig(), tab = hiddenTabRig()
  installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  const { container } = render(<Wall photograph={photograph} />)
  const wall = container.firstElementChild as HTMLElement
  const rack = vi.fn(() => ({ draw: vi.fn(), release: vi.fn() }))
  const stills = new Set<string>()
  const stop = startPoster(container, rack, stills as never, false, make as never)
  io.set(wall, true)
  return { wall, rack, stills, end() { stop(); tab.restore(); io.restore() } }
}

it('draws the wall layer under every book, with the push-in and the throb on the same playhead', async () => {
  const draw = vi.fn(), release = vi.fn()
  const scene = await wallScene(() => ({ draw, release }))
  act(() => vi.advanceTimersByTime(1500))
  const canvas = scene.wall.querySelector('canvas')!
  expect(canvas.className).toBe('wall-layer')
  expect(canvas.getAttribute('aria-hidden')).toBe('true')
  // Before the first book in the wall's order, so it paints under all of them: fire and
  // smoke are never over a title, a date or a kick-off time.
  expect(canvas.nextElementSibling).toBe(scene.wall.querySelector('.wall-book'))
  expect(scene.wall.querySelector('.wall-book canvas')).toBeNull()
  expect(scene.rack).not.toHaveBeenCalled()
  const [width, height, frame] = draw.mock.lastCall!
  expect([width, height]).toEqual([1440, 792])
  expect(frame.centre).toEqual({ left: 480, top: 148, width: 480, height: 600 })
  expect(frame.lit).toBe(1)
  expect(frame.flare).toBe(0)
  expect(Number(scene.wall.style.getPropertyValue('--wall-push'))).toBeGreaterThan(1)
  expect(Number(scene.wall.style.getPropertyValue('--wall-push'))).toBeLessThanOrEqual(1.05)
  expect(Number(scene.wall.style.getPropertyValue('--wall-throb'))).toBeGreaterThan(0)
  scene.end()
  expect(release).toHaveBeenCalledOnce()
  expect(scene.wall.querySelector('canvas')).toBeNull()
  expect(scene.wall.style.getPropertyValue('--wall-push')).toBe('')
  expect(scene.wall.style.getPropertyValue('--wall-throb')).toBe('')
})

it('a refused WebGL leaves the photograph and the scrim, with no layer and no push', async () => {
  const scene = await wallScene(() => null)
  act(() => vi.advanceTimersByTime(500))
  expect(scene.wall.querySelector('canvas')).toBeNull()
  expect(scene.wall.querySelectorAll('.wall-photograph picture')).toHaveLength(2)
  expect(scene.wall.style.getPropertyValue('--wall-push')).toBe('')
  expect(scene.stills.has('all')).toBe(true)
  scene.end()
})

it('the frame governor stills the wall as it stills the Rack', async () => {
  const draw = vi.fn(), release = vi.fn()
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  // Every frame takes 34 ms: over the 17.5 ms budget through the governor's first second.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(performance.now()), 34))
  const io = intersectionRig()
  installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  const { container } = render(<Wall />)
  const wall = container.firstElementChild as HTMLElement
  const stills = new Set<string>()
  const stop = startPoster(container, vi.fn() as never, stills as never, false, (() => ({ draw, release })) as never)
  io.set(wall, true)
  act(() => vi.advanceTimersByTime(1300))
  expect(stills.has('wall')).toBe(true)
  expect(release).toHaveBeenCalledOnce()
  expect(wall.querySelector('canvas')).toBeNull()
  expect(wall.style.getPropertyValue('--wall-push')).toBe('')
  stop(); io.restore()
})

it('moves the smoke at The Drift\'s pace: 4, 7 and 12 a second', async () => {
  const rates: Record<string, number> = {}
  for (const pace of ['creep', 'roll', 'rush', undefined] as const) {
    const draw = vi.fn()
    if (pace) document.documentElement.dataset.drift = pace
    else delete document.documentElement.dataset.drift
    const scene = await wallScene(() => ({ draw, release: vi.fn() }))
    act(() => vi.advanceTimersByTime(600))
    const a = draw.mock.lastCall![2]
    act(() => vi.advanceTimersByTime(400))
    const b = draw.mock.lastCall![2]
    rates[pace ?? 'unset'] = (b.drift - a.drift) / (b.time - a.time)
    scene.end()
  }
  expect(rates.creep).toBeCloseTo(4, 5)
  expect(rates.roll).toBeCloseTo(7, 5)
  expect(rates.rush).toBeCloseTo(12, 5)
  expect(rates.unset).toBeCloseTo(7, 5)
})

it('fades the layer out, and holds the throb at nothing, while Friday\'s lightning is on the wall', async () => {
  const draw = vi.fn()
  const scene = await wallScene(() => ({ draw, release: vi.fn() }), 'wall-fri')
  act(() => vi.advanceTimersByTime(2000))
  expect(draw.mock.lastCall![2].lit).toBe(0)
  expect(Number(scene.wall.style.getPropertyValue('--wall-throb'))).toBe(0)
  scene.end()
})
