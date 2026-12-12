import { afterEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, within } from '@testing-library/react'
import { hiddenTabRig, installMatchMedia, intersectionRig } from './rig'
import { TheDrift } from '../../src/components/TheDrift'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); delete document.documentElement.dataset.drift })

// The wall as PosterRack hangs it: the geometry's inline boxes, two photographs, five books.
function Wall({ photograph = 'wall-mon', phone = false }: { photograph?: string; phone?: boolean }) {
  // A phone wall's height is the stylesheet's, so it has no inline height (G5).
  return <section className="gallery-wall" data-size={phone ? 'phone' : undefined} style={phone ? { width: 390 } : { width: 1440, height: 792 }}>
    <div className="wall-photographs">
      <div className="wall-photograph" data-showing=""><picture className="wall-picture" data-photograph={photograph}><img alt="" /></picture></div>
      <div className="wall-photograph" style={{ opacity: 0 }}><picture className="wall-picture" data-photograph="wall-fri"><img alt="" /></picture></div>
    </div>
    <div className="wall-void" />
    <div className="wall-book" data-position="left" style={{ left: 218, top: 232, width: 248, height: 488 }}><h2 className="book-title">Left</h2></div>
    <div className="wall-book" data-position="center" style={{ left: 480, top: 148, width: 480, height: 600 }}><h2 className="book-title">Centre</h2></div>
  </section>
}

