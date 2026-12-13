import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import App from '../../src/App'
import { FixturesPage } from '../../src/components/FixturesPage'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { bookDateLine, bookWeek, catalogueNumber, COVER_LIBRARY, posterBooks } from '../../src/lib/lensSelectors'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { addDays, bookCalendar, fixtureTimes } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { popKeeping, popTo, primeClock, wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const books = posterBooks(bookWeek(SPECIMEN_MONDAY, BY_DATE, META.window), new Set(COMPETITION_KEYS))
const tuesday = addDays(SPECIMEN_MONDAY, 1)
const sunday = addDays(SPECIMEN_MONDAY, 6)
const URL = '/?date=' + SPECIMEN_MONDAY

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function page(url = URL) {
  window.history.replaceState(null, '', url)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  const spine = (date: string) => view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${date}"]`)!
  const opened = () => view.container.querySelector<HTMLElement>('.opened-book')
  const push = vi.spyOn(window.history, 'pushState')
  const back = vi.spyOn(window.history, 'back')
  undo.push(() => { push.mockRestore(); back.mockRestore() })
  return { view, spine, opened, push, back }
}

it('opening adds exactly one history entry and no URL parameter', () => {
  const { spine, opened, push } = page('/?only=ucl,pl&date=' + SPECIMEN_MONDAY + '&lens=poster#foot')
  const href = window.location.href
  const length = window.history.length
  fireEvent.click(spine(tuesday))
  expect(opened()).not.toBeNull()
  expect(push).toHaveBeenCalledTimes(1)
  expect(push).toHaveBeenCalledWith({ kickoffBook: tuesday }, '', '/?only=ucl,pl&date=' + SPECIMEN_MONDAY + '&lens=poster#foot')
  expect(window.history.length).toBe(length + 1)
  expect(window.location.href).toBe(href)
  // Another volume is the same entry, not a second one.
  fireEvent.click(spine(sunday))
  expect(opened()!.querySelector('[data-week-date]')!.getAttribute('data-week-date')).toBe(sunday)
  expect(push).toHaveBeenCalledTimes(1)
  expect(window.history.length).toBe(length + 1)
  expect(window.history.state).toEqual({ kickoffBook: sunday })
  expect(window.location.href).toBe(href)
})

it('Back closes the book at the same URL and gives focus back to what opened it', () => {
  const { spine, opened, back } = page()
  const href = window.location.href
  spine(tuesday).focus()
  fireEvent.click(spine(tuesday))
  expect(document.activeElement).toBe(opened()!.querySelector('.this-volume h2'))
  // The browser's Back: the entry under the book's, which has the same URL and no book.
  act(() => popTo(URL))
  expect(opened()).toBeNull()
  expect(window.location.href).toBe(href)
  expect(document.activeElement).toBe(spine(tuesday))
  // The page did not ask for a second traversal.
  expect(back).not.toHaveBeenCalled()
})

it('the back line and Escape close it as Back does, taking the entry with them', () => {
  const { spine, opened, back, push } = page()
  fireEvent.click(spine(tuesday))
  fireEvent.click(opened()!.querySelector('.book-back')!)
  expect(opened()).toBeNull()
  expect(back).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(spine(tuesday))
  // The Back it asked for arrives: nothing more happens, and nothing is pushed.
  act(() => popTo(URL))
  expect(opened()).toBeNull()
  expect(push).toHaveBeenCalledTimes(1)

  fireEvent.click(spine(sunday))
  expect(push).toHaveBeenCalledTimes(2)
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(opened()).toBeNull()
  expect(back).toHaveBeenCalledTimes(2)
  expect(document.activeElement).toBe(spine(sunday))
  expect(window.location.pathname + window.location.search).toBe(URL)
})

it('Forward to the book’s entry opens it again, and an entry for a book this week lacks is cleared', () => {
  const { view, spine, opened, push } = page()
  fireEvent.click(spine(tuesday))
  act(() => popTo(URL))
  expect(opened()).toBeNull()
  act(() => { window.history.replaceState({ kickoffBook: tuesday }, '', URL); popKeeping(URL) })
  expect(opened()!.querySelector('[data-week-date]')!.getAttribute('data-week-date')).toBe(tuesday)
  expect(push).toHaveBeenCalledTimes(1)
  act(() => popTo(URL))
  expect(opened()).toBeNull()
  // With no opener to return to, focus goes to the book's own cover, which is the Rack's
  // centre face here, before its spine far down the page (#474 review, finding 13).
  const cover = view.container.querySelector('.rack-slide[data-position="center"] .rack-face-hit')!
  expect(cover.closest('[data-date]')!.getAttribute('data-date')).toBe(tuesday)
  expect(document.activeElement).toBe(cover)
  act(() => { window.history.replaceState({ kickoffBook: '1999-01-01', other: 1 }, '', URL); popKeeping(URL) })
  expect(opened()).toBeNull()
  expect(window.history.state).toEqual({ other: 1 })
})

it('a page that loads on the book’s entry shows it open; a Step 0 link has no such entry', () => {
  window.history.replaceState({ kickoffBook: sunday }, '', URL)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  expect(view.container.querySelector('.opened-book [data-week-date]')!.getAttribute('data-week-date')).toBe(sunday)
  cleanup()
  window.history.replaceState(null, '', URL)
  expect(render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />).container.querySelector('.opened-book')).toBeNull()
})

