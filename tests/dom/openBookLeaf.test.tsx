import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import type { BookEditions } from '../../src/components/OpenedBook'
import { PICTURE_FIRST, SCROLLER } from '../../src/lib/plaqueScroller'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

/**
 * #484 re-read, finding 11, and Beni's "Scroll" (18 Dec 2026). jsdom lays nothing out, so this is the
 * phone's leaf as arithmetic, with the sizes a browser gives it at 390 x 400 and 200% type: 296 px under
 * the band, a picture of 74 px while it holds and 154 once it scrolls, a heading of 166, matches from 230
 * px tall, and a ticket of 198 px that is 52 on one line. Each box's scroll is clamped to what it has.
 */
const TOP = 104
const LARGE = { under: 296, picture: 74, whole: 154, head: 166, rows: [230, 300, 230], pass: 198, strip: 52, letter: 16, label: 180 }
const sunday = addDays(SPECIMEN_MONDAY, 6), saturday = addDays(SPECIMEN_MONDAY, 5)

let size = { ...LARGE }, at = { leaf: 0, register: 0, list: 0 }
let observers = new Set<() => void>(), undo: (() => void)[] = []
const clip = document.createElement('style')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  size = { ...LARGE }; at = { leaf: 0, register: 0, list: 0 }; observers = new Set()
  clip.textContent = '.book-plaque { overflow-y: auto }'
  document.head.append(clip)
  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly notify: () => void) {}
    observe() { observers.add(this.notify) }
    disconnect() { observers.delete(this.notify) }
    unobserve() {}
  })
  const one = (selector: string) => document.querySelector<HTMLElement>('.opened-book ' + selector)!
  // Every size below asks for the rows, thousands of times a test, so they are looked up once for each book.
  let found: Element[] = []
  const rows = () => found.length && found.every(row => row.isConnected) ? found : found = [...document.querySelectorAll('.opened-book [data-fixture-id]')]
  const tall = (index: number) => size.rows[index % size.rows.length]!
  const list = () => rows().reduce((sum, _, index) => sum + tall(index), 0)
  const loose = () => one('.book-leaf')?.getAttribute(SCROLLER) === 'leaf', named = () => one('.book-plaque').hasAttribute(SCROLLER)
  const picture = () => loose() ? size.whole : size.picture
  const part = (node: Element) => node.matches('.opened-book .book-leaf') ? 'leaf' : node.matches('.opened-book .book-plaque') ? 'register' : node.matches('.opened-book .plaque-scroll') ? 'list' : undefined
  const room = {
    leaf: () => size.under - (loose() ? size.strip : size.pass),
    register: (): number => loose() ? size.head + list() : Math.max(0, room.leaf() - size.picture),
    list: () => named() ? list() : Math.max(Math.min(160, list()), Math.min(list(), room.register() - size.head)),
  }
  const full = {
    leaf: () => loose() ? size.whole + room.register() : room.leaf(),
    register: () => loose() ? room.register() : Math.max(room.register(), size.head + room.list()),
    list,
  }
  const scroll = (own: keyof typeof at) => Math.min(at[own], full[own]() - room[own]())
  const front = () => TOP - scroll('leaf'), register = () => front() + picture(), head = () => register() - scroll('register')
  const rowTop = (node: Element) => head() + size.head - scroll('list') + rows().slice(0, rows().indexOf(node)).reduce((sum, _, index) => sum + tall(index), 0)
  // The ticket's line: "Back to week", 8 px, and the week, whose words do not wrap, in 358 px.
  const printed = () => Number(one('').style.getPropertyValue('--line-cut') || 1) * (size.label + 8 + size.letter * one('.ticket-week').textContent!.length)
  for (const [name, of] of [['clientWidth', () => 358], ['scrollWidth', () => Math.max(358, Math.ceil(printed()))]] as const)
    vi.spyOn(Element.prototype, name, 'get').mockImplementation(function (this: Element) { return this.matches('.ticket-stock') ? of() : 0 })
  for (const [name, of] of [['clientHeight', room], ['offsetHeight', room], ['scrollHeight', full]] as const)
    vi.spyOn(name === 'offsetHeight' ? HTMLElement.prototype : Element.prototype, name as 'clientHeight', 'get')
      .mockImplementation(function (this: Element) { const own = part(this); return own ? of[own]() : 0 })
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) { const own = part(this); return own ? scroll(own) : 0 })
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, to: number) { const own = part(this); if (own) at[own] = Math.max(0, Math.min(to, full[own]() - room[own]())) })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const box = (y: number, height: number) => new DOMRect(0, y, 390, height), own = part(this)
    if (own) return box({ leaf: TOP, register: register(), list: head() + size.head }[own], room[own]())
    if (this.matches('.opened-book [data-fixture-id]')) return box(rowTop(this), tall(rows().indexOf(this)))
    if (this.matches('.opened-book .book-front')) return box(front(), picture())
    if (this.matches('.opened-book .plaque-head')) return box(head(), size.head)
    return new DOMRect()
  })
})
afterEach(() => { cleanup(); clip.remove(); for (const step of undo.reverse()) step(); undo = []; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

function open(width = 390, { editions, short }: { editions?: BookEditions; short?: boolean } = {}) {
  undo.push(wideWindow(width, 400))
  // wideWindow answers for the width alone, so a test that needs the height asks for it.
  const asked = window.matchMedia
  if (short !== undefined) vi.stubGlobal('matchMedia', (query: string) => query === '(max-height: 640px)' ? { matches: short } : asked(query))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" editions={editions} />)
  const spine = (day: string) => fireEvent.click(view.container.querySelector(`.book-spine[data-date="${day}"]`)!)
  spine(sunday)
  const part = (selector: string) => document.querySelector<HTMLElement>('.opened-book ' + selector)!
  return {
    spine, part,
    scrolls: () => part('.book-leaf').getAttribute(SCROLLER) ?? part('.book-plaque').getAttribute(SCROLLER) ?? 'list',
    /** Where match `n` stands in the leaf: from its top, and up from its foot. */
    match(n: number) { const own = part('.plaque-scroll').querySelectorAll('[data-fixture-id]')[n - 1]!.getBoundingClientRect(); return [own.top - TOP, TOP + part('.book-leaf').clientHeight - own.bottom] },
    resize(next: Partial<typeof LARGE>) { Object.assign(size, next); act(() => { for (const notify of [...observers]) notify() }) },
  }
}

it('opens on its first match, the picture above it, where the register has no room for any', () => {
  const focus = vi.spyOn(HTMLElement.prototype, 'focus')
  const { scrolls, match, part } = open()
  expect(scrolls()).toBe('leaf')
  // 244 px of leaf for a match of 230, at its foot.
  expect(match(1)).toEqual([14, 0])
  expect([at.register, at.list]).toEqual([0, 0])
  // The heading takes focus as ever, and does not pull the leaf back to it.
  expect(document.activeElement).toBe(part('.this-volume h2'))
  expect(focus.mock.calls.at(-1)).toEqual([{ preventScroll: true }])
})

it('shows a first match taller than the leaf from its top', () => {
  size.rows = [300, 260]
  expect(open().match(1)).toEqual([0, -56])
})

it('holds the picture wherever the register has room for one match, and in every other layout', () => {
  // At 100% type the same window gives the register 136 px or more, for matches of 68.
  size = { ...LARGE, picture: 60, pass: 66, head: 120, rows: [68, 98] }
  expect(open().scrolls()).toBe('plaque')
  cleanup()
  size = { ...LARGE, pass: LARGE.under - LARGE.picture - 230 }
  expect(open().scrolls()).toBe('plaque')
  cleanup()
  size.pass++
  expect(open().scrolls()).toBe('leaf')
  cleanup()
  size = { ...LARGE }
  for (const width of [1000, 1440]) { expect(open(width).scrolls()).toBe('plaque'); cleanup() }
})

// #515 cold read, finding 3: at 599 x 540 and 200% type a later match fitted the register and the first
// did not, so the picture held and the book opened with no match whole.
it('asks for room for the match it opens on, whatever fits further down', () => {
  const room = LARGE.under - LARGE.pass - LARGE.picture
  size = { ...LARGE, rows: [room + 1, room] }
  expect(open().scrolls()).toBe('leaf')
  cleanup()
  size = { ...LARGE, rows: [room, room + 1] }
  expect(open().scrolls()).toBe('plaque')
})

it('keeps the reader\'s match as the window and the type change, and asks the same question each time', () => {
  const { scrolls, match, resize, part } = open()
  const leaf = part('.book-leaf')
  leaf.scrollTop += match(4)[0]! - 10
  fireEvent.scroll(leaf)
  expect(match(4)).toEqual([10, 4])
  // A change that leaves the leaf scrolling leaves it where it was.
  resize({})
  expect([scrolls(), match(4)]).toEqual(['leaf', [10, 4]])
  // A taller window: the picture holds again, and the register rests on the match, as the next one is not whole under it.
  resize({ under: 740 })
  expect(scrolls()).toBe('plaque')
  expect(match(4)).toEqual([740 - LARGE.pass - 230, 0])
  resize({ under: 296 })
  expect([scrolls(), match(4)]).toEqual(['leaf', [14, 0]])
  // The answer is the window's, never the state it was asked in.
  const limit = LARGE.pass + LARGE.picture + 230, asked = (from: number) => { resize({ under: from }); resize({ under: limit - 1 }); const below = scrolls(); resize({ under: limit }); return [below, scrolls()] }
  expect([asked(296), asked(900)]).toEqual([['leaf', 'plaque'], ['leaf', 'plaque']])
})

it('opens another volume on its own first match, and leaves no mark when the window is the sheet\'s', () => {
  const { spine, scrolls, match, part } = open()
  part('.book-leaf').scrollTop = 900
  spine(saturday)
  expect(part('.book-leaf').dataset.weekDate).toBe(saturday)
  expect([scrolls(), match(1)]).toEqual(['leaf', [14, 0]])
  act(() => { undo.push(wideWindow(700, 400)); window.dispatchEvent(new Event('resize')) })
  expect(document.querySelector(`.opened-book [${SCROLLER}='leaf']`)).toBeNull()
})

it('a wheel or a key on the ticket moves the leaf, and stops on the picture, the heading and the top of a tall match', () => {
  const { part, match } = open()
  const leaf = part('.book-leaf'), ticket = part('.book-ticket')
  ticket.focus()
  const press = (key: string) => { fireEvent.keyDown(ticket, { key }); act(() => { vi.advanceTimersByTime(1000) }); return leaf.scrollTop }
  const first = LARGE.whole + LARGE.head + 230 - 244
  expect(leaf.scrollTop).toBe(first)
  // The second match is 300 px tall: its top, then its foot, then the third's.
  expect([press('ArrowDown'), match(2)[0]]).toEqual([first + 244, 0])
  expect([press('ArrowDown'), match(2)[1]]).toEqual([first + 300, 0])
  expect([press('ArrowDown'), match(3)[1]]).toEqual([first + 530, 0])
  expect(press('Home')).toBe(0)
  expect(press('ArrowDown')).toBe(LARGE.whole + LARGE.head - 244)
  expect(press('ArrowDown')).toBe(first)
  // On the matches and on the picture the wheel is the browser's: both are in the box.
  expect(fireEvent.wheel(part('.book-front'), { deltaY: 100 })).toBe(true)
  expect(fireEvent.wheel(ticket, { deltaY: 300 })).toBe(false)
  act(() => { vi.advanceTimersByTime(1000) })
  expect([leaf.scrollTop, leaf.style.scrollSnapType]).toEqual([first + 300, ''])
})

// #484 third read, finding 15: the drag kept how far it had moved the register, and on lifting set the leaf
// to that, one match back from where the resize had put it.
for (const [how, steps, lift] of [
  ['lifts at once', [], 'pointerUp'], ['moves a little more', [650, 645, 640, 635], 'pointerUp'], ['is cancelled', [650, 635], 'pointerCancel'],
  ['is joined by a second', [650, 645, 640, 635], 'pointerDown'],
] as const) {
  it(`a window that hands the scroll over under a finger on the ticket keeps its new place when the finger ${how}`, () => {
    const { part, scrolls, resize, match } = open()
    const ticket = part('.book-ticket'), leaf = part('.book-leaf'), register = part('.book-plaque')
    const finger = (clientY: number, pointerId = 1) => ({ pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientY })
    const rest = () => act(() => { vi.advanceTimersByTime(1000) })
    resize({ under: 740 })
    // The second match's foot. It is 300 px tall, and the leaf has 244.
    register.scrollTop = LARGE.head + 530 - register.clientHeight
    fireEvent.scroll(register)
    fireEvent.pointerDown(ticket, finger(700))
    fireEvent.pointerMove(ticket, finger(686))
    fireEvent.pointerMove(ticket, finger(655))
    expect([scrolls(), register.style.scrollSnapType]).toEqual(['plaque', 'none'])
    resize({ under: 296 })
    expect(scrolls()).toBe('leaf')
    expect(match(2)[0]).toBe(0)
    const placed = leaf.scrollTop
    for (const y of steps) fireEvent.pointerMove(ticket, finger(y))
    // It follows the finger from there, by as much as the finger has moved since, its first move included.
    expect(leaf.scrollTop).toBe(placed + 655 - (steps.at(-1) ?? 655))
    if (lift === 'pointerDown') fireEvent.pointerDown(part('.book-front'), finger(300, 2))
    else fireEvent[lift](ticket, finger(steps.at(-1) ?? 655))
    rest()
    expect([leaf.scrollTop, match(2)[0]]).toEqual([placed, 0])
    for (const box of [leaf, register]) expect(box.style.scrollSnapType).toBe('')
    expect(document.querySelector('.opened-book')).not.toBeNull()
    // The next drag is a drag like any other: a short push turns to what comes next.
    fireEvent.pointerCancel(ticket, finger(635)); fireEvent.pointerCancel(part('.book-front'), finger(300, 2))
    fireEvent.pointerDown(ticket, finger(700))
    fireEvent.pointerMove(ticket, finger(686))
    fireEvent.pointerMove(ticket, finger(666))
    fireEvent.pointerCancel(ticket, finger(666))
    rest()
    expect(match(2)[1]).toBe(0)
  })
}

it('a drag that goes on after the window changed still moves the matches', () => {
  const { part, resize, match } = open()
  const ticket = part('.book-ticket')
  const finger = (clientY: number) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientY })
  resize({ under: 740 })
  fireEvent.pointerDown(ticket, finger(700))
  fireEvent.pointerMove(ticket, finger(686))
  fireEvent.pointerMove(ticket, finger(655))
  resize({ under: 296 })
  expect(match(1)[1]).toBe(0)
  for (const y of [650, 500, 360]) fireEvent.pointerMove(ticket, finger(y))
  fireEvent.pointerUp(ticket, finger(360))
  act(() => { vi.advanceTimersByTime(1000) })
  // 290 px on from the first match's foot: the second, 300 px tall, at its own.
  expect(match(2)[1]).toBe(0)
})

