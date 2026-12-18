import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SCROLLER } from '../../src/lib/plaqueScroller'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// #484 review, finding 2: a wheel, a finger or a scrolling key on the picture, the heading or the
// ticket moved nothing. jsdom lays nothing out, so the boxes are given a browser's sizes: rows
// 70 px tall in a box 300 px tall, whose first resting place past the top is 50.
const sunday = addDays(SPECIMEN_MONDAY, 6)
const ROW = 70, ROOM = 300
let undo: (() => void)[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const rowsOf = (node: Element) => [...node.closest('.opened-book')!.querySelectorAll('[data-fixture-id]')]
  const scroller = (node: Element) => node.closest(`[${SCROLLER}]`) ?? node.closest('.plaque-scroll')
  const sizes = { clientHeight: () => ROOM, scrollHeight: (node: Element) => rowsOf(node).length * ROW }
  const spies = (['clientHeight', 'scrollHeight'] as const).map(name =>
    vi.spyOn(Element.prototype, name, 'get').mockImplementation(function (this: Element) {
      return this.matches('.book-plaque, .plaque-scroll') && this.closest('[data-layout]') ? sizes[name](this) : 0
    }))
  spies.push(vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (!this.matches('.opened-book [data-fixture-id]')) return new DOMRect(0, 0, 300, ROOM)
    return new DOMRect(0, rowsOf(this).indexOf(this) * ROW - scroller(this)!.scrollTop, 300, ROW)
  }) as never)
  undo.push(() => { for (const spy of spies) spy.mockRestore() })
})
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = []; vi.useRealTimers() })