it('locks the page behind the open book and leaves the band in reach', () => {
  const { view, spine, opened } = page()
  // The closed filter drawer is inert on its own account, before and after.
  const before = [...view.container.querySelectorAll('[inert]')]
  fireEvent.click(spine(tuesday))
  const host = opened()!.parentElement!
  const rest = [...host.parentElement!.children].filter(node => node !== host)
  expect(rest.length).toBeGreaterThan(3)
  expect(rest.every(node => node.hasAttribute('inert'))).toBe(true)
  expect(host.hasAttribute('inert')).toBe(false)
  expect(document.documentElement.hasAttribute('data-book-open')).toBe(true)
  fireEvent.click(opened()!.querySelector('.book-back')!)
  expect([...view.container.querySelectorAll('[inert]')]).toEqual(before)
  expect(document.documentElement.hasAttribute('data-book-open')).toBe(false)
})

it('prints the plaque from the book: back line, title, date line, heading, every row, imprint', () => {
  const { spine, opened } = page()
  fireEvent.click(spine(sunday))
  const book = books.find(item => item.date === sunday)!
  const plaque = opened()!.querySelector<HTMLElement>('.book-plaque')!
  const [title, tagline] = COVER_LIBRARY[book.slot]
  expect(plaque.querySelector('.book-title')!.textContent).toBe(title)
  expect(plaque.getAttribute('aria-labelledby')).toBe(plaque.querySelector('.book-title')!.id)
  expect(plaque.querySelector('.book-tagline')!.textContent).toBe(tagline)
  const line = bookDateLine(book.date, book.shown, book.closed)
  expect(plaque.querySelector('.plaque-head .book-date')!.textContent).toContain(line.date)
  expect(plaque.querySelector('.plaque-head .book-date')!.textContent).toContain(line.ending)
  expect([...plaque.querySelectorAll('.this-volume > *')].map(part => part.textContent)).toEqual(['— THIS VOLUME', bookCalendar(sunday).weekday])
  // The back line names the book on the Rack, which Back returns to, by its own count and title.
  expect(plaque.querySelector('.book-back')!.textContent).toMatch(/^‹ \w+ the \d+(st|nd|rd|th) · \d+ match(es)? · in /)
  const rows = [...plaque.querySelectorAll<HTMLElement>('.plaque-scroll [data-fixture-id]')]
  expect(rows.map(row => row.dataset.fixtureId)).toEqual(book.shown.map(fixture => fixture.id))
  // A row's Brooklyn clock is the fixture's instant, in pitch, and prints no "ET".
  rows.forEach((row, i) => {
    const clock = row.querySelector<HTMLElement>('.fixture-clock')!
    expect(clock.textContent).toContain(fixtureTimes(book.shown[i]!.kickoffUtc, book.shown[i]!.venueTz).brooklyn.time)
    expect(clock.textContent).not.toMatch(/ET/)
    expect(clock.dataset.voice).toBe('pitch')
  })
  expect(plaque.querySelector('.plaque-scroll')!.getAttribute('tabindex')).toBe('0')
  expect(plaque.querySelector('.book-imprint')!.textContent).toBe('FERGIE TIME BOOKS' + catalogueNumber(sunday))
  expect(opened()!.querySelector('.opened-photograph picture')!.getAttribute('data-photograph')).toBe('wall-sun')
})

// Finding 6 of the cold read: with motion on, the book grows out of its face for 220 ms
// before the plaque mounts, and Escape did nothing until then.
it('Escape closes a book that is still opening, as the back line does', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  undo.push(() => vi.useRealTimers())
  window.history.replaceState(null, '', URL)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="on" />)
  const push = vi.spyOn(window.history, 'pushState')
  const back = vi.spyOn(window.history, 'back')
  undo.push(() => { push.mockRestore(); back.mockRestore() })
  const face = view.container.querySelector('.rack-slide[data-position="center"]')!
  const bounds = vi.spyOn(face, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 80, 330, 413))
  undo.push(() => bounds.mockRestore())
  const opener = face.querySelector<HTMLButtonElement>('.rack-face-hit')!
  opener.focus()
  fireEvent.click(opener)
  expect(view.container.querySelector('.book-growth')).not.toBeNull()
  expect(view.container.querySelector('.opened-book')).toBeNull()
  expect(push).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(view.container.querySelector('.book-growth')).toBeNull()
  expect(back).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(opener)
  // The opening's time runs out and the Back it asked for arrives: nothing opens.
  act(() => vi.advanceTimersByTime(500))
  act(() => popTo(URL))
  expect(view.container.querySelector('.opened-book, .book-growth')).toBeNull()
  expect(push).toHaveBeenCalledTimes(1)
  expect(back).toHaveBeenCalledTimes(1)
  expect(window.location.pathname + window.location.search).toBe(URL)
})

