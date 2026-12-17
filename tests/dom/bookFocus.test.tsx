import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { returnTargets, settledTarget, showsInWindow } from '../../src/lib/bookFocus'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { popKeeping, popTo, wideWindow } from './rig'

// #474 review, finding 13: a book opened from its history entry has no opener to give focus
// back to. Closing it focused the book's spine on the shelf, thousands of pixels down, and the
// browser then put the page's scroll back to the top: focus was left out of the window.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const URL = '/?date=' + SPECIMEN_MONDAY
let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

/** Animation frames held until the test runs them, as a browser runs them before it paints. */
function holdFrames() {
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  undo.push(() => vi.unstubAllGlobals())
  return () => act(() => { for (const frame of frames.splice(0)) frame(performance.now()) })
}
/** jsdom lays nothing out: `inWindow` says which controls have a box inside a 900 px window. */
function boxes(inWindow: (el: Element) => boolean) {
  const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (!this.matches('.rack-face-hit, .book-spine')) return new DOMRect()
    return inWindow(this) ? new DOMRect(100, 300, 300, 400) : new DOMRect(100, 4600, 300, 120)
  })
  undo.push(() => spy.mockRestore())
}
function page(width: number) {
  undo.push(wideWindow(width, 900))
  window.history.replaceState(null, '', URL)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  const centre = () => view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
  const spine = (date: string) => view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${date}"]`)!
  const opened = () => view.container.querySelector('.opened-book')
  return { view, centre, spine, opened }
}
/** Enter on the centred cover, Back, Forward: the book is open again with no opener. */
function restored(at: ReturnType<typeof page>) {
  const date = at.centre().closest('[data-date]')!.getAttribute('data-date')!
  at.centre().focus()
  fireEvent.click(at.centre())
  act(() => popTo(URL))
  expect(document.activeElement).toBe(at.centre())
  act(() => { window.history.replaceState({ kickoffBook: date }, '', URL); popKeeping(URL) })
  expect(at.opened()).not.toBeNull()
  return date
}

it('orders the places focus may go back to: the opener, the book’s centre cover, its spine, then a last resort', () => {
  const at = page(1440)
  const date = at.centre().closest('[data-date]')!.getAttribute('data-date')!
  const other = addDays(date, date === addDays(SPECIMEN_MONDAY, 6) ? -1 : 1)
  expect(at.spine(other)).not.toBeNull()
  // The opener first, while it is the centre face; a spine that opened the book likewise.
  expect(returnTargets({ source: at.centre(), date })).toEqual([at.centre(), at.spine(date)])
  expect(returnTargets({ source: at.spine(other), date: other })).toEqual([at.spine(other)])
  // No opener: the book's own cover when it is the centre face, then its spine.
  expect(returnTargets({ source: null, date })).toEqual([at.centre(), at.spine(date)])
  expect(returnTargets({ source: null, date: other })).toEqual([at.spine(other)])
  // An opener the page no longer has, or one that has left the centre, is not a target.
  const gone = document.createElement('button')
  expect(returnTargets({ source: gone, date })).toEqual([at.centre(), at.spine(date)])
  const side = at.view.container.querySelector<HTMLButtonElement>(`.wall-book[data-date="${other}"] .rack-face-hit`)!
  expect(returnTargets({ source: side, date: other })).toEqual([at.spine(other)])
  // A date the page has nothing for: whatever face is in the centre.
  expect(returnTargets({ source: null, date: '1999-01-01' })).toEqual([at.centre()])

  // Settled: the first of the book's own that shows; where none does, the focused one, revealed.
  const shows = (shown: Element[]) => (el: Element) => shown.includes(el)
  expect(settledTarget({ source: null, date }, at.spine(date), document, shows([at.centre(), at.spine(date)]))).toEqual({ target: at.centre(), reveal: false })
  expect(settledTarget({ source: null, date }, at.centre(), document, shows([at.spine(date)]))).toEqual({ target: at.spine(date), reveal: false })
  expect(settledTarget({ source: null, date }, at.centre(), document, shows([]))).toEqual({ target: at.centre(), reveal: true })
  expect(settledTarget({ source: at.centre(), date }, at.centre(), document, shows([at.centre()]))).toEqual({ target: at.centre(), reveal: false })
  // With no layout nothing has a box, so nothing shows.
  expect(showsInWindow(at.centre())).toBe(false)
})

