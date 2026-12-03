import { afterEach, expect, it, vi } from 'vitest'
import { prepareCrossing, stillCrossing } from '../../src/lib/stillCrossing'

// jsdom has no layout. Each slide reports a fixed box by position, and every
// stock image is loaded with a known size, as a phone Rack would be mid-hold.
const wide: Record<string, [number, number, number, number]> = {
  left: [-300, 10, 246, 330], center: [40, 0, 300, 400], right: [394, 10, 246, 330], outside: [700, 10, 246, 330],
}
// The same Rack 60 px narrower, as after a rotation or a split view.
const narrow: Record<string, [number, number, number, number]> = {
  left: [-260, 8, 214, 288], center: [30, 0, 270, 360], right: [334, 8, 214, 288], outside: [600, 8, 214, 288],
}
// The same Rack width with the left neighbour 10 px further out, as when the
// Rack's query container widens from 900 to 920 px (shell.css, --neighbour-offset).
const shifted: Record<string, [number, number, number, number]> = { ...wide, left: [-310, 10, 246, 330] }
// A containing block of 900.52 px, then 901.48 px: every rounded size holds, the fractions move.
const fraction: Record<string, [number, number, number, number]> = { ...wide, right: [394.2, 10, 246, 330] }
const fractionMoved: Record<string, [number, number, number, number]> = { ...wide, right: [395.16, 10, 246, 330] }
// The same Rack width with a narrower centred slide.
const slim: Record<string, [number, number, number, number]> = { ...wide, center: [70, 0, 240, 320] }
let boxes = wide, rackWidth = 390
const photographs = ['sat', 'europa', 'sun', 'register', 'mon']

function rack() {
  const faces = document.createElement('div')
  faces.className = 'rack-faces'
  faces.setAttribute('data-art-capable', '')
  photographs.forEach((photograph, i) => {
    const slide = document.createElement('div')
    slide.className = 'rack-slide'
    slide.dataset.position = i === 0 ? 'left' : i === 1 ? 'center' : i === 2 ? 'right' : 'outside'
    const picture = document.createElement('picture')
    picture.className = 'photograph-picture'
    picture.dataset.photograph = photograph
    const img = document.createElement('img')
    Object.defineProperties(img, {
      naturalWidth: { value: 1170 }, naturalHeight: { value: 1560 },
      currentSrc: { value: 'http://kickoff.test/photographs/' + photograph + '-1170.avif' }, complete: { value: true },
    })
    picture.append(img)
    slide.append(picture)
    faces.append(slide)
  })
  document.body.append(faces)
  return faces
}

const reads = vi.fn()
function layout() {
  boxes = wide
  rackWidth = 390
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const [left, top, width, height] = (this as HTMLElement).dataset.position
      ? boxes[(this as HTMLElement).dataset.position!]! : [0, 0, 390, 420]
    return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function () { reads(); return boxes.center![2] })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () { reads(); return boxes.center![3] })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function () { reads(); return rackWidth })
  HTMLImageElement.prototype.decode = vi.fn(() => Promise.resolve())
}
const stocks = (faces: HTMLElement) => [...faces.querySelectorAll('.rack-still-stock')].map(layer => layer.outerHTML)

// jsdom has no ResizeObserver. This one delivers when told, as a browser does
// after layout and before paint: every new target first, then any that changed.
function observers({ borderBoxSize = true } = {}) {
  const live = new Set<{ callback: ResizeObserverCallback; targets: Map<Element, string> }>()
  const sizeOf = (target: Element) => {
    // A frame's border box is its untransformed size, as offsetWidth reads it.
    return (target as HTMLElement).dataset.position ? [boxes.center![2], boxes.center![3]] : [rackWidth, 420]
  }
  vi.stubGlobal('ResizeObserver', class {
    record = { callback: (() => {}) as ResizeObserverCallback, targets: new Map<Element, string>() }
    constructor(callback: ResizeObserverCallback) { this.record.callback = callback; live.add(this.record) }
    observe(target: Element) { this.record.targets.set(target, '') }
    unobserve(target: Element) { this.record.targets.delete(target) }
    disconnect() { live.delete(this.record) }
  })
  return function deliver() {
    for (const record of [...live]) {
      const entries = [...record.targets].flatMap(([target, last]) => {
        const [inlineSize, blockSize] = sizeOf(target)
        if (last === inlineSize + 'x' + blockSize) return []
        record.targets.set(target, inlineSize + 'x' + blockSize)
        return [{ target, ...(borderBoxSize && { borderBoxSize: [{ inlineSize, blockSize }] }) } as unknown as ResizeObserverEntry]
      })
      if (entries.length && live.has(record)) record.callback(entries, {} as ResizeObserver)
    }
  }
}
const boxReads = () => vi.mocked(Element.prototype.getBoundingClientRect).mock.calls.length
// Offset reads, from the same spies the zero-read checks count.
const getterReads = (...keys: ('offsetWidth' | 'offsetHeight' | 'clientWidth')[]) => keys
  .reduce((sum, key) => sum + (Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)!.get as unknown as { mock: { calls: unknown[] } }).mock.calls.length, 0)