// Issue 498, findings 17, 18 and 20, between the register and the leaf: tests/dom/plaquePlace.test.tsx has
// them between the list and the register.
function onTicket() {
  const book = open(), { part, resize } = book
  const ticket = part('.book-ticket'), leaf = part('.book-leaf'), register = part('.book-plaque')
  const finger = (clientY: number) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientY })
  // The clock is still, so that no finger throws the matches.
  vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000)
  resize({ under: 740 })
  register.scrollTop = LARGE.head + 530 - register.clientHeight
  fireEvent.scroll(register)
  let y = 700
  return {
    ...book, leaf, register,
    wheel: (deltaY: number) => { fireEvent.wheel(ticket, { deltaY }); fireEvent.scroll(register) },
    down: () => fireEvent.pointerDown(ticket, finger(y)),
    drag: (px: number, steps = 1) => { for (let step = 0; step < steps; step++) fireEvent.pointerMove(ticket, finger(y -= px / steps)); fireEvent.scroll(register) },
    lift: () => { fireEvent.pointerUp(ticket, finger(y)); act(() => { vi.advanceTimersByTime(1000) }) },
  }
}

it('a wheel on the ticket leaves the leaf on the match the window gave it, not on the picture', () => {
  const { leaf, register, wheel, resize, scrolls } = onTicket()
  wheel(38)
  resize({ under: 296 })
  const given = leaf.scrollTop
  expect([scrolls(), given > LARGE.whole + LARGE.head]).toEqual(['leaf', true])
  act(() => { vi.advanceTimersByTime(1000) })
  expect([leaf.scrollTop, leaf.style.scrollSnapType, register.style.scrollSnapType]).toEqual([given, '', ''])
})