// Finding 7 of the cold read: the line named the resting book, or the first other one, and not
// the book Back returns the page to. That is the book on the wall or Rack when this one opened.
it('the back line names the book Back returns to, or only the week when that is unknown', () => {
  const { view, spine, opened } = page()
  const centre = () => view.container.querySelector<HTMLElement>('.rack-slide[data-position="center"]')!
  const markers = () => view.container.querySelectorAll<HTMLButtonElement>('.rack-marker')
  const line = () => opened()!.querySelector('.book-back')!.textContent
  const names = (date: string) => {
    const book = books.find(item => item.date === date)!
    return new RegExp('^‹ ' + bookCalendar(date).weekday + ' the ' + Number(date.slice(8)) + '\\D.* · in ' + COVER_LIBRARY[book.closed ? 'closed' : book.slot][0] + '$')
  }
  const friday = addDays(SPECIMEN_MONDAY, 4)
  // The reader steps the Rack to Friday and opens it from its face: the line names Friday,
  // and Back leaves Friday in the centre.
  fireEvent.click(markers()[books.findIndex(book => book.date === friday)]!)
  expect(centre().dataset.date).toBe(friday)
  fireEvent.click(centre().querySelector('.rack-face-hit')!)
  expect(line()).toMatch(names(friday))
  fireEvent.click(opened()!.querySelector('.book-back')!)
  act(() => popTo(URL))
  expect(centre().dataset.date).toBe(friday)
  // Sunday from the shelf, with Friday on the Rack: Back returns to Friday, so the line says so,
  // and changing volume to Tuesday keeps it.
  fireEvent.click(spine(sunday))
  expect(line()).toMatch(names(friday))
  fireEvent.click(spine(tuesday))
  expect(line()).toMatch(names(friday))
  fireEvent.click(opened()!.querySelector('.book-back')!)
  act(() => popTo(URL))
  expect(centre().dataset.date).toBe(friday)
  // With the Register in the centre there is no book to name.
  fireEvent.click(markers()[markers().length - 1]!)
  expect(centre().dataset.date).toBe('register')
  fireEvent.click(spine(tuesday))
  expect(line()).toBe('‹ Back to the week')
  fireEvent.click(opened()!.querySelector('.book-back')!)
  act(() => popTo(URL))
  // A page that loads on a book's entry cannot know what Back reaches.
  cleanup()
  window.history.replaceState({ kickoffBook: sunday }, '', URL)
  const loaded = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  expect(loaded.container.querySelector('.book-back')!.textContent).toBe('‹ Back to the week')
})

it('a Step 0 link opens unchanged, and a book opened and closed leaves it byte-identical', () => {
  for (const lens of ['poster', 'ledger']) {
    const search = '?only=pl,laliga&date=' + SPECIMEN_MONDAY + '&lens=' + lens
    undo.push(wideWindow(1440, 900))
    undo.push(primeClock(new Date('2030-01-08T11:00:00.000Z')))
    window.history.replaceState(null, '', '/' + search)
    const view = render(<App />)
    // The app writes its own canonical form of the link once, as it shipped (the default
    // lens is dropped). That string is what must not move again.
    const landed = window.location.search
    const params = new URLSearchParams(landed)
    expect([params.get('only'), params.get('date'), params.get('lens') ?? 'poster']).toEqual(['pl,laliga', SPECIMEN_MONDAY, lens])
    expect([...params.keys()].filter(key => !['only', 'date', 'lens'].includes(key))).toEqual([])
    expect(window.history.state).toBeNull()
    expect(view.container.querySelector('.opened-book')).toBeNull()
    // Step 0's two leagues fill three books in the specimen week of 7 Jan 2030 (Friday to
    // Sunday), so the Poster opens on the Rack, not the wall (ruling of 10 Dec: a week of
    // fewer than five slides keeps the Rack). The live snapshot differs: there ?only=pl,laliga
    // hangs five books in the week of 7 Dec 2026 and three in the week of 14 Dec. The wall's
    // own case is the next test.
    expect(view.container.querySelector('.gallery-wall')).toBeNull()
    const face = view.container.querySelector<HTMLButtonElement>('.rack-slide[data-position="center"] .rack-face-hit')
    expect(!!face).toBe(lens === 'poster')
    if (face) {
      fireEvent.click(face)
      expect(view.container.querySelector('.opened-book')).not.toBeNull()
      expect(window.location.search).toBe(landed)
      act(() => popTo('/' + landed))
      expect(view.container.querySelector('.opened-book')).toBeNull()
      expect(document.activeElement).toBe(face)
    }
    expect(window.location.search).toBe(landed)
    cleanup()
    for (const step of undo.reverse()) step()
    undo = []
  }
})