const offsetReads = () => getterReads('offsetWidth', 'offsetHeight')
const widthReads = () => getterReads('clientWidth')

/** A hold that prepares the pair 1 to 2 with a working observer, as a phone's Rack would. */
function hold(faces: HTMLElement, deliver: () => void) {
  const stop = prepareCrossing(faces, 1, 2)
  deliver()
  vi.advanceTimersByTime(1000)
  return stop
}
/** The first layout after a prepared start: the Rack's width, then its box and the three frames' boxes, and no offset. */
function expectFirstLayoutReads(deliver: () => void) {
  const [width, box, offset] = [widthReads(), boxReads(), offsetReads()]
  deliver()
  expect(widthReads() - width).toBe(1)
  expect(boxReads() - box).toBe(4)
  expect(offsetReads() - offset).toBe(0)
}

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = '' })

it('mounts the hold’s decoded stocks without reading a box, identical to measuring at the start', async () => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)

  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  deliver()
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  vi.advanceTimersByTime(1000)
  // Nothing draws during the hold; every plate is decoding.
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  expect(HTMLImageElement.prototype.decode).toHaveBeenCalledTimes(expected.join('').split('<img').length - 1)
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).not.toHaveBeenCalled()
  // After layout, the observer reads the Rack's width, as the base did, and the boxes that place the stocks.
  expectFirstLayoutReads(deliver)
  expect(stocks(faces)).toEqual(expected)
  expect(faces.hasAttribute('data-still-crossing')).toBe(true)
  end()
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  expect(faces.hasAttribute('data-still-crossing')).toBe(false)
})

it('reads the push-in scale when the crossing starts, not when the hold prepared', () => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  const faces = rack()
  const stop = hold(faces, deliver)
  faces.querySelectorAll<HTMLElement>('.photograph-picture')[1]!.style.setProperty('--push', '1.042')
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  // The hold's stocks, not a measured start.
  expect(reads).not.toHaveBeenCalled()
  deliver()
  const centre = faces.querySelectorAll('.rack-still-stock')[1]!
  expect((centre.querySelector('img') as HTMLImageElement).style.transform).toBe('scale(1.042)')
  end()
})

it.each([
  ['a resize during the hold', (faces: HTMLElement) => { void faces; window.dispatchEvent(new Event('resize')) }, [1, 2]],
  ['a slide that changes place', (faces: HTMLElement) => { faces.children[3]!.setAttribute('data-position', 'right') }, [1, 2]],
  ['a crossing to another book', () => {}, [1, 3]],
] as const)('measures at the start as before after %s', async (_, change, [from, to]) => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  // The same hold without the change is usable: its start reads nothing.
  const control = rack()
  const stopControl = hold(control, deliver)
  reads.mockClear()
  const endControl = stillCrossing(control, 1, 2)
  stopControl()
  expect(reads).not.toHaveBeenCalled()
  endControl()
  control.remove()
  const faces = rack()
  const stop = hold(faces, deliver)
  change(faces)
  await Promise.resolve()
  // The retry after a change waits one task; the crossing starts before it.
  reads.mockClear()
  const end = stillCrossing(faces, from, to)
  stop()
  expect(reads).toHaveBeenCalled()
  expect(faces.querySelectorAll('.rack-still-stock')).toHaveLength(3)
  end()
})

