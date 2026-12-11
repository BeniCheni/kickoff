import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

const page = <FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />
const face = (scope: ParentNode, tree: 'rack-slide' | 'wall-book', date: string) =>
  scope.querySelector<HTMLButtonElement>(`.${tree}[data-date="${date}"] .rack-face-hit`)
const resize = (width: number) => act(() => {
  undo.push(wideWindow(width, 900))
  fireEvent(window, new Event('resize'))
})
/** Animation frames held until the test runs them, as a browser runs them before it paints. */
function holdFrames() {
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  undo.push(() => vi.unstubAllGlobals())
  return () => act(() => { for (const frame of frames.splice(0)) frame(performance.now()) })
}

/**
 * Finding 14 of the cold read: the server renders the Rack, hydration hangs the wall in its
 * place, and a reader who had already focused the Rack's centre face was left on BODY.
 */
it('keeps focus on the same book when hydration hangs the wall over the server\'s Rack', () => {
  undo.push(wideWindow(1440, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const host = document.createElement('div')
  host.innerHTML = renderToString(page)
  document.body.append(host)
  let root: Root | undefined
  undo.push(() => { act(() => root?.unmount()); host.remove() })
  // The server's Rack, before scripts: the reader tabs to its centre face.
  expect(host.querySelector('.gallery-wall')).toBeNull()
  const served = host.querySelector<HTMLButtonElement>('.rack-slide[data-position="center"] .rack-face-hit')!
  const date = served.closest<HTMLElement>('[data-date]')!.dataset.date!
  served.focus()
  expect(document.activeElement).toBe(served)
  const recoverable: unknown[] = []
  act(() => { root = hydrateRoot(host, page, { onRecoverableError(error) { recoverable.push(error) } }) })
  expect(recoverable).toEqual([])
  // The wall hangs, and the reader is on the same book's face in it, in the centre.
  const hung = face(host, 'wall-book', date)!
  expect(host.querySelector('.rack-slide')).toBeNull()
  expect(hung.closest<HTMLElement>('.wall-book')!.dataset.position).toBe('center')
  expect(document.activeElement).toBe(hung)
})

it('carries a focused face across 1280 px both ways, and leaves a reader who moved on alone', () => {
  undo.push(wideWindow(1279, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(page)
  const centre = () => view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
  const date = centre().closest<HTMLElement>('[data-date]')!.dataset.date!
  centre().focus()
  resize(1440)
  expect(document.activeElement).toBe(face(view.container, 'wall-book', date))
  resize(1279)
  expect(document.activeElement).toBe(face(view.container, 'rack-slide', date))
  // The reader tabs on to Next week: the swap leaves them there.
  const next = screen.getByRole('button', { name: 'Next' })
  next.focus()
  resize(1440)
  expect(document.activeElement).toBe(next)
  // The reader comes back to a face, then presses on the page outside it, and focus goes to
  // the body: the swap does not pull them back.
  face(view.container, 'wall-book', date)!.focus()
  fireEvent.pointerDown(document.body)
  face(view.container, 'wall-book', date)!.blur()
  resize(1279)
  expect(document.activeElement).toBe(document.body)
})

/**
 * Finding 15 of the re-read: the focus the swap carries scrolled the page, 0 to 70 px at
 * 1440 x 900 under the stale-data notice. jsdom has no layout, so the face's box is set here.
 */
it('moves focus across the swap without scrolling, and brings in only a face wholly out of view', () => {
  undo.push(wideWindow(1279, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const focusing = vi.spyOn(HTMLElement.prototype, 'focus')
  const reveal = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
  undo.push(() => { focusing.mockRestore(); reveal.mockRestore() })
  const paint = holdFrames()
  const box = { top: 394, bottom: 994, left: 480, right: 960 }
  const boxes = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.matches('.rack-face-hit') ? { ...box, x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top, toJSON() {} } as DOMRect : new DOMRect()
  })
  undo.push(() => boxes.mockRestore())
  const view = render(page)
  const centre = () => view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
  const date = centre().closest<HTMLElement>('[data-date]')!.dataset.date!
  centre().focus()
  // The wall's face is partly in the window, as it is under the notice: focus moves to it with
  // the browser's scroll held back, and nothing scrolls it in.
  focusing.mockClear()
  resize(1440)
  paint()
  const hung = face(view.container, 'wall-book', date)!
  expect(document.activeElement).toBe(hung)
  expect(focusing.mock.contexts.at(-1)).toBe(hung)
  expect(focusing.mock.calls.at(-1)).toEqual([{ preventScroll: true }])
  expect(reveal).not.toHaveBeenCalled()
  // The reader scrolls the face wholly below the window, then narrows it under 1280 px: a face
  // that was out of view before the swap is brought into view by the least scroll that shows a
  // 32 px strip of it, its ring and its edge, its head 32 px above the window's foot (finding 24:
  // the whole face, 600 px here, was over the flash cap in the light theme). A face that showed
  // before the swap goes back to where it stood instead: the next test.
  Object.assign(box, { top: 1200, bottom: 1500 })
  fireEvent.scroll(window)
  resize(1279)
  paint()
  expect(document.activeElement).toBe(face(view.container, 'rack-slide', date))
  expect(focusing.mock.calls.at(-1)).toEqual([{ preventScroll: true }])
  expect(reveal.mock.calls).toEqual([[0, 332]])
})

/**
 * Finding 19 of the final re-read: the window's top is not what a reader sees. A Rack scrolled
 * at 1279 px and widened to 1440 left the wall's face wholly under the settled band (its foot
 * at 86 px, the band's at 154), and the reveal, reading the window's edges, let it be. jsdom
 * has no layout, so the page is modelled from the build: a face's box is its place on the page
 * less the scroll, and the band is pinned over the top. The Rack's centre face is 450 px tall,
 * 146 px down the page at 1279 x 900. The wall's is 600 px tall; the page's wall form
 * (html[data-band="wall"], set in the page's own effect, after the Rack's) moves it from 294 px
 * down the page to 148, and the band's foot from 118 px to 154. The browser's scroll anchoring
 * moves the page 342 px further down as the wall replaces the Rack, with no scroll reported
 * before the swap; the test sets that by hand.
 *
 * Finding 20 of the next re-read: bringing that face in whole, its top to the band's foot,
 * scrolled about 650 px in the frame that hung the wall, and in the light theme the frame pair
 * changed 59.62% and 62.00% of the window, over the 50% cap. By the PM's ruling of 10 Dec 2026
 * a face the reader could see before the swap goes back to where it stood in the window
 * (-340 px here, where the whole face took -668), and only a face that was out of view, or
 * that the wall's taller band would still cover there, comes in by the nearest edge.
 *
 * Finding 24 of the re-read after that: that nearest edge still brought the face in whole, and
 * from a face already under the band the light theme's pair was 61.74% and 62.34% widening,
 * 51.89% narrowing. By the PM's ruling of 10 Dec 2026, made as finding 20's was, such a face
 * comes in by the least scroll that shows a 32 px strip of it: its ring and its edge.
 */
it('puts a face the swap hides back where it stood, brings in one the band would still cover, and leaves one partly below it', () => {
  undo.push(wideWindow(1279, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const band = document.createElement('header')
  band.className = 'imprint-band'
  document.body.prepend(band)
  let y = 0
  const scrollY = Object.getOwnPropertyDescriptor(window, 'scrollY')
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y })
  const scrolled = vi.spyOn(window, 'scrollBy').mockImplementation(((_x: number, by: number) => { y = Math.max(0, y + by) }) as typeof window.scrollBy)
  const focusing = vi.spyOn(HTMLElement.prototype, 'focus')
  const paint = holdFrames()
  const walled = () => document.documentElement.dataset.band === 'wall'
  const rack = { top: 146, height: 450 }
  const boxes = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this === band) return new DOMRect(0, 0, 1440, walled() ? 154 : 118)
    if (!this.matches('.rack-face-hit')) return new DOMRect()
    return this.closest('.rack-slide') ? new DOMRect(460, rack.top - window.scrollY, 360, rack.height)
      : new DOMRect(480, (walled() ? 148 : 294) - window.scrollY, 480, 600)
  })
  undo.push(() => {
    boxes.mockRestore(); focusing.mockRestore(); scrolled.mockRestore(); band.remove()
    if (scrollY) Object.defineProperty(window, 'scrollY', scrollY)
  })
  const view = render(page)
  const centre = () => view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
  const date = centre().closest<HTMLElement>('[data-date]')!.dataset.date!
  const shown = () => { const box = face(view.container, 'wall-book', date)!.getBoundingClientRect(); return [box.top, box.bottom] }
  // The reader focuses the face and scrolls to 320: it stands at -174 to 276, its last 158 px
  // below the band. Widened, the anchored page puts the wall's face at -514 to 86, under the
  // band: focus is on the same book, and the page comes back up by 340 px, the face's top to
  // -174 where it stood. 272 px of it shows below the band.
  centre().focus()
  y = 320
  fireEvent.scroll(window)
  y = 662
  focusing.mockClear()
  resize(1440)
  expect(walled()).toBe(true)
  paint()
  expect(document.activeElement).toBe(face(view.container, 'wall-book', date))
  expect(focusing.mock.calls).toEqual([[{ preventScroll: true }]])
  expect(scrolled.mock.calls).toEqual([[0, -340]])
  expect(y).toBe(322)
  expect(shown()).toEqual([-174, 426])
  // A shallower scroll leaves the face partly below the band, 92 px of it: focus moves to it
  // and the page stays where it is.
  resize(1279)
  paint()
  face(view.container, 'rack-slide', date)!.focus()
  scrolled.mockClear()
  y = 502
  resize(1440)
  paint()
  expect(document.activeElement).toBe(face(view.container, 'wall-book', date))
  expect(scrolled).not.toHaveBeenCalled()
  expect(y).toBe(502)
  expect(shown()).toEqual([-354, 246])
  // A Rack face taller than the build's, 590 px, showing only its last 12 px below the Rack's
  // band at 606: where it stood, -460 to 140, the wall's taller band would still cover it, so
  // it comes in by the least scroll that shows 32 px of it, its foot at 186, 32 px below the
  // band's foot. The whole face, to the top of the page, would scroll 954 px.
  resize(1279)
  paint()
  face(view.container, 'rack-slide', date)!.focus()
  Object.assign(rack, { height: 590 })
  y = 606
  fireEvent.scroll(window)
  y = 948
  scrolled.mockClear()
  resize(1440)
  paint()
  expect(document.activeElement).toBe(face(view.container, 'wall-book', date))
  expect(scrolled.mock.calls).toEqual([[0, -386]])
  expect(y).toBe(562)
  expect(shown()).toEqual([-414, 186])
})