it('a Step 0 style link that hangs the wall opens from the centre wall face and comes back byte-identical', () => {
  // Re-read finding 16: the Step 0 test above opens on the Rack, so this one opens from the
  // wall. The Champions League and the Premier League fill four books in the specimen week,
  // Tuesday, Wednesday, Saturday and Sunday: with the Register, five slides, so the wall.
  undo.push(wideWindow(1440, 900))
  undo.push(primeClock(new Date('2030-01-08T11:00:00.000Z')))
  window.history.replaceState(null, '', '/?only=ucl,pl&date=' + SPECIMEN_MONDAY + '&lens=poster')
  const view = render(<App />)
  const landed = window.location.href
  const params = new URLSearchParams(window.location.search)
  expect([params.get('only'), params.get('date'), params.get('lens') ?? 'poster']).toEqual(['ucl,pl', SPECIMEN_MONDAY, 'poster'])
  expect(window.history.state).toBeNull()
  expect(view.container.querySelector('.rack-slide')).toBeNull()
  const hung = [...view.container.querySelectorAll<HTMLElement>('.wall-book:not([data-position="outside"])')]
  expect(hung.map(book => book.dataset.date).sort()).toEqual([1, 2, 5, 6].map(day => addDays(SPECIMEN_MONDAY, day)).concat('register').sort())
  const push = vi.spyOn(window.history, 'pushState')
  undo.push(() => push.mockRestore())
  const length = window.history.length
  const face = view.container.querySelector<HTMLButtonElement>('.wall-book[data-position="center"] .rack-face-hit')!
  fireEvent.click(face)
  // One entry, and the address byte for byte as it landed while the book is open.
  expect(view.container.querySelector('.opened-book')).not.toBeNull()
  expect(push).toHaveBeenCalledTimes(1)
  expect(window.history.length).toBe(length + 1)
  expect(window.location.href).toBe(landed)
  // Back: the book closes, the address is the same string, and focus is on the face again.
  act(() => popTo(landed))
  expect(view.container.querySelector('.opened-book')).toBeNull()
  expect(push).toHaveBeenCalledTimes(1)
  expect(window.location.href).toBe(landed)
  expect(document.activeElement).toBe(face)
})

it('choosing the tab or the lens already showing leaves an open book its history entry', () => {
  // #474 review, finding 14. The band stays in reach over an open book. Fixtures and Poster
  // are already chosen there: pressing either used to write the same address with no state,
  // so Escape closed the book without its Back and the browser's Back opened it again.
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    undo.push(wideWindow(width, height))
    undo.push(primeClock(new Date('2030-01-08T11:00:00.000Z')))
    window.history.replaceState(null, '', URL)
    const view = render(<App />)
    const href = window.location.href
    const face = view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
    const date = face.closest('[data-date]')!.getAttribute('data-date')
    const push = vi.spyOn(window.history, 'pushState')
    const back = vi.spyOn(window.history, 'back')
    undo.push(() => { push.mockRestore(); back.mockRestore() })
    fireEvent.click(face)
    expect(view.container.querySelector('.opened-book')).not.toBeNull()
    const length = window.history.length
    const fixtures = [...view.container.querySelectorAll<HTMLButtonElement>('.imprint-tabs button')].find(tab => tab.textContent === 'Fixtures')!
    fireEvent.click(fixtures)
    fireEvent.click(view.getByRole('radio', { name: 'Poster' }))
    expect(view.container.querySelector('.opened-book')).not.toBeNull()
    expect(push).toHaveBeenCalledTimes(1)
    expect(window.history.length).toBe(length)
    expect(window.location.href).toBe(href)
    expect(window.history.state).toEqual({ kickoffBook: date })
    // Escape still takes the book's entry with it.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(view.container.querySelector('.opened-book')).toBeNull()
    expect(back).toHaveBeenCalledTimes(1)
    act(() => popTo(URL))
    expect(view.container.querySelector('.opened-book')).toBeNull()
    expect(window.location.href).toBe(href)
    // Real navigation is kept: the Table is still one push away.
    fireEvent.click([...view.container.querySelectorAll<HTMLButtonElement>('.imprint-tabs button')].find(tab => tab.textContent === 'Table')!)
    expect(push).toHaveBeenCalledTimes(2)
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('table')
    cleanup()
    for (const step of undo.reverse()) step()
    undo = []
  }
})
