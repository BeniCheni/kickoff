import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { bookLayout } from '../../src/lib/bookLayout'
import { catalogueNumber, COVER_LIBRARY } from '../../src/lib/lensSelectors'
import { addDays, startOfWeek, weekdayShort, weekRange } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { popTo, wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// Living Editions slice 1: B3's open book at the widths it draws, and the sheet that shipped
// before it everywhere else. jsdom lays nothing out, so these hold the markup and its wiring;
// the browser receipts hold the geometry.
const sunday = addDays(SPECIMEN_MONDAY, 6)
const URL = '/?date=' + SPECIMEN_MONDAY

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function open(width: number, height = 900) {
  undo.push(wideWindow(width, height))
  window.history.replaceState(null, '', URL)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  const back = vi.spyOn(window.history, 'back')
  undo.push(() => back.mockRestore())
  const spine = view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!
  spine.focus()
  fireEvent.click(spine)
  const book = view.container.querySelector<HTMLElement>('.opened-book')!
  return { view, book, back, spine }
}

it('draws B3 where B3 draws the book, and the sheet where it does not', () => {
  const at = (width: number) => { const done = wideWindow(width, 900); const layout = bookLayout(); done(); return layout }
  expect([359, 360, 390, 599, 600, 700, 819, 820, 1000, 1119, 1120, 1440, 2560].map(at)).toEqual([
    'sheet', 'phone', 'phone', 'phone', 'sheet', 'sheet', 'sheet', 'page', 'page', 'page', 'spread', 'spread', 'spread'])
})

// Both sides are this build's, so this says nothing of the sheet main ships: the browser receipts
// compare the two builds' markup and measured styles (#484 review, finding 7).
it('draws one sheet at every width B3 does not draw, the one a window with no media queries falls back to', () => {
  const markup = (width?: number) => {
    if (width) undo.push(wideWindow(width, 900))
    window.history.replaceState(null, '', URL)
    const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
    fireEvent.click(view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!)
    const html = view.container.querySelector('.opened-book')!.outerHTML.replace(/id="[^"]+"|aria-labelledby="[^"]+"/g, '')
    cleanup(); for (const step of undo.reverse()) step(); undo = []
    return html
  }
  const fallback = markup()
  expect(fallback).toContain('class="book-back"')
  expect(fallback).not.toContain('data-layout')
  for (const width of [320, 359, 600, 819]) expect(markup(width)).toBe(fallback)
})

for (const [width, layout] of [[390, 'phone'], [1000, 'page'], [1440, 'spread']] as const) {
  it(`at ${width} px it is the ${layout}: picture, heading, the day's rows and the dated ticket`, () => {
    const { book, back, spine } = open(width)
    expect(book.dataset.layout).toBe(layout)
    const [name, tagline] = COVER_LIBRARY[book.dataset.slot as keyof typeof COVER_LIBRARY]
    // The leaf is paper stock; the page's theme decides how it prints (Beni, "Theme", 17 Dec 2026).
    const leaf = book.querySelector<HTMLElement>('.book-leaf')!
    expect(leaf.dataset.stock).toBe('paper')
    expect(leaf.getAttribute('aria-labelledby')).toBe(book.querySelector('.book-title')!.id)
    expect(book.querySelector('.book-front .book-title')!.textContent).toBe(name)
    expect(book.querySelector('.book-front .book-tagline')?.textContent ?? null).toBe(layout === 'phone' ? null : tagline)
    expect(book.querySelector('.opened-photograph picture')).not.toBeNull()
    expect(book.querySelector('.opened-photograph')!.textContent).toBe('')
    // No back line and no grab bar: the ticket is the exit.
    expect(book.querySelector('.book-back, .sheet-grab')).toBeNull()
    const ticket = book.querySelector<HTMLButtonElement>('button.book-ticket')!
    const week = weekRange(startOfWeek(sunday), SPECIMEN_MONDAY)
    expect(ticket.querySelector('.ticket-back')!.textContent).toBe('Back to week')
    expect(ticket.querySelector('.ticket-week')!.textContent).toBe(week)
    expect(ticket.textContent).toBe('Back to week' + week + (layout === 'phone' ? '' : 'Close'))
    // Focus starts on the day's name; Tab reaches the list, then the ticket, and nothing else.
    expect(document.activeElement).toBe(book.querySelector('.this-volume h2'))
    const stops = [...book.querySelectorAll<HTMLElement>('button, [tabindex="0"], a[href]')]
    expect(stops).toEqual([book.querySelector('.plaque-scroll'), ticket])
    expect(stops[0]!.getAttribute('aria-label')).toBe('Sunday, every match')
    // The imprint: on the picture leaf of the spread, on the pass-out check on the phone, and the
    // counterfoil under the list wherever there is one.
    if (layout === 'spread') expect(book.querySelector('.book-front .book-imprint')!.textContent).toBe('FERGIE TIME BOOKS' + catalogueNumber(sunday))
    if (layout === 'phone') expect(book.querySelector('.book-pass .pass-stub')!.textContent).toBe('FERGIE TIME BOOKS' + catalogueNumber(sunday) + ' / ' + weekdayShort(sunday))
    const rows = book.querySelectorAll('.plaque-scroll [data-fixture-id]').length
    expect(book.querySelector('.book-counterfoil')?.textContent ?? null).toBe(layout === 'phone' ? null : `${catalogueNumber(sunday)}1–${rows} of ${rows}`)
    expect(book.querySelectorAll('.counterfoil-index i').length).toBe(layout === 'phone' ? 0 : rows)
    // The ticket closes the book as Back does, taking the entry with it, and focus goes back.
    fireEvent.click(ticket)
    expect(document.querySelector('.opened-book')).toBeNull()
    expect(back).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(spine)
    act(() => popTo(URL))
    expect(document.querySelector('.opened-book')).toBeNull()
  })
}

it('prints the same rows, in the same order and markup, in every layout', () => {
  const rows = (width?: number) => {
    if (width) undo.push(wideWindow(width, 900))
    window.history.replaceState(null, '', URL)
    const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
    fireEvent.click(view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!)
    const html = view.container.querySelector('.opened-book .plaque-scroll')!.innerHTML
    cleanup(); for (const step of undo.reverse()) step(); undo = []
    return html
  }
  const sheet = rows()
  expect(sheet).toContain('data-fixture-id')
  for (const width of [360, 390, 820, 1119, 1120, 1440]) expect(rows(width)).toBe(sheet)
})

it('Escape closes the drawn book as it closes the sheet', () => {
  const { book, back, spine } = open(1440)
  expect(book.dataset.layout).toBe('spread')
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(document.querySelector('.opened-book')).toBeNull()
  expect(back).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(spine)
})

// #484 review, finding 1: the ticket's paper grows with the reader's type.
it('tells the leaf the size its type has given the ticket', () => {
  const observers: { notify: () => void; nodes: Element[] }[] = []
  vi.stubGlobal('ResizeObserver', class {
    private readonly own: { notify: () => void; nodes: Element[] }
    constructor(notify: () => void) { this.own = { notify, nodes: [] }; observers.push(this.own) }
    observe(node: Element) { this.own.nodes.push(node) }
    unobserve() {}
    disconnect() { observers.splice(observers.indexOf(this.own), 1) }
  })
  let size = [197, 112]
  const of = (at: 0 | 1) => function (this: HTMLElement) { return this.matches('.book-ticket') ? size[at]! : 0 }
  const spies = [vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(of(0)),
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(of(1))]
  undo.push(() => { vi.unstubAllGlobals(); for (const spy of spies) spy.mockRestore() })
  const { book } = open(1440)
  const told = () => ['--ticket-width', '--ticket-height'].map(name => book.style.getPropertyValue(name))
  expect(told()).toEqual(['197px', '112px'])
  size = [210, 213]
  act(() => { for (const { notify, nodes } of [...observers]) if (nodes.some(node => node.matches('.book-ticket'))) notify() })
  expect(told()).toEqual(['210px', '213px'])
})

// #484 re-read, finding 12: at 200% type on a short spread the title ran under the band and the
// ticket. jsdom lays nothing out, so the picture is given the boxes a browser gives it at 1440 x 400:
// 200 px of it, the ticket from its top, the title and its tagline from its foot. A photograph has no
// words on it, so the title is drawn, and gives way, only once the photograph has failed to load.
it('with no photograph, an enlarged title keeps to the room the ticket leaves it', async () => {
  let type = 1, notify = () => {}
  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly told: () => void) {}
    observe(node: Element) { if (node.matches('.book-ticket')) notify = this.told }
    unobserve() {}
    disconnect() {}
  })
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const book = this.closest<HTMLElement>('.opened-book'), state = book?.dataset.title
    const cut = state ? Number(book!.style.getPropertyValue('--title-cut')) : 1
    const tagline = state === 'alone' ? 0 : 24 * type, foot = 160 - tagline, size = 40 * type * cut
    if (this.matches('.book-front')) return new DOMRect(0, 0, 590, 200)
    if (this.matches('.book-ticket')) return new DOMRect(574 - 137 * type, 8, 137 * type, 50 * type)
    if (this.matches('.front-title .book-title')) return new DOMRect(18, foot - size, 555, size)
    if (this.matches('.front-title .book-tagline')) return tagline ? new DOMRect(18, foot, 555, tagline) : new DOMRect()
    return new DOMRect()
  })
  undo.push(() => { vi.unstubAllGlobals(); rect.mockRestore() })
  const { book } = open(1440)
  const printed = (at: number) => { type = at; act(() => notify()); return [book.dataset.title, book.style.getPropertyValue('--title-cut')] }
  // With the photograph there, no size of type marks the book.
  expect(printed(2)).toEqual([undefined, ''])
  // Its failure takes it away and draws the title, which is measured there and then.
  fireEvent.error(book.querySelector('.opened-photograph img')!)
  await act(async () => {})
  expect([book.dataset.title, book.style.getPropertyValue('--title-cut')]).toEqual(['alone', '0.5'])
  printed(1)
  // At 100% the book is not marked, and prints as its stylesheet says.
  expect([book.dataset.title, book.style.getPropertyValue('--title-cut')]).toEqual([undefined, ''])
  // The title gives way first, and only as far as it has to; the tagline goes when that is not enough.
  // At 140% there are 40.4 px between the ticket and the tagline, less the gap, for a title of 56.
  expect(printed(1.4)).toEqual(['cut', '0.7'])
  expect(printed(2)).toEqual(['alone', '0.5'])
  expect(printed(1)).toEqual([undefined, ''])
})
