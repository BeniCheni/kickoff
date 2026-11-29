import { afterEach, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { hiddenTabRig, installMatchMedia, intersectionRig } from './rig'
import { startPoster } from '../../src/lib/posterScene'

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
