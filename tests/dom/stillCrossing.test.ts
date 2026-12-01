import { afterEach, expect, it, vi } from 'vitest'
import { prepareCrossing, stillCrossing } from '../../src/lib/stillCrossing'

// jsdom has no layout. Each slide reports a fixed box by position, and every
// stock image is loaded with a known size, as a phone Rack would be mid-hold.
const boxes: Record<string, [number, number, number, number]> = {
  left: [-300, 10, 246, 330], center: [40, 0, 300, 400], right: [394, 10, 246, 330], outside: [700, 10, 246, 330],
}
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
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const [left, top, width, height] = (this as HTMLElement).dataset.position
      ? boxes[(this as HTMLElement).dataset.position!]! : [0, 0, 390, 420]
    return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return this.dataset.position === 'center' ? 300 : 300 })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return 400 })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function () { reads(); return 390 })
  HTMLImageElement.prototype.decode = vi.fn(() => Promise.resolve())
}
const stocks = (faces: HTMLElement) => [...faces.querySelectorAll('.rack-still-stock')].map(layer => layer.outerHTML)

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = '' })

it('mounts the hold’s decoded stocks without reading a box, identical to measuring at the start', async () => {
  vi.useFakeTimers()
  layout()
  const measured = rack()
  const stopMeasured = stillCrossing(measured, 1, 2)
  const expected = stocks(measured)
  stopMeasured()
  expect(expected).toHaveLength(3)

  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  vi.advanceTimersByTime(1000)
  // Nothing draws during the hold; every plate is decoding.
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  expect(HTMLImageElement.prototype.decode).toHaveBeenCalledTimes(expected.join('').split('<img').length - 1)
  reads.mockClear()
  const end = stillCrossing(faces, 1, 2)
  stop()
  expect(reads).not.toHaveBeenCalled()
  expect(stocks(faces)).toEqual(expected)
  expect(faces.hasAttribute('data-still-crossing')).toBe(true)
  end()
  expect(faces.querySelector('.rack-still-stock')).toBeNull()
  expect(faces.hasAttribute('data-still-crossing')).toBe(false)
})

it('reads the push-in scale when the crossing starts, not when the hold prepared', () => {
  vi.useFakeTimers()
  layout()
  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  vi.advanceTimersByTime(1000)
  faces.querySelectorAll<HTMLElement>('.photograph-picture')[1]!.style.setProperty('--push', '1.042')
  const end = stillCrossing(faces, 1, 2)
  stop()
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
  const faces = rack()
  const stop = prepareCrossing(faces, 1, 2)
  vi.advanceTimersByTime(1000)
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
