import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SCROLLER } from '../../src/lib/plaqueScroller'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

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
  // The phone's register ends with its last match, with no imprint under it.
  const foot = () => box().closest("[data-layout='phone']") ? 0 : FOOT
  const listRoom = () => named() ? whole() : Math.min(whole(), size.room - size.head - foot())
  const limit = { plaque: () => Math.max(0, size.head + listRoom() + foot() - size.room), list: () => whole() - listRoom() }
  const scroll = (part: 'plaque' | 'list') => Math.min(at[part], limit[part]())
  const part = (node: Element) => node.classList.contains('book-plaque') ? 'plaque' : node.classList.contains('plaque-scroll') ? 'list' : undefined
  const rowTop = (node: HTMLElement) => TOP + size.head - scroll('plaque') - scroll('list') + rows().indexOf(node) * size.row
  const figures = {
    clientHeight: { plaque: () => size.room, list: listRoom }, offsetHeight: { plaque: () => size.room, list: listRoom },
    scrollHeight: { plaque: () => Math.max(size.room, size.head + listRoom() + foot()), list: whole },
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
})

/**
 * Issue 498. The phone's book, whose list and register hand the scroll to each other under a wheel or a finger
 * on the ticket. Two rows under the heading fit from 453 px, and in a window of 513 the list shows 256 px, so
 * it rests at 0, 38, 136, 234 and every 98 px after. The clock is still, so that no finger throws the matches.
 */
describe('the window hands the scroll over under the reader\'s hand', () => {
  const TALL = HEAD + 2 * ROW + 60, SHORT = 300
  let undo: () => void
  beforeEach(() => {
    undo = wideWindow(390, 900)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000)
  })
  afterEach(() => { undo(); vi.useRealTimers() })

  function hand(at = 0) {
    const { layout } = open(TALL)
    const ticket = document.querySelector('.book-ticket')!, boxes = [...document.querySelectorAll<HTMLElement>('.book-plaque, .plaque-scroll')]
    const finger = (clientY: number) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientY })
    // A browser says that a box has scrolled before it lays the next window out.
    const told = () => { for (const box of boxes) fireEvent.scroll(box) }
    layout.read('list', at)
    let y = 700
    return {
      layout,
      wheel: (deltaY: number) => { fireEvent.wheel(ticket, { deltaY }); told() },
      down: () => fireEvent.pointerDown(ticket, finger(y)),
      /** The finger goes up by `px` in `steps`. */
      drag: (px: number, steps = 1) => { for (let step = 0; step < steps; step++) fireEvent.pointerMove(ticket, finger(y -= px / steps)); told() },
      lift: () => fireEvent.pointerUp(ticket, finger(y)),
      rest: () => { act(() => { vi.advanceTimersByTime(1000) }); expect(boxes.map(box => box.style.scrollSnapType)).toEqual(['', '']) },
    }
  }
  /** A drag that has taken the list from `at` on by `px`: its first 10 px are the push that starts it. */
  const dragged = (at: number, px: number) => { const book = hand(at); book.down(); book.drag(10); book.drag(px); return book }

  it('17: a wheel leaves the matches where the window put them, and more wheeling goes on from there', () => {
    const { layout, wheel, rest } = hand(136)
    wheel(38)
    expect(layout.at()).toEqual({ plaque: 0, list: 174 })
    layout.resize(SHORT)
    const given = layout.at()
    expect(layout.named()).toBe(true)
    expect(given.plaque).toBeGreaterThan(300)
    rest()
    expect(layout.at()).toEqual(given)
    wheel(100)
    expect(layout.at().plaque).toBe(given.plaque + 100)
    rest()
    expect((layout.at().plaque + SHORT - HEAD) % ROW).toBe(0)
    expect(layout.at().plaque).toBeGreaterThan(given.plaque)
  })

  it('17: a wheel is let go there and back too', () => {
    const { layout, wheel, rest } = hand(136)
    wheel(30)
    layout.resize(SHORT)
    layout.resize(TALL)
    expect(layout.at()).toEqual({ plaque: 0, list: 166 })
    rest()
    expect(layout.at()).toEqual({ plaque: 0, list: 166 })
  })

  for (const begun of [true, false]) it(`18: one move and four over the same 170 px end alike, by a finger that ${begun ? 'was dragging' : 'had only landed'}`, () => {
    const ends = [1, 4].map(steps => {
      const { layout, down, drag, lift, rest } = begun ? dragged(136, 45) : hand(136)
      if (!begun) down()
      layout.resize(SHORT)
      const given = layout.at().plaque
      drag(170, steps)
      expect(layout.at().plaque).toBe(given + 170)
      lift()
      rest()
      const end = layout.at().plaque
      cleanup()
      return [given, end]
    })
    expect(ends[0]).toEqual(ends[1])
    // The foot of the match nearest where it ended.
    const [given, end] = ends[0]!
    expect(Math.abs(end! - given! - 170)).toBeLessThanOrEqual(ROW / 2)
    expect((end! + SHORT - HEAD) % ROW).toBe(0)
  })

  for (const more of [0, 20]) it(`20: there and back with the finger still, ${more} px more and a lift do not jump to the next match`, () => {
    const { layout, drag, lift, rest } = dragged(0, 15)
    layout.resize(SHORT)
    layout.resize(TALL)
    // The place it left, to the pixel: only being told can say that the scroll was handed over.
    expect(layout.at()).toEqual({ plaque: 0, list: 15 })
    const { matches } = layout.view()
    if (more) drag(more, 4)
    expect(layout.at().list).toBe(15 + more)
    lift()
    rest()
    // jsdom does not snap. A browser has rested the list on a match by the time it is let go.
    expect([layout.at().list, layout.view().matches]).toEqual([15, matches])
  })

  for (const [way, back] of [['one way', false], ['there and back', true]] as const) it(`21: 20 px more, ${way}, rests where a lift at once does, with the first whole match whole`, () => {
    const ends = [0, 20].map(more => {
      const { layout, drag, lift, rest } = dragged(0, 80)
      layout.resize(SHORT)
      if (back) layout.resize(TALL)
      const [first] = layout.view().matches
      if (more) drag(more, 4)
      lift()
      rest()
      expect(layout.view().matches).toContain(first)
      const end = layout.at()
      cleanup()
      return end
    })
    expect(ends[1]).toEqual(ends[0])
    if (back) expect(ends[0]).toEqual({ plaque: 0, list: 80 })
  })

  it('a drag that no window interrupts still goes on to the next match, however short', () => {
    const { layout, lift, rest } = dragged(136, 20)
    lift()
    rest()
    expect(layout.at().list).toBe(234)
  })
})