it('one move of a finger takes the leaf as far as four over the same distance', () => {
  const ends = [1, 4].map(steps => {
    const { leaf, down, drag, lift, resize } = onTicket()
    down(); drag(14); drag(31)
    resize({ under: 296 })
    const given = leaf.scrollTop
    drag(170, steps)
    expect(leaf.scrollTop).toBe(given + 170)
    lift()
    const end = leaf.scrollTop
    cleanup()
    return [given, end]
  })
  expect(ends[0]).toEqual(ends[1])
  expect(ends[0]![1]).toBeGreaterThan(ends[0]![0]!)
})

for (const more of [0, 20]) it(`the register gives way to the leaf and back under a still finger, and ${more} px more leaves it where it was`, () => {
  const { register, scrolls, down, drag, lift, resize } = onTicket(), from = register.scrollTop
  down(); drag(14); drag(31)
  resize({ under: 296 })
  expect(scrolls()).toBe('leaf')
  resize({ under: 740 })
  // On the second match's foot again, where the drag set out: that it was handed over has to be said.
  expect([scrolls(), register.scrollTop]).toEqual(['plaque', from])
  if (more) drag(more, 4)
  expect(register.scrollTop).toBe(from + more)
  lift()
  expect([register.scrollTop, register.style.scrollSnapType]).toEqual([from, ''])
})

