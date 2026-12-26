import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SCROLLER } from '../../src/lib/plaqueScroller'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const sunday = addDays(SPECIMEN_MONDAY, 6), saturday = addDays(SPECIMEN_MONDAY, 5)
const HEAD = 257, FOOT = 32, ROW = 98, TOP = 164

/**
 * #474 review, finding 32. jsdom lays nothing out, so this is the plaque's layout as arithmetic:
 * a heading, rows of one height and an imprint, in a box `room` px tall. Where the page names
 * the plaque, the list is whole and the plaque scrolls; else the list has what is left. Each
 * box's scroll is clamped to what it can scroll, and a box that cannot scroll reads 0.
 */
function installPlaque(room: number) {
  const size = { room, row: ROW, head: HEAD }, at = { plaque: 0, list: 0 }, observers = new Set<() => void>()
  vi.stubGlobal('ResizeObserver', class {
    private readonly notify: () => void
    constructor(callback: () => void) { this.notify = callback }
    observe() { observers.add(this.notify) }
    disconnect() { observers.delete(this.notify) }
    unobserve() {}
  })
  const box = () => document.querySelector<HTMLElement>('.book-plaque')!
  const rows = () => [...box().querySelectorAll<HTMLElement>('.plaque-scroll [data-fixture-id]')]
  const whole = () => rows().length * size.row
  const named = () => box().getAttribute(SCROLLER) === 'plaque'
  const listRoom = () => named() ? whole() : Math.min(whole(), size.room - size.head - FOOT)
  const limit = { plaque: () => Math.max(0, size.head + listRoom() + FOOT - size.room), list: () => whole() - listRoom() }
  const scroll = (part: 'plaque' | 'list') => Math.min(at[part], limit[part]())
  const part = (node: Element) => node.classList.contains('book-plaque') ? 'plaque' : node.classList.contains('plaque-scroll') ? 'list' : undefined
  const rowTop = (node: HTMLElement) => TOP + size.head - scroll('plaque') - scroll('list') + rows().indexOf(node) * size.row
  const figures = {
    clientHeight: { plaque: () => size.room, list: listRoom }, offsetHeight: { plaque: () => size.room, list: listRoom },
    scrollHeight: { plaque: () => Math.max(size.room, size.head + listRoom() + FOOT), list: whole },
  }
  for (const name of ['clientHeight', 'offsetHeight', 'scrollHeight'] as const)
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) { const own = part(this); return own ? Math.round(figures[name][own]()) : 0 })
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) { const own = part(this); return own ? scroll(own) : 0 })
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, to: number) { const own = part(this); if (own) at[own] = Math.max(0, Math.min(to, limit[own]())) })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const own = part(this)
    if (own) return new DOMRect(0, own === 'plaque' ? TOP : TOP + size.head - scroll('plaque'), 560, figures.clientHeight[own]())
    if (this.matches('.book-plaque .book-imprint')) return new DOMRect(0, TOP + size.head - scroll('plaque') + listRoom(), 560, FOOT)
    return this.matches('.plaque-scroll [data-fixture-id]') ? new DOMRect(0, rowTop(this as HTMLElement), 512, size.row) : new DOMRect()
  })
  return {
    size, at: () => ({ plaque: scroll('plaque'), list: scroll('list') }),
    // Matches whole in view, counted from 1, and how far down the view the first of them is.
    view() {
      const top = Math.max(TOP, TOP + size.head - scroll('plaque')), low = Math.min(TOP + size.room, TOP + size.head - scroll('plaque') + listRoom())
      const seen = rows().map((row, i) => ({ n: i + 1, y: rowTop(row) })).filter(({ y }) => y >= top && y + size.row <= low)
      return { matches: seen.map(({ n }) => n), down: seen[0] && seen[0].y - top }
    },
    read(part: 'plaque' | 'list', to: number) { at[part] = to; fireEvent.scroll(box().matches('.book-plaque') && part === 'plaque' ? box() : box().querySelector('.plaque-scroll')!) },
    resize(next: number) { size.room = next; act(() => { for (const notify of [...observers]) notify() }) },
    named,
  }
}