it('prepares nothing until the Rack may draw, and nothing after its cleanup', () => {
  vi.useFakeTimers()
  layout()
  const faces = rack()
  faces.removeAttribute('data-art-capable')
  const stop = prepareCrossing(faces, 1, 2)
  vi.advanceTimersByTime(1000)
  expect(HTMLImageElement.prototype.decode).not.toHaveBeenCalled()
  stop()
  faces.setAttribute('data-art-capable', '')
  vi.advanceTimersByTime(1000)
  expect(HTMLImageElement.prototype.decode).not.toHaveBeenCalled()
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  expect(reads).toHaveBeenCalled()
  end()
})

it('keeps the hold’s stocks through the first layout when nothing moved, reading boxes only after layout', () => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  const faces = rack()
  const stop = hold(faces, deliver)
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).not.toHaveBeenCalled()
  expectFirstLayoutReads(deliver)
  expect(stocks(faces)).toEqual(expected)
  end()
})

it.each([
  ['a query container that widens moves the left neighbour 10 px', wide, shifted],
  ['a containing block of 900.52 then 901.48 px moves the right neighbour by a fraction', fraction, fractionMoved],
] as const)('remeasures at the first layout when %s, at the same Rack width and sizes', (_, before, after) => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  boxes = before
  const faces = rack()
  const stop = hold(faces, deliver)
  boxes = after
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).not.toHaveBeenCalled()
  deliver()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)
  expect(stocks(faces)).toEqual(expected)
  end()
})

it('leaves a window resize before the first observer delivery to that delivery, which catches a frame moved since', () => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  const faces = rack()
  const stop = hold(faces, deliver)
  const end = stillCrossing(faces, 1, 2)
  stop()
  // The window event arrives while the layout still matches the hold's.
  window.dispatchEvent(new Event('resize'))
  // A responsive frame then widens the query container: the left neighbour
  // moves 10 px, the Rack keeps its width, and only then does the observer run.
  boxes = shifted
  deliver()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)
  expect(stocks(faces)).toEqual(expected)
  // The observer's delivery set the baseline: a later change of width still drops the stocks.
  rackWidth = 330
  boxes = narrow
  window.dispatchEvent(new Event('resize'))
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  end()
})

it('remeasures at the first layout after a resize in the same task as the start, and keeps the stocks', () => {
  vi.useFakeTimers()
  layout()
  const deliver = observers()
  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  deliver()
  vi.advanceTimersByTime(1000)
  // The Rack narrows and the crossing starts in one task, before any observer runs.
  boxes = narrow
  rackWidth = 330
  const end = stillCrossing(faces, 1, 2)
  stop()
  deliver()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)
  expect(stocks(faces)).toEqual(expected)
  // That width is now the crossing's own: a later resize still drops the stocks.
  rackWidth = 390
  boxes = wide
  deliver()
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  end()
})

it('mounts the hold’s stocks when their decodes fail, as undecoded plates mounted before', async () => {
  vi.useFakeTimers()
  layout()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  HTMLImageElement.prototype.decode = vi.fn(() => Promise.reject(new DOMException('decode failed', 'EncodingError')))
  const deliver = observers()
  const faces = rack()
  const stop = hold(faces, deliver)
  await vi.runAllTimersAsync()
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).not.toHaveBeenCalled()
  expectFirstLayoutReads(deliver)
  expect(stocks(faces)).toEqual(expected)
  end()
})

it('measures at the start without a ResizeObserver, so a Rack narrowed since the hold is not drawn stale', () => {
  vi.useFakeTimers()
  layout()
  vi.stubGlobal('ResizeObserver', undefined)
  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  vi.advanceTimersByTime(1000)
  boxes = narrow
  rackWidth = 330
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).toHaveBeenCalled()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)
  expect(stocks(faces)).toEqual(expected)
  // Its start width is the baseline: a later resize drops the stocks.
  rackWidth = 390
  window.dispatchEvent(new Event('resize'))
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  end()
})

it.each([
  ['a window resize before the observer runs', true, true],
  ['observer entries without borderBoxSize', false, false],
] as const)('remeasures a slide narrowed under a Rack of the same width, after %s', (_, borderBoxSize, windowFirst) => {
  vi.useFakeTimers()
  layout()
  const deliver = observers({ borderBoxSize })
  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  deliver()
  vi.advanceTimersByTime(1000)
  boxes = slim
  const end = stillCrossing(faces, 1, 2)
  stop()
  if (windowFirst) window.dispatchEvent(new Event('resize'))
  deliver()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)
  expect(stocks(faces)).toEqual(expected)
  end()
})
