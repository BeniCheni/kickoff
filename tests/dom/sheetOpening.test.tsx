import { afterEach, expect, it, vi } from 'vitest'
import { openSheet } from '../../src/lib/usePlaqueScroller'

/**
 * #515 cold read, findings 1, 8 and 9: the wiring of `sheetOpening` (tests/openBookReach.test.ts has its rule).
 * jsdom lays nothing out, so the sheet is given the places Chrome gives it at 700 x 400 with a warning.
 */
const PLACES: Record<string, [number, number]> = { '.staleness': [192, 239.8], 'h2': [360.2, 385.4], '[data-fixture-id="a"]': [408.4, 476.1], '[data-fixture-id="b"]': [476.1, 543.9] }
let late = 0

function sheet(layout?: string) {
  document.body.innerHTML = `<div class="opened-book"${layout ? ` data-layout="${layout}"` : ''}><button class="book-back"></button><p class="staleness"></p><h2 tabindex="-1"></h2><div data-fixture-id="a"></div><div data-fixture-id="b"></div></div>`
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-height: 640px)' }))
  const book = document.querySelector<HTMLElement>('.opened-book')!
  Object.defineProperty(book, 'clientHeight', { value: 344 })
  Object.defineProperty(book.querySelector('.book-back'), 'offsetHeight', { value: 44 })
  book.getBoundingClientRect = () => new DOMRect(0, 56, 700, 344)
  for (const [selector, [top, bottom]] of Object.entries(PLACES))
    book.querySelector(selector)!.getBoundingClientRect = () => new DOMRect(0, 56 - book.scrollTop + top + (selector.includes('fixture') ? late : 0), 700, bottom - top)
  book.scrollTop = 252
  return { book, day: book.querySelector('h2')! }
}
afterEach(() => { late = 0; document.body.innerHTML = ''; Reflect.deleteProperty(document, 'fonts'); vi.unstubAllGlobals() })

/** The page's faces, still arriving, as a cold visit has them. */
function facesArriving() {
  const fonts = Object.assign(new EventTarget(), { status: 'loading' })
  Object.defineProperty(document, 'fonts', { configurable: true, value: fonts })
  return () => fonts.dispatchEvent(new Event('loadingdone'))
}

it('goes back to the warning, and leaves a book in one of the drawn layouts alone', () => {
  const short = sheet()
  openSheet(short.day)
  expect(short.book.scrollTop).toBe(148)
  const phone = sheet('phone')
  openSheet(phone.day)
  expect(phone.book.scrollTop).toBe(252)
})

it('looks once more when a face arrives, and not after the book has shut', () => {
  let arrived = facesArriving()
  const { book, day } = sheet()
  openSheet(day)
  // The first match now ends 20 px lower, and the sheet follows it: 496.1 less 344.
  late = 20
  arrived()
  expect(book.scrollTop).toBeCloseTo(152.1)
  late = 30
  arrived()
  expect(book.scrollTop).toBeCloseTo(152.1)

  late = 0
  arrived = facesArriving()
  const shut = sheet()
  openSheet(shut.day)!()
  late = 60
  arrived()
  expect(shut.book.scrollTop).toBe(148)
})

// #515 re-read, finding 8: 5 px of the reader's own scroll was taken back.
it.each([5, -5, 1, -108])('leaves a sheet the reader has scrolled by %d px where it stands when a face arrives', (by) => {
  for (const said of [true, false]) {
    late = 0
    const arrived = facesArriving()
    const { book, day } = sheet()
    openSheet(day)
    expect(book.scrollTop).toBe(148)
    book.scrollTop += by
    // The browser reports a scroll on its next frame, and a face can arrive before it.
    if (said) book.dispatchEvent(new Event('scroll'))
    late = 20
    arrived()
    expect(book.scrollTop).toBe(148 + by)
  }
})

it('a reader who scrolls the sheet and comes back has moved it too, and its own first scroll has not', () => {
  const arrived = facesArriving()
  const { book, day } = sheet()
  openSheet(day)
  // What putting the sheet on its warning reports.
  book.dispatchEvent(new Event('scroll'))
  late = 20
  arrived()
  expect(book.scrollTop).toBeCloseTo(152.1)

  late = 0
  const again = facesArriving()
  const back = sheet()
  openSheet(back.day)
  for (const top of [153, 148]) { back.book.scrollTop = top; back.book.dispatchEvent(new Event('scroll')) }
  late = 20
  again()
  expect(back.book.scrollTop).toBe(148)
})

/** 359 x 560 with a warning, as Chrome lays it out: the first match fits under the warning, and the second does not. */
function narrow(wall: boolean, early: boolean) {
  document.body.innerHTML = `${wall ? '<div class="gallery-wall"></div>' : ''}<div class="opened-book"><button class="book-back"></button><p class="staleness"></p><h2 tabindex="-1"></h2><div data-fixture-id="a"></div><div data-fixture-id="b"></div></div><div class="page-foot"><p class="provenance"><span></span><span></span></p></div>`
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: ['(max-width: 359.98px)', '(max-height: 640px)'].includes(query) }))
  const book = document.querySelector<HTMLElement>('.opened-book')!, foot = document.querySelector<HTMLElement>('.provenance')!
  Object.defineProperty(book, 'clientHeight', { value: 460 })
  Object.defineProperty(book.querySelector('.book-back'), 'offsetHeight', { value: 44 })
  book.getBoundingClientRect = () => new DOMRect(0, 100, 359, 460)
  // The old header's sync line took two lines at this width, and its page the same.
  foot.getBoundingClientRect = () => new DOMRect(0, 900, 327, 38)
  foot.lastElementChild!.getBoundingClientRect = () => new DOMRect(0, 920, 219, 18)
  for (const [selector, [top, bottom]] of Object.entries({ '.staleness': [192, 277.6], h2: [435, 460.2], '[data-fixture-id="a"]': [483.2, 572.4], '[data-fixture-id="b"]': [572.4, 682.9] }))
    book.querySelector(selector)!.getBoundingClientRect = () => new DOMRect(0, 100 - book.scrollTop + top!, 359, bottom! - top!)
  book.scrollTop = 225
  openSheet(book.querySelector('h2')!, early)
  expect(foot.style.width).toBe('')
  return book.scrollTop
}

// #515 re-read, finding 9. The old header was 104 px over the wall, and 136 while the page that reopened a book arrived.
it('opens on the warning where the old header showed no more matches, and on the two that a reload showed', () => {
  expect(narrow(true, false)).toBe(148)
  expect(narrow(true, true)).toBeCloseTo(682.9 - 460)
})
