import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { hiddenTabRig, installMatchMedia, intersectionRig } from './rig'
import { getPhotograph } from '../../src/lib/photographs'
import { startPoster } from '../../src/lib/posterScene'
import { HOLD } from '../../src/lib/rackRotation'

afterEach(()=>{ vi.useRealTimers(); vi.unstubAllGlobals() })
it('owns a context only while eligible, releases it on exit, and holds the still after loss', () => {
  vi.useFakeTimers()
  const io = intersectionRig(), tab = hiddenTabRig(), media = installMatchMedia({reducedMotion:true})
  const {container} = render(<div className="part-plate"><picture className="photograph-picture" /></div>)
  const plate = container.firstElementChild!
  const release = vi.fn(), draw = vi.fn()
  const make = vi.fn(()=>({release,draw}))
  const end = startPoster(container,make,new Set(),true)
  document.documentElement.dataset.motion='off'
  io.set(plate,true)
  expect(make).not.toHaveBeenCalled()
  document.documentElement.dataset.motion='on'
  io.set(plate,true)
  expect(make).not.toHaveBeenCalled()
  media.setReducedMotion(false)
  expect(make).toHaveBeenCalledTimes(1)
  act(()=>vi.advanceTimersByTime(32))
  expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  tab.set(true)
  expect(container.querySelector('canvas')).toBeNull()
  expect(release).toHaveBeenCalledTimes(1)
  io.set(plate,false); tab.set(false)
  expect(make).toHaveBeenCalledTimes(1)
  io.set(plate,true)
  act(()=>vi.advanceTimersByTime(32))
  io.set(plate,false)
  expect(release).toHaveBeenCalledTimes(2)
  io.set(plate,true)
  act(()=>vi.advanceTimersByTime(32))
  container.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost'))
  expect(container.querySelector('canvas')).toBeNull()
  io.set(plate,false); io.set(plate,true)
  expect(make).toHaveBeenCalledTimes(3)
  end(); tab.restore(); io.restore()
})

it('retains the photograph if the browser refuses the context', () => {
  const io = intersectionRig()
  const {container} = render(<div className="quiet-art"><picture /></div>)
  document.documentElement.dataset.motion='on'
  const make = vi.fn(()=>null), end = startPoster(container,make,new Set(),true)
  io.set(container.firstElementChild!,true)
  expect(make).toHaveBeenCalledOnce()
  expect(container.querySelector('picture')).toBeTruthy()
  expect(container.querySelector('canvas')).toBeNull()
  end(); io.restore()
})

it('caps five visible regions at four, then releases a slot to the next region', () => {
  vi.useFakeTimers()
  const io = intersectionRig()
  const {container} = render(<>{[0,1,2,3,4].map(key =>
    <div className="part-plate" key={key}><picture className="photograph-picture" /></div>)}</>)
  document.documentElement.dataset.motion = 'on'
  const release = vi.fn()
  const make = vi.fn(() => ({draw:vi.fn(),release}))
  const stop = startPoster(container, make, new Set(), true)
  const plates = [...container.children]
  for (const plate of plates) io.set(plate,true)
  expect(make).toHaveBeenCalledTimes(4)
  io.set(plates[0]!,false)
  expect(release).toHaveBeenCalledTimes(1)
  expect(make).toHaveBeenCalledTimes(5)
  stop()
  expect(release).toHaveBeenCalledTimes(5)
  io.restore()
})

it('keeps an over-budget surface at its still across re-entry for this visit', () => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (callback:FrameRequestCallback) =>
    window.setTimeout(() => callback(performance.now()),34))
  const io = intersectionRig()
  const {container} = render(<div className="part-plate"><picture className="photograph-picture" /></div>)
  document.documentElement.dataset.motion = 'on'
  const release = vi.fn(), make = vi.fn(() => ({draw:vi.fn(),release}))
  const visit = new Set<string>()
  const stop = startPoster(container, make, visit, true)
  const plate = container.firstElementChild!
  io.set(plate,true)
  act(()=>vi.advanceTimersByTime(1200))
  expect(visit.has('part')).toBe(true)
  expect(release).toHaveBeenCalledOnce()
  expect(container.querySelector('canvas')).toBeNull()
  io.set(plate,false)
  io.set(plate,true)
  expect(make).toHaveBeenCalledOnce()
  stop()
  io.restore()
})

async function rackScene(slot: 'sat' | 'fri' | 'midweek' = 'sat') {
  // Each page visit owns a clock and scheduler with a fresh time origin.
  vi.resetModules()
  const { startPoster } = await import('../../src/lib/posterScene')
  vi.useFakeTimers()
  const io = intersectionRig()
  const tab = hiddenTabRig()
  const media = installMatchMedia()
  document.documentElement.dataset.motion = 'on'
  const { container } = render(<>
    <div className="rack-faces">{([slot, 'sun'] as const).map((name, i) =>
      <div key={i} className="rack-slide" data-position={i === 0 ? 'center' : 'right'}>
        <div className="book-cover">
          <picture className="photograph-picture" data-photograph={getPhotograph(name)!.name} />
          <h2 className="book-title">Cover</h2>
        </div>
      </div>)}</div>
    <div className="fixture-poster" />
  </>)
  const rack = container.firstElementChild as HTMLElement
  const draw = vi.fn(), release = vi.fn(), make = vi.fn(() => ({ draw, release }))
  const stop = startPoster(container, make, new Set(), false)
  io.set(rack, true)
  onTestFinished(() => { stop(); tab.restore(); io.restore() })
  return { container, rack, tab, io, media, draw, make }
}