// Issue 522: with no hand on the book, and Beni's "At its top" (26 Dec 2026) for the 300 px matches, which the
// leaf's 244 px cannot hold. jsdom does not snap, so the place itself has to be one the leaf or the register rests on.
it('the register gives way to the leaf and back, from every match, and the reader\'s match goes with it', () => {
  const { part, match, resize, scrolls } = open(), leaf = part('.book-leaf'), register = part('.book-plaque')
  const many = register.querySelectorAll('[data-fixture-id]').length
  for (let n = 2; n <= many; n++) {
    resize({ under: 740 })
    register.scrollTop += match(n)[0]! - LARGE.picture
    // At the register's end an earlier match is the first whole one.
    const at = [...Array(n).keys()].map(i => i + 1).find(i => match(i)[0]! >= LARGE.picture)!
    fireEvent.scroll(register)
    for (let trip = 0; trip < 2; trip++) {
      resize({ under: 296 })
      expect([scrolls(), at, match(at)]).toEqual(['leaf', at, at % 3 === 2 ? [0, -56] : [14, 0]])
      fireEvent.scroll(leaf)
      resize({ under: 740 })
      expect([scrolls(), at, match(at)[0]! >= LARGE.picture, match(at)[1]! >= 0]).toEqual(['plaque', at, true, true])
      // The foot of this match or of the one after it.
      expect([match(at)[1], match(Math.min(many, at + 1))[1]]).toContain(0)
      fireEvent.scroll(register)
    }
  }
})