it.each([390, 1440])('closing a book restored from its entry at %i px leaves focus on its cover when the cover shows', width => {
  const at = page(width)
  const paint = holdFrames()
  boxes(el => el.matches('.rack-face-hit'))
  const date = restored(at)
  const focusing = vi.spyOn(HTMLElement.prototype, 'focus')
  const scrolling = vi.fn()
  Element.prototype.scrollIntoView = scrolling
  undo.push(() => { focusing.mockRestore(); delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView })
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(at.opened()).toBeNull()
  // The cover, not the spine, and without moving the page: its scroll is not back yet.
  expect(document.activeElement).toBe(at.centre())
  expect(at.centre().closest('[data-date]')!.getAttribute('data-date')).toBe(date)
  expect(focusing.mock.calls.at(-1)).toEqual([{ preventScroll: true }])
  // A frame before the Back arrives decides nothing.
  paint()
  expect(document.activeElement).toBe(at.centre())
  // The Back that Escape asked for arrives, the page's scroll with it; the cover shows.
  act(() => popTo(URL))
  paint()
  expect(document.activeElement).toBe(at.centre())
  expect(scrolling).not.toHaveBeenCalled()
})

it('gives focus to the spine when the page comes back at the shelf, and brings a target in only when neither shows', () => {
  const at = page(1440)
  const paint = holdFrames()
  let shown = '.book-spine'
  boxes(el => el.matches(shown))
  const date = restored(at)
  const scrolling = vi.fn()
  Element.prototype.scrollIntoView = scrolling
  undo.push(() => { delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView })
  // The browser's own Back this time: no second traversal, so the look is the next frame.
  act(() => popTo(URL))
  expect(document.activeElement).toBe(at.centre())
  paint()
  expect(document.activeElement).toBe(at.spine(date))
  expect(scrolling).not.toHaveBeenCalled()

  // Open it from its entry again; this time the page comes back between the wall and the shelf.
  act(() => { window.history.replaceState({ kickoffBook: date }, '', URL); popKeeping(URL) })
  shown = '.nothing'
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  act(() => popTo(URL))
  paint()
  expect(document.activeElement).toBe(at.centre())
  expect(scrolling.mock.contexts).toEqual([at.centre()])
  expect(scrolling.mock.calls).toEqual([[{ block: 'nearest' }]])
})

it('leaves a reader who moved focus on before the page settled, and an opener that still shows', () => {
  const at = page(1440)
  const paint = holdFrames()
  let shown = '.book-spine'
  boxes(el => el.matches(shown))
  restored(at)
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  const elsewhere = at.view.container.querySelector<HTMLButtonElement>('.week-row button')!
  act(() => elsewhere.focus())
  act(() => popTo(URL))
  paint()
  expect(document.activeElement).toBe(elsewhere)

  // A book opened by its spine and closed directly: the spine has focus and shows, so it stays.
  const tuesday = addDays(SPECIMEN_MONDAY, 1)
  act(() => at.spine(tuesday).focus())
  fireEvent.click(at.spine(tuesday))
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(document.activeElement).toBe(at.spine(tuesday))
  shown = '.book-spine, .rack-face-hit'
  act(() => popTo(URL))
  paint()
  expect(document.activeElement).toBe(at.spine(tuesday))
})

it.each([390, 1440])('leaves the page where it was at %i px when a book closes onto the cover that opened it, shown or not', width => {
  // A keyboard reader scrolls until the centred cover is under the band, then presses Enter on
  // it. Closing the book gives focus back to that cover and moves nothing: the page comes back
  // to where it was, and it is not scrolled to bring the cover out (book-open-flash.mjs).
  const at = page(width)
  const paint = holdFrames()
  boxes(() => false)
  const scrolling = vi.fn()
  Element.prototype.scrollIntoView = scrolling
  undo.push(() => { delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView })
  const cover = at.centre()
  cover.focus()
  fireEvent.click(cover)
  expect(at.opened()).not.toBeNull()
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(at.opened()).toBeNull()
  expect(document.activeElement).toBe(cover)
  paint()
  act(() => popTo(URL))
  paint()
  expect(document.activeElement).toBe(cover)
  expect(scrolling).not.toHaveBeenCalled()
})
