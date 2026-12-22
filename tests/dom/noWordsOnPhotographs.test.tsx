import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { QuietWeek } from '../../src/components/QuietWeek'
import { TablePage } from '../../src/components/TablePage'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { bookCalendar } from '../../src/lib/time'
import { COVER_LIBRARY, posterBooks, bookWeek } from '../../src/lib/lensSelectors'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// "I don't want any words at all. Remove any words on all images so I can see them." (Beni, 20 Dec
// 2026.) Every surface with a photograph is drawn here under the shipped stylesheet, and the box
// each photograph fills may hold no text the reader can see. jsdom lays nothing out, so this reads
// structure and the cascade inside that box. What any other element paints over it, a positioned
// tagline or scrim beside the picture, is read in the browser: web/scripts/no-words-evidence.mjs.

/** The box each photograph fills. A photograph anywhere else is a surface this test does not know. */
const BOXES = ['.book-cover', '.book-frame', '.part-plate', '.quiet-art', '.register-cover-art', '.wall-photograph', '.book-front', '.opened-photograph']

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function shellCss() {
  const style = document.createElement('style')
  style.textContent = readFileSync('src/shell.css', 'utf8')
  document.head.append(style)
  undo.push(() => style.remove())
}
/** The text drawn in a photograph's box: any that no element between them takes out of sight. */
function drawnOver(box: Element) {
  const words: string[] = []
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    if (!walk.currentNode.textContent!.trim()) continue
    let hidden = false
    for (let at = walk.currentNode.parentElement; at && at !== box; at = at.parentElement) {
      const style = getComputedStyle(at)
      hidden ||= style.clipPath === 'inset(50%)' || style.display === 'none' || at.classList.contains('sr-only')
    }
    // The open book's disclosure is a line of its paper at the foot of the picture leaf, in a row of
    // its own that the photograph does not reach (Beni, "Add a line", 21 Dec 2026). jsdom cannot
    // place it, so the browser check (web/scripts/no-words-evidence.mjs) proves it is clear.
    if (walk.currentNode.parentElement!.closest('.book-front > .book-disclosure')) continue
    if (!hidden) words.push(walk.currentNode.textContent!.trim())
  }
  return words
}
function photographs(root: ParentNode) {
  const seen = [...root.querySelectorAll('picture')].map(picture => {
    // The open book's own box is inside its picture leaf, whose words stood over it.
    const box = picture.closest('.book-front') ?? BOXES.map(name => picture.parentElement!.closest(name)).find(at => at === picture.parentElement)
    expect(box, 'a photograph on a surface this test does not know: ' + picture.parentElement!.className).toBeTruthy()
    return { box: box!, name: BOXES.find(name => box!.matches(name))!, words: drawnOver(box!) }
  })
  expect(seen.length).toBeGreaterThan(0)
  expect(seen.filter(at => at.words.length).map(at => at.name + ': ' + at.words.join(' / '))).toEqual([])
  return new Set(seen.map(at => at.name))
}
function poster(width: number) {
  undo.push(wideWindow(width, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  return render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />).container
}

it('draws no caption, title or other word over a photograph on any surface', () => {
  shellCss()
  for (const [width, closed, open] of [
    [390, ['.book-cover', '.book-frame', '.wall-photograph', '.part-plate'], '.book-front'],
    [700, ['.book-cover', '.part-plate'], '.opened-photograph'],
    [1000, ['.book-cover', '.part-plate'], '.book-front'],
    [1440, ['.book-cover', '.book-frame', '.wall-photograph', '.part-plate'], '.book-front'],
  ] as const) {
    const root = poster(width)
    const surfaces = photographs(root)
    for (const name of closed) expect(surfaces, width + ' ' + name).toContain(name)
    fireEvent.click(within(root).getByRole('button', { name: /^Open / }))
    expect(photographs(root), width + ' ' + open).toContain(open)
    cleanup()
  }
  const quiet = render(<QuietWeek start={SPECIMEN_MONDAY} today={SPECIMEN_MONDAY} active={new Set(COMPETITION_KEYS)} now={META.lastSyncAt} coverage="full" />)
  expect(photographs(quiet.container)).toEqual(new Set(['.quiet-art']))
  expect(photographs(render(<TablePage />).container)).toEqual(new Set(['.register-cover-art']))
})

it('keeps every cover\'s title as a heading and in the name of its button', () => {
  shellCss()
  for (const width of [390, 700, 1440]) {
    const root = poster(width)
    const books = posterBooks(bookWeek(SPECIMEN_MONDAY, BY_DATE, META.window), new Set(COMPETITION_KEYS))
    for (const book of books) {
      const name = COVER_LIBRARY[book.closed ? 'closed' : book.slot][0] + ', ' + bookCalendar(book.date).longDate
      expect(root.querySelector(`.poster-rack .rack-face-hit[aria-label*="${name}"]`), width + ' ' + name).not.toBeNull()
    }
    const cover = root.querySelector<HTMLElement>(':is(.rack-slide, .wall-book)[data-position="center"] .book-cover')!
    const book = books.find(at => at.date === cover.closest<HTMLElement>('[data-date]')!.dataset.date)!
    // `display: none` or `visibility: hidden` would take the heading from a screen reader too.
    const title = within(cover).getByRole('heading', { name: COVER_LIBRARY[book.closed ? 'closed' : book.slot][0] })
    expect(cover.querySelector('picture')).not.toBeNull()
    // Without its photograph the cover's stock prints its words again.
    fireEvent.error(cover.querySelector('img')!)
    expect(cover.querySelector('picture')).toBeNull()
    expect(drawnOver(cover)).toContain(title.textContent)
    cleanup()
  }
})