// Issue 498, finding 19. A browser that has begun to pan the leaf stops when the register takes the scroll, so
// a finger on the picture or the heading is moved here in both. That the stylesheet leaves it to the page is
// the browser check's to show: `proveBookHandover` in web/scripts/evidence.mjs.
for (const selector of ['.book-front', '.this-volume h2', '.plaque-head']) it(`a finger on ${selector} moves the leaf, and goes on moving the register once the window has grown`, () => {
  const { part, resize, scrolls } = open(), on = part(selector), leaf = part('.book-leaf'), register = part('.book-plaque')
  vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000)
  const finger = (clientY: number, clientX = 200) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientX, clientY })
  const rest = () => act(() => { vi.advanceTimersByTime(1000) })
  leaf.scrollTop = 0
  fireEvent.pointerDown(on, finger(400))
  fireEvent.pointerMove(on, finger(390))
  fireEvent.pointerMove(on, finger(330))
  expect([scrolls(), leaf.scrollTop]).toEqual(['leaf', 60])
  fireEvent.scroll(leaf)
  resize({ under: 740 })
  const given = register.scrollTop
  expect(scrolls()).toBe('plaque')
  fireEvent.pointerMove(on, finger(185))
  expect(register.scrollTop).toBe(given + 145)
  fireEvent.pointerUp(on, finger(185))
  rest()
  expect([leaf.style.scrollSnapType, register.style.scrollSnapType]).toEqual(['', ''])
  expect(register.scrollTop).toBeGreaterThan(given)
})