async function wallScene(make: () => { draw: ReturnType<typeof vi.fn>; release: ReturnType<typeof vi.fn> } | null, photograph?: string, phone = false) {
  // Each page visit owns a clock with a fresh time origin.
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  const io = intersectionRig(), tab = hiddenTabRig()
  installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  const { container } = render(<Wall photograph={photograph} phone={phone} />)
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
  // A live layer tells The Drift the smoke can move (finding 13: it waits for this word).
  expect(document.documentElement.dataset.smoke).toBe('live')
  const [width, height, frame] = draw.mock.lastCall!
  expect([width, height]).toEqual([1440, 792])
  expect(frame.centre).toEqual({ left: 480, top: 148, width: 480, height: 600 })
  expect(frame.lit).toBe(1)
  expect(frame.flare).toBe(0)
  expect(frame.fire).toBe(1)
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
  expect(document.documentElement.dataset.smoke).toBe('still')
  scene.end()
  // The visit's stills outlast the scene, and so does the mark.
  expect(document.documentElement.dataset.smoke).toBe('still')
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
  expect(document.documentElement.dataset.smoke).toBe('still')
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

// Finding 8 of the cold read: a wall that rested on Friday from the start began lit and faded
// out over 600 ms, so its first frames moved over the lightning. Every frame is checked here.
function frames(draw: ReturnType<typeof vi.fn>, wall: () => HTMLElement) {
  const seen: { lit: number; throb: number; at: number }[] = []
  draw.mockImplementation((_w: number, _h: number, frame: { lit: number }) => {
    seen.push({ lit: frame.lit, throb: Number(wall().style.getPropertyValue('--wall-throb')), at: performance.now() })
  })
  return seen
}

it('a wall at rest on Friday is still from its first frame', async () => {
  const draw = vi.fn()
  const seen = frames(draw, () => document.querySelector<HTMLElement>('.gallery-wall')!)
  const scene = await wallScene(() => ({ draw, release: vi.fn() }), 'wall-fri')
  act(() => vi.advanceTimersByTime(2000))
  expect(seen.length).toBeGreaterThan(30)
  expect(seen.filter(frame => frame.lit !== 0 || frame.throb !== 0)).toEqual([])
  scene.end()
})

it('fades the layer only while dissolving into Friday, and stills it at once on a step to Friday', async () => {
  const draw = vi.fn()
  const seen = frames(draw, () => document.querySelector<HTMLElement>('.gallery-wall')!)
  const scene = await wallScene(() => ({ draw, release: vi.fn() }))
  act(() => vi.advanceTimersByTime(1500))
  expect(seen.at(-1)!.lit).toBe(1)
  const [monday, friday] = [...scene.wall.querySelectorAll<HTMLElement>('.wall-photograph')]
  // A crossing into Friday: both photographs show, and the layer fades over 600 ms.
  act(() => {
    scene.wall.setAttribute('data-crossing', 'auto')
    scene.wall.style.setProperty('--cross-progress', '0.1')
    friday!.setAttribute('data-showing', '')
  })
  const from = seen.length
  act(() => vi.advanceTimersByTime(300))
  const fading = seen.slice(from).map(frame => frame.lit)
  expect(fading[0]).toBeGreaterThan(.8)
  expect(fading.at(-1)).toBeGreaterThan(0)
  expect(fading.at(-1)).toBeLessThan(fading[0]!)
  act(() => vi.advanceTimersByTime(400))
  expect(seen.at(-1)!.lit).toBe(0)
  // The crossing ends on Friday, then leaves it: the layer comes back over 600 ms.
  act(() => {
    scene.wall.removeAttribute('data-crossing')
    scene.wall.style.removeProperty('--cross-progress')
    friday!.removeAttribute('data-showing')
  })
  act(() => vi.advanceTimersByTime(1000))
  expect(seen.at(-1)!.lit).toBe(1)
  // A step straight to Friday, with no dissolve, stills the layer on the next frame.
  act(() => {
    monday!.querySelector('picture')!.setAttribute('data-photograph', 'wall-fri')
  })
  const step = seen.length
  act(() => vi.advanceTimersByTime(100))
  expect(seen.slice(step).map(frame => frame.lit).every(lit => lit === 0)).toBe(true)
  expect(seen.slice(step).every(frame => frame.throb === 0)).toBe(true)
  scene.end()
})

// Ruling 4 of 10 Dec 2026: once the smoke is off for the visit, The Drift must not look live.
const drift = (view: { container: HTMLElement }) => ({
  plate: view.container.querySelector('.the-drift')!,
  reason: view.container.querySelector('.drift-reason'),
  radios: within(view.container).getAllByRole('radio') as HTMLButtonElement[],
})
function expectStilled(view: { container: HTMLElement }, line: string) {
  const { plate, reason, radios } = drift(view)
  expect(plate.hasAttribute('data-still')).toBe(true)
  expect(reason!.textContent).toBe(line)
  for (const radio of radios) {
    expect(radio.getAttribute('aria-disabled')).toBe('true')
    expect(radio.getAttribute('aria-checked')).toBe('false')
    expect(radio.getAttribute('aria-describedby')).toBe(reason!.id)
    expect(radio.querySelector('svg')).toBeNull()
  }
  // The saved setting keeps the group's one Tab stop.
  expect(radios.map(radio => radio.tabIndex)).toEqual([-1, -1, 0])
}
function expectPaceKept(view: { container: HTMLElement }) {
  const { radios } = drift(view)
  // Neither a click nor a key chooses, and a saved pace never restarts stilled smoke.
  fireEvent.click(radios[0]!)
  fireEvent.keyDown(radios[2]!, { key: 'ArrowRight' })
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
  expect(document.documentElement.dataset.drift).toBe('rush')
}
const OFF = 'Still: the smoke is off on this screen'

it('with WebGL refused, The Drift turns stilled and says the smoke is off on this screen, keeping the saved pace', async () => {
  localStorage.setItem('kickoff-drift', 'rush')
  document.documentElement.dataset.drift = 'rush'
  const make = vi.fn(() => null)
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  const io = intersectionRig(), tab = hiddenTabRig()
  installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  // The Drift sits in the band, outside the scene's root, as FixturesPage portals it.
  const view = render(<TheDrift motion="on" />)
  expect(drift(view).plate.hasAttribute('data-still')).toBe(false)
  expect(drift(view).radios.map(radio => radio.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true'])
  const { container } = render(<Wall />)
  const stop = startPoster(container, vi.fn() as never, new Set<string>() as never, false, make as never)
  io.set(container.firstElementChild!, true)
  await act(async () => {})
  expect(make).toHaveBeenCalledOnce()
  expect(container.querySelector('canvas')).toBeNull()
  expectStilled(view, OFF)
  expectPaceKept(view)
  // The reader's own setting is named while it also stills the smoke; Start motion brings
  // back the screen's reason, not the smoke.
  view.rerender(<TheDrift motion="off" />)
  expectStilled(view, 'Still: motion is stopped')
  view.rerender(<TheDrift motion="on" />)
  expectStilled(view, OFF)
  // Mounted after the refusal, it opens stilled: the mark lasts the visit.
  view.unmount()
  const later = render(<TheDrift motion="on" />)
  expectStilled(later, OFF)
  expect(make).toHaveBeenCalledOnce()
  stop(); tab.restore(); io.restore()
})

it('once the frame governor stills the wall\'s layer mid-visit, The Drift turns stilled then, keeping the saved pace', async () => {
  localStorage.setItem('kickoff-drift', 'rush')
  document.documentElement.dataset.drift = 'rush'
  const draw = vi.fn(), release = vi.fn()
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  // Every frame takes 34 ms: over the 17.5 ms budget through the governor's first second.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(performance.now()), 34))
  const io = intersectionRig(), tab = hiddenTabRig()
  installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  const view = render(<TheDrift motion="on" />)
  const { container } = render(<Wall />)
  const stills = new Set<string>()
  const stop = startPoster(container, vi.fn() as never, stills as never, false, (() => ({ draw, release })) as never)
  io.set(container.firstElementChild!, true)
  // Inside the governor's first second the layer draws and The Drift is live.
  act(() => vi.advanceTimersByTime(600))
  await act(async () => {})
  expect(draw).toHaveBeenCalled()
  expect(container.querySelector('canvas.wall-layer')).not.toBeNull()
  expect(drift(view).plate.hasAttribute('data-still')).toBe(false)
  expect(drift(view).reason).toBeNull()
  expect(drift(view).radios.map(radio => radio.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true'])
  // The second ends over budget: the governor stills the layer, and The Drift with it.
  act(() => vi.advanceTimersByTime(700))
  await act(async () => {})
  expect(stills.has('wall')).toBe(true)
  expect(container.querySelector('canvas')).toBeNull()
  expectStilled(view, OFF)
  expectPaceKept(view)
  // The layer does not come back for the rest of the visit, whatever The Drift is shown.
  const draws = draw.mock.calls.length
  act(() => vi.advanceTimersByTime(2000))
  expect(draw.mock.calls.length).toBe(draws)
  expect(container.querySelector('canvas')).toBeNull()
  expectStilled(view, OFF)
  stop(); tab.restore(); io.restore()
})

it('on a phone keeps the smoke and the rift, with no rim fire, no push-in and no throb (G7-3)', async () => {
  const draw = vi.fn(), release = vi.fn()
  const scene = await wallScene(() => ({ draw, release }), 'wall-mon', true)
  act(() => vi.advanceTimersByTime(1500))
  expect(scene.wall.querySelector('canvas.wall-layer')).not.toBeNull()
  expect(document.documentElement.dataset.smoke).toBe('live')
  const [width, , frame] = draw.mock.lastCall!
  expect(width).toBe(390)
  expect(frame.fire).toBe(0)
  expect(frame.lit).toBe(1)
  expect(scene.wall.style.getPropertyValue('--wall-push')).toBe('')
  expect(scene.wall.style.getPropertyValue('--wall-throb')).toBe('')
  scene.end()
  expect(release).toHaveBeenCalledOnce()
})