function open(width: number, box: 'list' | 'register' = 'list') {
  undo.push(wideWindow(width, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />)
  fireEvent.click(view.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!)
  const book = view.container.querySelector<HTMLElement>('.opened-book')!
  const part = (selector: string) => book.querySelector<HTMLElement>(selector)!
  const list = part('.plaque-scroll'), register = part('.book-plaque')
  if (box === 'register') register.setAttribute(SCROLLER, 'plaque')
  else register.removeAttribute(SCROLLER)
  return { book, part, list, register, heading: part('.this-volume h2'), ticket: part('.book-ticket') }
}
const rest = () => act(() => { vi.advanceTimersByTime(1000) })

for (const width of [390, 1000, 1440]) {
  it(`at ${width} px a wheel on the picture, the heading or the ticket moves the list, and rests on a match`, () => {
    const { part, list, register } = open(width)
    for (const selector of ['.book-front', '.plaque-head', '.book-ticket']) {
      list.scrollTop = 0
      // Handled here, so the browser is told not to: fireEvent answers false.
      expect(fireEvent.wheel(part(selector), { deltaY: 100 }), selector).toBe(false)
      // It follows the wheel, with the browser's own snap let go, and settles at a row's foot.
      expect(list.scrollTop).toBe(100)
      expect(list.style.scrollSnapType).toBe('none')
      rest()
      expect(list.scrollTop).toBe(120)
      expect(list.style.scrollSnapType).toBe('')
      expect(register.scrollTop).toBe(0)
    }
  })
}

it('leaves the list\'s own wheel, a sideways wheel and a pinch to the browser', () => {
  const { part, list } = open(390)
  expect(fireEvent.wheel(part('[data-fixture-id]'), { deltaY: 100 })).toBe(true)
  expect(fireEvent.wheel(part('.book-front'), { deltaX: 100, deltaY: 10 })).toBe(true)
  expect(fireEvent.wheel(part('.book-front'), { deltaY: 100, ctrlKey: true })).toBe(true)
  rest()
  expect(list.scrollTop).toBe(0)
})

it('moves the register where the register is what scrolls', () => {
  const { part, list, register } = open(390, 'register')
  fireEvent.wheel(part('.book-front'), { deltaY: 100 })
  rest()
  expect([register.scrollTop, list.scrollTop]).toEqual([120, 0])
  // The heading is inside it there, so the browser scrolls it.
  expect(fireEvent.wheel(part('.this-volume h2'), { deltaY: 100 })).toBe(true)
})

it('scrolling keys on the heading and the ticket move the list, and the ticket keeps Enter and Space', () => {
  const { list, heading, ticket } = open(1440)
  const end = list.querySelectorAll('[data-fixture-id]').length * ROW - ROOM
  for (const from of [heading, ticket]) {
    from.focus()
    const press = (key: string, more = {}) => { const left = fireEvent.keyDown(from, { key, ...more }); return [left, list.scrollTop] }
    expect(press('ArrowDown')).toEqual([false, 50])
    expect(press('ArrowDown')).toEqual([false, 120])
    expect(press('ArrowUp')).toEqual([false, 50])
    expect(press('End')).toEqual([false, end])
    expect(press('Home')).toEqual([false, 0])
    expect(press('PageDown')).toEqual([false, 260])
    expect(press('PageUp')).toEqual([false, 0])
    // Not the browser's own shortcuts, nor a key that does not scroll.
    expect(press('ArrowDown', { metaKey: true })).toEqual([true, 0])
    expect(press('Enter')).toEqual([true, 0])
  }
  expect(fireEvent.keyDown(ticket, { key: ' ' })).toBe(true)
  expect(list.scrollTop).toBe(0)
  expect(fireEvent.keyDown(heading, { key: ' ' })).toBe(false)
  expect(list.scrollTop).toBe(260)
  // The list's keys are the browser's.
  expect(fireEvent.keyDown(list, { key: 'PageDown' })).toBe(true)
})

it('a finger on the ticket moves the list without pressing it, and a tap still closes the book', () => {
  const { list, ticket } = open(390)
  const touch = { pointerId: 7, pointerType: 'touch', isPrimary: true }
  fireEvent.pointerDown(ticket, { ...touch, clientY: 700 })
  fireEvent.pointerMove(ticket, { ...touch, clientY: 690 })
  fireEvent.pointerMove(ticket, { ...touch, clientY: 590 })
  expect(list.scrollTop).toBe(100)
  fireEvent.pointerCancel(ticket, { ...touch, clientY: 590 })
  rest()
  expect(list.scrollTop).toBe(120)
  fireEvent.pointerDown(ticket, { ...touch, clientY: 700 })
  fireEvent.pointerMove(ticket, { ...touch, clientY: 650 })
  fireEvent.pointerUp(ticket, { ...touch, clientY: 650 })
  fireEvent.click(ticket, { detail: 1 })
  expect(document.querySelector('.opened-book')).not.toBeNull()
  // A mouse drags nothing, and a press that does not move is a press.
  list.scrollTop = 0
  fireEvent.pointerDown(ticket, { ...touch, pointerType: 'mouse', clientY: 700 })
  fireEvent.pointerMove(ticket, { ...touch, pointerType: 'mouse', clientY: 600 })
  expect(list.scrollTop).toBe(0)
  fireEvent.pointerDown(ticket, { ...touch, clientY: 700 })
  fireEvent.pointerUp(ticket, { ...touch, clientY: 700 })
  fireEvent.click(ticket, { detail: 1 })
  expect(document.querySelector('.opened-book')).toBeNull()
})

// #484 re-read, finding 10: a second finger took the drag over, the first one's lift was then nobody's,
// and the box was left where it stood with its snap let go.
for (const [box, second, order] of [
  ['list', '.book-front', 'first'], ['list', '.book-front', 'second'], ['list', '[data-fixture-id]', 'first'],
  ['list', '.book-ticket', 'cancel'], ['register', '.book-front', 'first'],
] as const) {
  it(`a second finger on ${second} mid-drag leaves the ${box} on a whole match, its snap its own (${order === 'cancel' ? 'both cancelled' : order + ' finger up first'})`, () => {
    const { part, list, register } = open(390, box)
    const scroller = box === 'list' ? list : register
    const finger = (pointerId: number, clientY: number) => ({ pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientY })
    const front = part('.book-front'), other = part(second)
    fireEvent.pointerDown(front, finger(1, 200))
    fireEvent.pointerMove(front, finger(1, 186))
    fireEvent.pointerMove(front, finger(1, 155))
    expect([scroller.scrollTop, scroller.style.scrollSnapType]).toEqual([31, 'none'])
    fireEvent.pointerDown(other, finger(2, 175))
    // Pinching now: neither finger moves the matches.
    fireEvent.pointerMove(front, finger(1, 100))
    fireEvent.pointerMove(other, finger(2, 260))
    const lifts = [() => fireEvent.pointerUp(front, finger(1, 100)), () => fireEvent.pointerUp(other, finger(2, 260))]
    if (order === 'cancel') for (const [on, id] of [[front, 1], [other, 2]] as const) fireEvent.pointerCancel(on, finger(id, 100))
    else for (const lift of order === 'first' ? lifts : lifts.reverse()) lift()
    rest()
    expect([scroller.scrollTop, scroller.style.scrollSnapType]).toEqual([50, ''])
    // And the next finger alone drags as ever.
    fireEvent.pointerDown(front, finger(1, 200))
    fireEvent.pointerMove(front, finger(1, 190))
    fireEvent.pointerMove(front, finger(1, 120))
    expect(scroller.scrollTop).toBe(120)
    fireEvent.pointerCancel(front, finger(1, 120))
    rest()
    expect([scroller.scrollTop, scroller.style.scrollSnapType]).toEqual([120, ''])
  })
}

it('leaves the sheet, which scrolls as one column, alone', () => {
  const { book, part } = open(700)
  expect(book.dataset.layout).toBeUndefined()
  expect(fireEvent.wheel(part('.opened-photograph'), { deltaY: 100 })).toBe(true)
  expect(fireEvent.keyDown(part('.this-volume h2'), { key: 'PageDown' })).toBe(true)
})