it('a swipe further across than down, and a finger on a match, are left to the browser in the leaf and the register', () => {
  const { part, resize, scrolls } = open()
  const swipe = (on: HTMLElement, across: number, up: number) => {
    const finger = (clientX: number, clientY: number) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientX, clientY })
    fireEvent.pointerDown(on, finger(300, 400))
    fireEvent.pointerMove(on, finger(300 - across / 2, 400 - up / 2))
    fireEvent.pointerMove(on, finger(300 - across, 400 - up))
    fireEvent.pointerCancel(on, finger(0, 0))
    act(() => { vi.advanceTimersByTime(1000) })
  }
  for (const [under, box] of [[296, 'leaf'], [740, 'plaque']] as const) {
    resize({ under })
    expect(scrolls()).toBe(box)
    const from = { ...at }
    swipe(part('.book-front'), 120, 40)
    swipe(part('.this-volume h2'), 60, 55)
    swipe(part('[data-fixture-id]'), 0, 120)
    expect(at).toEqual(from)
  }
})

// #484 third read, finding 14: the week was let pass once it was no taller than "Back to week", and
// two small lines of it are no taller than one large one.
it('prints the ticket\'s line at the largest size its words fit without wrapping, and only there', () => {
  const { part, resize } = open(), cut = () => part('').style.getPropertyValue('--line-cut')
  // Eight letters of 16 px beside a label of 180: 316 px of 358.
  expect(part('.ticket-week').textContent).toHaveLength(8)
  // A browser reports every size it is asked to watch once, before the first paint.
  resize({})
  expect(cut()).toBe('1')
  resize({ letter: 25 })
  expect(cut()).toBe('0.9')
  // As wide as "Dec 28, 2026–Jan 3, 2027" is at 200%, and then at 300%: 579 px, and 865.
  resize({ letter: 391 / 8 })
  expect(cut()).toBe('0.6')
  resize({ letter: 587 / 8, label: 270 })
  expect(cut()).toBe('0.4')
  // The exit says where it goes and which week, whatever size it is printed at.
  expect(part('.book-ticket').textContent).toBe('Back to week' + part('.ticket-week').textContent)
  resize({ letter: 16, label: 180 })
  expect(cut()).toBe('1')
  resize({ under: 900 })
  resize({})
  expect(cut()).toBe('')
})

// Browse to Apply (Living Editions, step 3) puts a strip under the picture, so at 390 x 400 its register has
// no room for a match at 100% type either. The window is what is short there, not the type large.
it('opens a book with editions on its picture and strip in a short window, and on its first match in larger type', () => {
  const editions: BookEditions = { opened: () => () => {}, Front: () => <div className="book-front" />, Stub: () => null }
  const small = { ...LARGE, pass: 66, head: 120, rows: [68, 98] }
  size = { ...small, picture: 216, whole: 264 }
  const first = open(390, { editions, short: true })
  expect(first.scrolls()).toBe('leaf')
  expect(first.part('.book-leaf').hasAttribute(PICTURE_FIRST)).toBe(true)
  expect([at.leaf, first.match(1)[0]]).toEqual([0, 384])
  // The reader's place is theirs once they have moved.
  act(() => { first.part('.book-leaf').scrollTop = 150; fireEvent.scroll(first.part('.book-leaf')) })
  first.resize({ under: 300 })
  expect(at.leaf).toBe(150)
  cleanup()
  // The same book without them is as it was.
  size = { ...small, picture: 216, whole: 264 }
  at = { leaf: 0, register: 0, list: 0 }
  const plain = open(390, { short: true })
  expect([plain.scrolls(), plain.part('.book-leaf').hasAttribute(PICTURE_FIRST)]).toEqual(['leaf', false])
  expect(plain.match(1)[1]).toBe(0)
  cleanup()
  // Larger type is the rule above: the first match, whole or from its top.
  size = { ...LARGE }
  at = { leaf: 0, register: 0, list: 0 }
  const large = open(390, { editions, short: true })
  expect([large.scrolls(), large.part('.book-leaf').hasAttribute(PICTURE_FIRST)]).toEqual(['leaf', false])
  expect(large.match(1)).toEqual([14, 0])
  cleanup()
  size = { ...small, picture: 216, whole: 264 }
  at = { leaf: 0, register: 0, list: 0 }
  expect(open(390, { editions, short: false }).part('.book-leaf').hasAttribute(PICTURE_FIRST)).toBe(false)
})