const clip = document.createElement('style')
beforeEach(() => { clip.textContent = '.book-plaque { overflow-y: auto }'; document.head.append(clip) })
afterEach(() => { cleanup(); clip.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

// Two rows of 98 px under the heading and over the imprint fit from 485 px.
const LIMIT = HEAD + FOOT + 2 * ROW

function open(room: number, date = sunday) {
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const layout = installPlaque(room)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  const spine = (day: string) => fireEvent.click(view.container.querySelector(`.book-spine[data-date="${day}"]`)!)
  spine(date)
  expect(view.container.querySelectorAll('.book-plaque [data-fixture-id]').length).toBeGreaterThan(5)
  return { layout, spine }
}

it('the window shrinks: the plaque takes the scroll with the same match the same way down, and gives it back', () => {
  const { layout } = open(LIMIT + 60)
  layout.read('list', 2 * ROW + 30)
  expect(layout.view()).toEqual({ matches: [4], down: 68 })
  layout.resize(LIMIT - 1)
  expect(layout.named()).toBe(true)
  expect(layout.view()).toEqual({ matches: [4, 5, 6, 7], down: 68 })
  layout.resize(LIMIT + 60)
  expect(layout.named()).toBe(false)
  expect(layout.at()).toEqual({ plaque: 0, list: 2 * ROW + 30 })
})

it('the window grows: the list takes the scroll with the same match the same way down, and gives it back', () => {
  const { layout } = open(300)
  layout.read('plaque', HEAD + 3 * ROW + 20)
  expect(layout.view()).toEqual({ matches: [5, 6], down: 78 })
  layout.resize(LIMIT + 100)
  expect(layout.named()).toBe(false)
  expect(layout.view()).toEqual({ matches: [5, 6], down: 78 })
  expect(layout.at().plaque).toBe(0)
  layout.resize(300)
  expect(layout.at()).toEqual({ plaque: HEAD + 3 * ROW + 20, list: 0 })
})

it('the place is the one before the resize, not the one the resize left behind', () => {
  const { layout } = open(300)
  // At the plaque's foot a taller window pulls the page down and earlier matches into view.
  layout.read('plaque', 1e6)
  const { matches } = layout.view()
  // The browser sends that scroll before it says the box has a new size.
  layout.size.room = LIMIT + 20
  layout.read('plaque', layout.at().plaque)
  layout.resize(LIMIT + 20)
  expect(layout.view().matches[0]).toBe(matches[0])
})

it('rows that change height with the window move under the match, and it stays', () => {
  const { layout } = open(LIMIT + 60)
  layout.read('list', 4 * ROW + 40)
  expect(layout.view()).toEqual({ matches: [6, 7], down: 58 })
  // A European night's rows are 98 px from 1280 px wide and 73 under it.
  layout.size.row = 73
  layout.resize(300)
  expect(layout.named()).toBe(true)
  expect(layout.view()).toEqual({ matches: [6, 7, 8], down: 58 })
})

it('a list still at its top leaves the plaque at its own, unless that takes the first match out of view', () => {
  const { layout } = open(LIMIT + 60)
  layout.resize(LIMIT - 1)
  expect(layout.at().plaque).toBe(0)
  expect(layout.view().matches).toEqual([1, 2])
  layout.resize(LIMIT + 60)
  expect(layout.at()).toEqual({ plaque: 0, list: 0 })
  layout.resize(300)
  expect(layout.at().plaque).toBe(HEAD + ROW - 300)
  expect(layout.view().matches).toEqual([1])
})

it('a book that has just opened is at its top, and so is another volume in the same plaque', () => {
  const { layout, spine } = open(300)
  expect(layout.named()).toBe(true)
  expect(layout.at()).toEqual({ plaque: 0, list: 0 })
  layout.resize(LIMIT + 60)
  layout.read('list', 3 * ROW)
  // The window has shrunk by the time the other volume opens. The place was the first one's.
  layout.size.room = 300
  spine(saturday)
  expect(layout.named()).toBe(true)
  expect(layout.at().plaque).toBe(0)
  layout.read('plaque', HEAD + 2 * ROW)
  spine(sunday)
  expect(layout.at()).toEqual({ plaque: 0, list: 0 })
})

it('under 840 px the sheet scrolls, so neither box is moved', () => {
  clip.textContent = '.book-plaque { overflow-y: visible }'
  const { layout } = open(LIMIT + 60)
  layout.read('list', 2 * ROW)
  layout.resize(300)
  expect(layout.at().plaque).toBe(0)
})

it('a plaque the reader has scrolled gives the same answer as one at its top', () => {
  const { layout } = open(LIMIT - 40)
  layout.read('plaque', 900)
  layout.resize(LIMIT - 1)
  expect(layout.named()).toBe(true)
  expect(layout.at().plaque).toBe(900)
  layout.resize(LIMIT)
  expect(layout.named()).toBe(false)
})

it('the answer does not depend on the state it made, where the sizes are fractions of a pixel', () => {
  const { layout } = open(LIMIT + 60)
  const turned: string[] = []
  for (const head of [257, 257.5]) for (const row of [98, 98.4]) {
    Object.assign(layout.size, { head, row })
    for (let room = LIMIT - 4; room <= LIMIT + 4; room++) {
      const from = [400, 900].map(start => { layout.resize(start); layout.resize(room); return layout.named() })
      const still = layout.named(); layout.resize(room)
      if (from[0] !== from[1] || layout.named() !== still) turned.push(`${head} ${row} ${room}`)
    }
  }
  expect(turned).toEqual([])
}, 60_000) // Its 180 resizes can pass the suite's 20 seconds on a busy machine.
