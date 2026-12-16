import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SCROLLER } from '../../src/lib/plaqueScroller'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const tuesday = addDays(SPECIMEN_MONDAY, 1)
const sunday = addDays(SPECIMEN_MONDAY, 6)

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

/**
 * jsdom lays nothing out and has no ResizeObserver. The stub gives the plaque and its list
 * the sizes a browser reported, in whichever state the stylesheet would put them, and keeps
 * the callbacks so a resize can be played back. `room` is the plaque's height, `rest` its
 * back line, heading and imprint, `rows` the list laid out whole.
 */
function installPlaqueLayout(sizes: { room: number; rest: number; rows: number }) {
  const observers = new Map<() => void, Set<Element>>()
  vi.stubGlobal('ResizeObserver', class {
    private readonly notify: () => void
    constructor(callback: () => void) { this.notify = callback; observers.set(callback, new Set()) }
    observe(node: Element) { observers.get(this.notify)?.add(node) }
    disconnect() { observers.delete(this.notify) }
    unobserve() {}
  })
  const plaque = (node: Element) => node.closest('.book-plaque')
  // As the stylesheet lays it out: whole where the page named the plaque, else what is left, to the floor.
  const listHeight = (node: Element) =>
    plaque(node)?.getAttribute(SCROLLER) === 'plaque' ? sizes.rows : Math.min(sizes.rows, Math.max(Math.min(160, sizes.rows), sizes.room - sizes.rest))
  const figure = (read: (node: HTMLElement) => number | undefined) => function (this: HTMLElement) { return read(this) ?? 0 }
  const is = (node: HTMLElement, name: string) => node.classList.contains(name)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(figure(node =>
    is(node, 'book-plaque') ? sizes.room : is(node, 'plaque-scroll') ? listHeight(node) : undefined))
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(figure(node =>
    is(node, 'plaque-scroll') ? listHeight(node) : undefined))
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(figure(node =>
    is(node, 'book-plaque') ? Math.max(sizes.room, sizes.rest + listHeight(node.querySelector('.plaque-scroll')!))
      : is(node, 'plaque-scroll') ? sizes.rows : undefined))
  const rects = vi.mocked(Element.prototype.getBoundingClientRect).getMockImplementation?.()
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const list = this.closest('.book-plaque')?.querySelector('.plaque-scroll')
    if (list && is(this as HTMLElement, 'book-plaque')) return new DOMRect(0, 0, 560, sizes.room)
    if (list && is(this as HTMLElement, 'plaque-scroll')) return new DOMRect(0, sizes.rest, 560, listHeight(list))
    if (list && is(this as HTMLElement, 'book-imprint')) return new DOMRect(0, sizes.rest + listHeight(list), 560, 0)
    return rects?.call(this) ?? new DOMRect()
  })
  return {
    sizes,
    watched: () => [...observers.values()].flatMap(nodes => [...nodes]),
    resize(next: Partial<typeof sizes>) { Object.assign(sizes, next); act(() => { for (const notify of [...observers.keys()]) notify() }) },
  }
}

function page() {
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  const spine = (date: string) => view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${date}"]`)!
  const plaque = () => view.container.querySelector<HTMLElement>('.book-plaque')
  return { view, spine, plaque }
}

// #474 review, finding 27: from 840 px the list scrolled inside a plaque that scrolled as well.
it('a plaque with room for its heading and two rows is left as it was', () => {
  installPlaqueLayout({ room: 476, rest: 289, rows: 1562 })
  const { spine, plaque } = page()
  fireEvent.click(spine(sunday))
  expect(plaque()!.hasAttribute(SCROLLER)).toBe(false)
})

it('a plaque too short for them is named the scroller before the first paint, and by nothing else', () => {
  installPlaqueLayout({ room: 436, rest: 289, rows: 1562 })
  const { spine, plaque } = page()
  fireEvent.click(spine(sunday))
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
  // The answer is the same read from the state it made: the figures do not move with it.
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
  // The keyboard still lands on the list, and its keys scroll the plaque around it.
  expect(plaque()!.querySelector('.plaque-scroll')!.getAttribute('tabindex')).toBe('0')
})

it('the window, the notice and the day each move the limit, and the page follows', () => {
  const layout = installPlaqueLayout({ room: 476, rest: 289, rows: 1562 })
  const { spine, plaque } = page()
  fireEvent.click(spine(sunday))
  // It watches the plaque and each part of it: the back line, the heading, the list, the imprint.
  expect(layout.watched()).toEqual([plaque()!, ...plaque()!.children])
  // A staleness notice arrives in the heading: the same window no longer holds two rows.
  layout.resize({ rest: 380 })
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
  // The window grows by the notice's height, and the heading is held again.
  layout.resize({ room: 540 })
  expect(plaque()!.hasAttribute(SCROLLER)).toBe(false)
  layout.resize({ room: 539 })
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
  // Another volume opens in the same plaque with two matches: it is measured again, with no resize.
  Object.assign(layout.sizes, { rest: 380, rows: 147, room: 527 })
  fireEvent.click(spine(tuesday))
  expect(plaque()!.dataset.weekDate).toBe(tuesday)
  expect(plaque()!.hasAttribute(SCROLLER)).toBe(false)
  layout.resize({ room: 526 })
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
})

it('the limit is the day\'s own first two rows where they are taller than the floor', () => {
  // Rows of 98 px, as a European night prints them at 1280 and wider; the list has a 1 px rule above.
  const rows = (node: Element) => [...node.closest('.plaque-scroll')!.querySelectorAll('[data-fixture-id]')]
  let scrolled = 0
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const at = this.matches('.plaque-scroll [data-fixture-id]') ? 1 + 98 * rows(this).indexOf(this) - scrolled : undefined
    return new DOMRect(0, 289 + (at ?? 0), 512, at === undefined ? 0 : 98)
  })
  const layout = installPlaqueLayout({ room: 486, rest: 289, rows: 3004 })
  const { spine, plaque } = page()
  fireEvent.click(spine(sunday))
  expect(plaque()!.querySelectorAll('[data-fixture-id]').length).toBeGreaterThan(2)
  expect(plaque()!.hasAttribute(SCROLLER)).toBe(false)
  layout.resize({ room: 485 })
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
  // A list the reader has scrolled gives the same answer: its scroll is put back into the figure.
  layout.resize({ room: 486 })
  scrolled = 150
  plaque()!.querySelector('.plaque-scroll')!.scrollTop = 150
  layout.resize({ room: 486 })
  expect(plaque()!.hasAttribute(SCROLLER)).toBe(false)
  layout.resize({ room: 485 })
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
})

it('with no ResizeObserver the plaque is still measured once', () => {
  installPlaqueLayout({ room: 436, rest: 289, rows: 1562 })
  vi.stubGlobal('ResizeObserver', undefined)
  const { spine, plaque } = page()
  fireEvent.click(spine(sunday))
  expect(plaque()!.getAttribute(SCROLLER)).toBe('plaque')
})