const advanceFrames = (ms: number) => act(() => vi.advanceTimersByTime(ms))

it('mounts one hidden decorative canvas on the visible centre cover', async () => {
  const { rack, make } = await rackScene()
  advanceFrames(16)
  expect(make).toHaveBeenCalledOnce()
  expect(rack.querySelector('[data-position="center"] canvas[aria-hidden="true"]')).toBeTruthy()
  expect(rack.querySelector('[data-position="right"] canvas')).toBeNull()
})

it('leaves the fri lightning photograph still', async () => {
  const { rack, make } = await rackScene('fri')
  advanceFrames(3000)
  expect(rack.querySelector('picture')?.dataset.photograph).toBe('fri')
  expect(make).not.toHaveBeenCalled()
  expect(rack.querySelector('canvas, [data-foil], [style*="--push"]')).toBeNull()
})

it('gives The Night Between its own plate, not Friday\'s lightning, and never pushes it (gallery PR 3)', async () => {
  const { rack, make } = await rackScene('midweek')
  advanceFrames(1200)
  expect(rack.querySelector('picture')?.dataset.photograph).toBe('midweek')
  expect(make).toHaveBeenCalledOnce()
  // No row of it is certified to move (photographicMotion), so it is not pushed either.
  expect(rack.querySelector('[style*="--push"]')).toBeNull()
})

it('pauses the shipping painter and retains its context through a static crossing', async () => {
  const { rack, draw, make } = await rackScene()
  advanceFrames(1200)
  const canvas = rack.querySelector('canvas')
  expect(canvas).toBeTruthy()
  draw.mockClear()
  rack.dataset.crossing = 'auto'
  advanceFrames(1800)
  expect(draw).not.toHaveBeenCalled()
  expect(rack.querySelector('canvas')).toBe(canvas)
  delete rack.dataset.crossing
  advanceFrames(16)
  expect(draw).toHaveBeenCalledOnce()
  expect(make).toHaveBeenCalledOnce()
})

it('marks the Rack art-capable only after an eligible first second', async () => {
  const { rack, io } = await rackScene()
  advanceFrames(1000)
  expect(rack.hasAttribute('data-art-capable')).toBe(false)
  advanceFrames(32)
  expect(rack.hasAttribute('data-art-capable')).toBe(true)
  io.set(rack, false)
  expect(rack.hasAttribute('data-art-capable')).toBe(false)
})

it('admits a dark-theme mouse torch only after qualification and clears it on hide', async () => {
  const { container, tab } = await rackScene()
  const row = container.querySelector<HTMLElement>('.fixture-poster')!
  const point = (pointerType: string) => fireEvent.pointerMove(row, { pointerType, clientX: 9, clientY: 13 })
  document.documentElement.dataset.theme = 'dark'
  point('mouse')
  expect(row.hasAttribute('data-torch')).toBe(false)
  advanceFrames(1050)
  point('touch')
  expect(row.hasAttribute('data-torch')).toBe(false)
  document.documentElement.dataset.theme = 'light'
  point('mouse')
  expect(row.hasAttribute('data-torch')).toBe(false)
  document.documentElement.dataset.theme = 'dark'
  point('mouse')
  expect(row.style.getPropertyValue('--torch-x')).toBe('9px')
  expect(row.hasAttribute('data-torch')).toBe(true)
  tab.set(true)
  expect(row.hasAttribute('data-torch')).toBe(false)
})

it('runs one foil sweep per cover across a tab return and scroll re-entry', async () => {
  const { rack, tab, io } = await rackScene()
  advanceFrames(1800)
  expect(rack.querySelector('[data-foil]')).toBeTruthy()
  advanceFrames(5200)
  expect(rack.querySelector('[data-foil]')).toBeNull()
  tab.set(true); tab.set(false)
  advanceFrames(1800)
  expect(rack.querySelector('[data-foil]')).toBeNull()
  io.set(rack, false); io.set(rack, true)
  advanceFrames(1800)
  expect(rack.querySelector('[data-foil]')).toBeNull()
  const slides = rack.querySelectorAll<HTMLElement>('.rack-slide')
  slides[0]!.dataset.position = 'left'
  slides[1]!.dataset.position = 'center'
  advanceFrames(1800)
  expect(slides[1]!.querySelector('[data-foil]')).toBeTruthy()
})

it('starts each eligible photograph at unity and spends only its own hold on the push', async () => {
  const { rack } = await rackScene()
  const slides = rack.querySelectorAll<HTMLElement>('.rack-slide')
  for (const slide of slides) {
    advanceFrames(16)
    const scale = () => Number(slide.querySelector('picture')!.style.getPropertyValue('--push'))
    expect(scale()).toBe(1)
    // Half the 5 s hold, in whole 16 ms frames, then the rest of it.
    advanceFrames(HOLD / 2 - 4)
    expect(scale()).toBeCloseTo(1.025, 4)
    advanceFrames(HOLD / 2 + 20)
    expect(scale()).toBe(1.05)
    slides[0]!.dataset.position = 'left'
    slides[1]!.dataset.position = 'center'
  }
})
