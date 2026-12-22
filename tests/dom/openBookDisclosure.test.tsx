import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// The open book says what in it is made up, on its own paper (Beni, "Add a line", 21 Dec 2026).
// The page's foot says it too, but the page behind an open book is inert. The line prints only
// what is true of what the book shows: the photograph's sentence while there is one, and the
// title's, with the tagline's where one is printed, while they are printed in its place.
const sunday = addDays(SPECIMEN_MONDAY, 6)
const PHOTO = 'The photograph is generated.'
const TITLE = 'The title is ILLUSTRATIVE.'
const BOTH = 'The title and tagline are ILLUSTRATIVE.'

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function open(width: number) {
  const style = document.createElement('style')
  style.textContent = readFileSync('src/shell.css', 'utf8')
  document.head.append(style)
  undo.push(() => style.remove(), wideWindow(width, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  undo.push(() => vi.restoreAllMocks())
  vi.spyOn(window.history, 'back')
  fireEvent.click(view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!)
  return view.container.querySelector<HTMLElement>('.opened-book')!
}
/** The sentences the line draws: what the stylesheet leaves on, as a reader or a screen reader gets it. */
function printed(book: HTMLElement) {
  const line = book.querySelectorAll('.book-disclosure')
  expect(line).toHaveLength(1)
  expect(line[0]!.closest('[inert]')).toBeNull()
  // It is the book's own paper: never inside the photograph's box, and never hidden as the title is.
  expect(line[0]!.closest('.opened-photograph, .photograph-picture, .front-title')).toBeNull()
  expect(getComputedStyle(line[0]!).display).not.toBe('none')
  return [...line[0]!.children].filter(span => getComputedStyle(span).display !== 'none').map(span => span.textContent!.trim())
}

for (const [width, layout, shown, without] of [
  [320, undefined, [PHOTO, BOTH], [BOTH]],
  [390, 'phone', [PHOTO], [TITLE]],
  [700, undefined, [PHOTO, BOTH], [BOTH]],
  [1000, 'page', [PHOTO], [BOTH]],
  [1440, 'spread', [PHOTO], [BOTH]],
] as const) {
  it(`at ${width} px (${layout ?? 'the sheet'}) the open book prints what is made up, and only that`, async () => {
    const book = open(width)
    expect(book.dataset.layout).toBe(layout)
    expect(book.querySelector('.photograph-picture')).not.toBeNull()
    expect(printed(book)).toEqual(shown)
    // Its photograph fails to load: the title is printed in its place, and the line says so.
    fireEvent.error(book.querySelector('.photograph-picture img')!)
    await act(async () => {})
    expect(book.querySelector('.photograph-picture')).toBeNull()
    expect(printed(book)).toEqual(without)
    if (layout === 'page' || layout === 'spread') {
      // Where larger type leaves the title no room for its tagline, the tagline is not printed.
      book.dataset.title = 'alone'
      expect(printed(book)).toEqual([TITLE])
    }
    // Closed, the book takes its line with it.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(document.querySelector('.opened-book, .book-disclosure')).toBeNull()
  })
}
