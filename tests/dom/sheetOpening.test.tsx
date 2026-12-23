import { afterEach, expect, it, vi } from 'vitest'
import { openSheet } from '../../src/lib/usePlaqueScroller'

/**
 * #515 cold read, finding 1: the wiring of `sheetOpening` (tests/openBookReach.test.ts has its rule).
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

it('looks once more when a face arrives, but not after the reader has moved the sheet', () => {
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

  arrived = facesArriving()
  const read = sheet()
  openSheet(read.day)
  read.book.scrollTop = 40
  arrived()
  expect(read.book.scrollTop).toBe(40)

  late = 0
  arrived = facesArriving()
  const shut = sheet()
  openSheet(shut.day)!()
  late = 60
  arrived()
  expect(shut.book.scrollTop).toBe(148)
})
