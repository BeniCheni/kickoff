import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import { FixturesPage } from '../../src/components/FixturesPage'
import { PosterRack } from '../../src/components/PosterRack'
import { strong } from '../../src/lib/decorationFrames'
import { strongScheduler } from '../../src/lib/decorativeTime'
import { FIRST_HOLD, CROSS, HOLD } from '../../src/lib/rackRotation'
import { useMotionController } from '../../src/lib/useMotionController'
import { bookWeek, posterBooks } from '../../src/lib/lensSelectors'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { addDays, startOfWeek, weekdayShort } from '../../src/lib/time'
import { hiddenTabRig, installMatchMedia, intersectionRig, popTo, popKeeping } from './rig'

const all = new Set(COMPETITION_KEYS)
// Three specimen weeks in the committed files' place, loaded by the reader before anything
// below reads it: a day of 26 kickoffs in more than one competition, a Sunday, and two weeks
// running with Premier League books are what the cases need, and a valid sync promises none of
// them, least of all in the close season (#402). The pages print the specimen sync's stamp.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 1, 2]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 1, 2]).meta }))
const date = [...BY_DATE].find(([, day]) => day.length >= 26 && new Set(day.map(f => f.competition)).size > 1)![0]
const books = posterBooks(bookWeek(startOfWeek(date), BY_DATE, META.window), all)
function Rack() {
  const { motion, toggle } = useMotionController()
  return <><button onClick={toggle}>Band {motion}</button><PosterRack books={books} now={META.lastSyncAt}
    resting={books[0]!.date} motion={motion} toggleMotion={toggle} /></>
}
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
// The strong-effect scheduler is one module-level object for the whole file. A Rack
// unmounted by the setup file's cleanup, which runs after the timers above are real
// again, releases its ticket at the real performance.now(), and the scheduler then
// holds its quiet interval until that real time plus 400 ms. Each test's fake clock
// starts at 0, so in a worker running longer than a first hold, the next test's
// crossing would wait. Every importer shares this object, so giving it a fresh
// scheduler's methods gives each test its own state.
beforeEach(() => { Object.assign(strong, strongScheduler()) })

it.each(['hover', 'focus', 'touch'])('suspends the remaining hold while the reader uses %s', method => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const rack = v.getByRole('region')
  const marker = rack.querySelector<HTMLElement>('.rack-marker')!
  advance(1500)
  if (method === 'hover') fireEvent.pointerOver(rack)
  if (method === 'focus') fireEvent.focus(marker)
  if (method === 'touch') fireEvent.touchStart(rack)
  // A mouse resting on the Rack keeps the hint that names its inputs; focus and a finger put it away.
  expect(rack.querySelector('.rack-hint')?.hasAttribute('data-hidden')).toBe(method !== 'hover')
  expect(rack.querySelector('.rack-faces')?.getAttribute('aria-live')).toBe('polite')
  advance(20000)
  expect(marker.getAttribute('aria-current')).toBe('true')
  expect(document.documentElement.dataset.motion).toBe('on')
  if (method === 'hover') fireEvent.pointerOut(rack)
  if (method === 'focus') fireEvent.blur(marker)
  if (method === 'touch') { fireEvent.touchEnd(rack, { touches: [] }); advance(HOLD) }
  // 2500 ms of the first hold were left when the reader arrived.
  advance(FIRST_HOLD - 1500 - 1)
  expect(rack.querySelector('[data-crossing]')).toBeNull()
  advance(2)
  expect(rack.querySelector('[data-crossing]')).toBeTruthy()
})

const rackButton = (v: ReturnType<typeof render>) => v.container.querySelector<HTMLButtonElement>('.rack-stop')!
const rackWord = (v: ReturnType<typeof render>) => rackButton(v).querySelector('.motion-when-on')!.textContent

it.each(['pointer', 'touch', 'focus'])('a single Pause stops the Rack for the visit after %s arrives first, and leaves motion on', method => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const stop = rackButton(v)
  const shown = () => v.container.querySelector('.rack-marker[aria-current]')
  const first = shown()
  expect(rackWord(v)).toBe('Pause')
  if (method === 'pointer') fireEvent.pointerOver(stop)
  if (method === 'touch') fireEvent.touchStart(stop)
  if (method === 'focus') fireEvent.focus(stop)
  fireEvent.click(stop)
  expect(rackWord(v)).toBe('Play')
  expect(v.getByText('Band on')).toBeTruthy()
  expect(document.documentElement.dataset.motion).toBe('on')
  expect(localStorage.getItem('kickoff-motion')).toBeNull()
  // Nothing the reader does with the pointer, a finger or focus starts it again.
  if (method === 'pointer') fireEvent.pointerOut(v.getByRole('region'))
  if (method === 'touch') fireEvent.touchEnd(v.getByRole('region'), { touches: [] })
  if (method === 'focus') fireEvent.blur(stop)
  advance(60000)
  expect(shown()).toBe(first)
  expect(v.container.querySelector('[data-crossing]')).toBeNull()
})

it('Play resumes from the book shown with a fresh hold, and a remount in the same visit stays paused', () => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const stop = rackButton(v)
  const markers = v.container.querySelectorAll<HTMLButtonElement>('.rack-marker')
  advance(FIRST_HOLD + CROSS + 1000)
  expect(markers[1]!.getAttribute('aria-current')).toBe('true')
  fireEvent.click(stop)
  advance(30000)
  fireEvent.click(stop)
  expect(rackWord(v)).toBe('Pause')
  expect(markers[1]!.getAttribute('aria-current')).toBe('true')
  expect(v.container.querySelector<HTMLElement>('.rack-marker[aria-current] .rack-hold')?.style.animationDelay).toBe('0ms')
  advance(HOLD - 1)
  expect(v.container.querySelector('[data-crossing]')).toBeNull()
  advance(2)
  expect(v.container.querySelector('[data-crossing]')).toBeTruthy()
  // Paused again, then the Rack goes away and comes back in the same document, as the
  // Table and back does: the pause is the visit's, not the component's.
  fireEvent.click(stop)
  v.unmount()
  const again = render(<Rack />)
  expect(rackWord(again)).toBe('Play')
  advance(FIRST_HOLD + HOLD + 1)
  expect(again.container.querySelector('[data-crossing]')).toBeNull()
  // Nothing was stored for any of it.
  expect(localStorage.getItem('kickoff-motion')).toBeNull()
  fireEvent.click(rackButton(again))
  expect(rackWord(again)).toBe('Pause')
  advance(HOLD + 1)
  expect(again.container.querySelector('[data-crossing]')).toBeTruthy()
})

it('a new week keeps the Pause, and the band releases it even while the Rack is away', () => {
  vi.useFakeTimers()
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  // FixturesPage keys the Rack by its week and books, so a new key is a new week's Rack.
  const v = render(<Rack key="this week" />)
  fireEvent.click(rackButton(v))
  v.rerender(<Rack key="next week" />)
  expect(rackWord(v)).toBe('Play')
  advance(FIRST_HOLD + HOLD + 1)
  expect(v.container.querySelector('[data-crossing]')).toBeNull()
  expect(setItem).not.toHaveBeenCalled()
  // On the Table the Rack is gone; the band stops motion and starts it again.
  v.unmount()
  function Band() {
    const { motion, toggle } = useMotionController()
    return <button onClick={toggle}>Band {motion}</button>
  }
  const table = render(<Band />)
  fireEvent.click(table.getByText('Band on'))
  fireEvent.click(table.getByText('Band off'))
  table.unmount()
  expect(setItem.mock.calls.map(([, value]) => value)).toEqual(['off', 'on'])
  // Back on Fixtures, the preference has ruled: the Rack turns.
  const back = render(<Rack key="next week" />)
  expect(rackWord(back)).toBe('Pause')
  advance(FIRST_HOLD + 1)
  expect(back.container.querySelector('[data-crossing]')).toBeTruthy()
})

it('suspends mid-crossing while hidden or outside the viewport, resuming without catch-up', () => {
  vi.useFakeTimers()
  const visibility = hiddenTabRig()
  const intersection = intersectionRig()
  const v = render(<Rack />)
  const rack = v.getByRole('region')
  const marker = rack.querySelector('.rack-marker')!
  intersection.set(rack, true)
  advance(FIRST_HOLD + 900)
  expect(rack.querySelector('[data-crossing="auto"]')).toBeTruthy()
  visibility.set(true)
  advance(60000)
  intersection.set(rack, false)
  visibility.set(false)
  advance(60000)
  expect(marker.getAttribute('aria-current')).toBe('true')
  intersection.set(rack, true)
  advance(510)
  expect(marker.getAttribute('aria-current')).toBe('true')
  advance(90)
  expect(marker.hasAttribute('aria-current')).toBe(false)
  visibility.restore()
  intersection.restore()
})

it('draws hold progress from active time and suspends the line outside the viewport', () => {
  vi.useFakeTimers()
  const visibility = hiddenTabRig()
  const intersection = intersectionRig()
  const v = render(<Rack />)
  const rack = v.getByRole('region')
  const line = () => rack.querySelector<HTMLElement>('.rack-marker[aria-current] .rack-hold')
  intersection.set(rack, true)
  expect(line()?.style.animationDuration).toBe(FIRST_HOLD + 'ms')
  advance(3000)
  intersection.set(rack, false)
  expect(line()?.style.animationPlayState).toBe('paused')
  advance(60000)
  intersection.set(rack, true)
  expect(line()?.style.animationDelay).toBe('-3000ms')
  advance(FIRST_HOLD - 3000 + 100)
  expect(line()).toBeNull()
  advance(CROSS)
  expect(line()?.style.animationDuration).toBe(HOLD + 'ms')
  fireEvent.focus(rack.querySelector('.rack-marker')!)
  expect(line()).toBeNull()
  visibility.restore()
  intersection.restore()
})

it.each([false, true])('with motion off the button is the band’s Start motion, and reduced motion (%s) is respected', reduced => {
  installMatchMedia({ reducedMotion: reduced })
  vi.useFakeTimers()
  const v = render(<Rack />)
  const stop = rackButton(v)
  expect(stop.hasAttribute('aria-pressed')).toBe(false)
  expect(stop.querySelector('.motion-when-off')!.textContent).toBe('Start motion')
  if (reduced) {
    expect(document.documentElement.dataset.motion).toBe('off')
    advance(18000)
    expect(v.container.querySelector('.rack-marker')?.getAttribute('aria-current')).toBe('true')
    fireEvent.click(stop)
    // Start under reduced motion is the band's rule: for this visit, never stored.
    expect(document.documentElement.dataset.motion).toBe('on')
    expect(localStorage.getItem('kickoff-motion')).toBeNull()
  } else {
    fireEvent.click(stop)
    expect(rackWord(v)).toBe('Play')
    fireEvent.click(v.getByText('Band on'))
    expect(localStorage.getItem('kickoff-motion')).toBe('off')
    advance(18000)
    expect(v.container.querySelector('.rack-marker')?.getAttribute('aria-current')).toBe('true')
    fireEvent.click(stop)
    expect(localStorage.getItem('kickoff-motion')).toBe('on')
  }
  expect(v.getByText('Band on')).toBeTruthy()
  // Once motion is on, the Rack's button is Pause, whatever it read before motion stopped.
  expect(rackWord(v)).toBe('Pause')
  advance(FIRST_HOLD + 1600)
  expect(v.container.querySelector('.rack-marker')?.hasAttribute('aria-current')).toBe(false)
})

it('commits a horizontal drag, springs back below threshold, and ignores vertical travel', () => {
  const v = render(<Rack />)
  const faces = v.container.querySelector('.rack-faces')!
  const first = v.container.querySelector('.rack-marker')!
  function drag(dx: number, dy: number) {
    const at = (x: number, y: number) => ({ pointerType: 'touch', pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y })
    fireEvent.pointerDown(faces, at(100,100))
    fireEvent.pointerMove(faces, at(100 + dx,100 + dy))
    fireEvent.pointerUp(faces, at(100 + dx,100 + dy))
  }
  drag(-9, 0)
  expect(first.getAttribute('aria-current')).toBe('true')
  drag(-80, 180)
  expect(first.getAttribute('aria-current')).toBe('true')
  drag(-60, 0)
  expect(first.hasAttribute('aria-current')).toBe(false)
})

it.each(['pointer', 'touch'])('gives a committed swipe one fresh hold when the %s release comes first', first => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const rack = v.getByRole('region')
  const faces = v.container.querySelector('.rack-faces')!
  const at = (x: number) => ({ pointerType: 'touch', pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: 100 })
  advance(1000)
  fireEvent.touchStart(faces)
  fireEvent.pointerDown(faces, at(200))
  fireEvent.pointerMove(faces, at(140))
  if (first === 'pointer') { fireEvent.pointerUp(faces, at(140)); fireEvent.touchEnd(faces, { touches: [] }) }
  else { fireEvent.touchEnd(faces, { touches: [] }); fireEvent.pointerUp(faces, at(140)) }
  expect(v.container.querySelector('.rack-marker[aria-current]')).toBe(v.container.querySelectorAll('.rack-marker')[1])
  expect(rack.querySelector<HTMLElement>('.rack-marker[aria-current] .rack-hold')?.style.animationPlayState).toBe('running')
  // One hold from the release, not the finger's wait and then a hold.
  advance(HOLD - 1)
  expect(v.container.querySelector('[data-crossing]')).toBeNull()
  advance(2)
  expect(v.container.querySelector('[data-crossing]')).toBeTruthy()
})

it('opens all rows, keeps the resting marker, focuses the heading and restores the opener', () => {
  window.history.replaceState(null, '', '?date=' + date)
  const v = render(<FixturesPage lens="poster" today={date} motion="off" />)
  const spine = v.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${date}"]`)!
  const marker = v.container.querySelector('[aria-current="true"]')
  fireEvent.click(spine)
  expect(document.activeElement).toBe(v.container.querySelector('.opened-book h2'))
  expect(v.container.querySelectorAll('.opened-book [data-fixture-id]')).toHaveLength(BY_DATE.get(date)!.length)
  expect(v.container.querySelector('.more-stories,.week-gap,.shelf-note')).toBeNull()
  expect(spine.dataset.reading).toBe('true')
  expect(v.container.querySelector('[aria-current="true"]')).toBe(marker)
  expect(location.search).toBe('?date=' + date)
  fireEvent.click(v.container.querySelector('.book-back')!)
  expect(document.activeElement).toBe(spine)
})

it('follows a corrected request clock during the first hold and starts from that cover', () => {
  vi.useFakeTimers()
  const renderRack = (rest: number) => <PosterRack books={books} now={META.lastSyncAt} resting={books[rest]!.date} motion="on" />
  const v = render(renderRack(0))
  advance(300)
  v.rerender(renderRack(1))
  const center = () => v.container.querySelector<HTMLElement>('.rack-slide[data-position="center"]')!.dataset.date
  expect(center()).toBe(books[1]!.date)
  advance(FIRST_HOLD - 200)
  expect(center()).toBe(books[1]!.date)
  advance(1600)
  expect(center()).toBe(books[2]?.date ?? 'register')
})

it('holds the opened week across an unpinned Sunday rollover, and gives focus back on closing', () => {
  const sunday = [...BY_DATE.keys()].find(d => weekdayShort(d) === 'Sun')!
  const v = render(<FixturesPage lens="poster" today={sunday} motion="off" />)
  const spine = v.container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${sunday}"]`)!
  fireEvent.click(spine)
  v.rerender(<FixturesPage lens="poster" today={addDays(sunday, 1)} motion="off" />)
  expect(v.container.querySelector('.opened-book [data-week-date]')?.getAttribute('data-week-date')).toBe(sunday)
  expect(location.search).toBe('')
  fireEvent.click(v.container.querySelector('.book-back')!)
  expect(v.container.querySelector(`.book-spine[data-date="${sunday}"]`)).toBeNull()
  expect(document.activeElement).toBe(v.container.querySelector('.rack-slide[data-position="center"] .rack-face-hit, .week-row button'))
  expect(location.search).toBe('')
})

it('takes the muted spine to its real date with the current filters and league', () => {
  const start = [...BY_DATE.keys()].find(d => {
    const week = bookWeek(startOfWeek(d), BY_DATE, META.window)
    const next = bookWeek(addDays(startOfWeek(d), 7), BY_DATE, META.window)
    return [week, next].every(w => posterBooks(w, new Set(['pl'])).length > 0)
  })!
  window.history.replaceState(null, '', '?only=pl&league=ucl&date=' + start)
  const v = render(<FixturesPage lens="poster" today={start} motion="off" />)
  const next = v.container.querySelector<HTMLButtonElement>('.book-spine[data-upcoming]')!
  const expected = next.dataset.date
  fireEvent.click(next)
  const params = new URLSearchParams(location.search)
  expect([params.get('date'), params.get('only'), params.get('league')]).toEqual([expected,'pl','ucl'])
  expect(v.container.querySelector('.opened-book')).toBeNull()
})

it('waits for growth, keeps a surviving filtered volume and closes on removal, navigation or lens change', () => {
  vi.useFakeTimers()
  const url = '?date=' + date
  window.history.replaceState(null, '', url)
  const v = render(<FixturesPage lens="poster" today={date} motion="on" />)
  const open = () => fireEvent.click(v.container.querySelector(`.book-spine[data-date="${date}"]`)!)
  const opened = () => v.container.querySelector('.opened-book')
  const faceBounds = new DOMRect(30, 70, 330, 413)
  vi.spyOn(v.container.querySelector('.rack-slide[data-position="center"]')!, 'getBoundingClientRect').mockReturnValue(faceBounds)
  open()
  const stock = v.container.querySelector<HTMLElement>('.opening-stock')!
  expect([stock.style.left, stock.style.top, stock.style.width, stock.style.height]).toEqual(['30px','70px','330px','413px'])
  advance(219)
  expect(opened()).toBeNull()
  advance(1)
  expect(opened()).toBeTruthy()
  v.rerender(<FixturesPage lens="poster" today={date.slice(0,8) + '28'} motion="on" />)
  expect(opened()).toBeTruthy()
  // The filter changes under the open book, whose history entry is kept (gallery PR 2: an
  // open book is one entry, and a popstate to an entry without it is Back, which closes).
  act(() => popKeeping(url + '&only=' + BY_DATE.get(date)![0]!.competition))
  expect(opened()?.querySelector('.week-hidden')).toBeTruthy()
  act(() => popTo(url + '&only='))
  expect(opened()).toBeNull()
  act(() => popTo(url))
  expect(opened()).toBeNull()
  open(); advance(220)
  act(() => popTo('?date=2000-01-01'))
  expect(opened()).toBeNull()
  act(() => popTo(url))
  open(); advance(220)
  v.rerender(<FixturesPage lens="ledger" today={date} motion="on" />)
  v.rerender(<FixturesPage lens="poster" today={date} motion="on" />)
  expect(opened()).toBeNull()
})

it('opens an offscreen shelf at once, and switches volumes without remounting the week', () => {
  const v = render(<FixturesPage lens="poster" today={date} motion="on" />)
  const face = v.container.querySelector('.rack-slide[data-position="center"]')!
  const bounds = vi.spyOn(face, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, -500, 330, 413))
  const spines = v.container.querySelectorAll<HTMLButtonElement>('.book-spine:not([data-upcoming])')
  fireEvent.click(spines[0]!)
  expect(v.container.querySelector('.book-growth')).toBeNull()
  expect(v.container.querySelector('.opened-book [data-week-date]')?.getAttribute('data-week-date')).toBe(spines[0]!.dataset.date)
  bounds.mockReturnValue(new DOMRect(30, 80, 330, 413))
  fireEvent.click(spines[1]!)
  expect(v.container.querySelector('.book-growth,.poster-week')).toBeNull()
  expect(v.container.querySelector('.opened-book [data-week-date]')?.getAttribute('data-week-date')).toBe(spines[1]!.dataset.date)
  expect(document.activeElement).toBe(v.container.querySelector('.opened-book h2'))
})

it('restores focus to the dated spine when a motion change hides the opening face', () => {
  const v = render(<FixturesPage lens="poster" today={date} motion="off" />)
  const marker = v.container.querySelector<HTMLButtonElement>('.rack-marker:not([aria-current])')!
  fireEvent.click(marker)
  const opener = v.container.querySelector<HTMLButtonElement>('.rack-slide[data-position="center"] .rack-face-hit')!
  const opened = opener.parentElement!.dataset.date
  fireEvent.click(opener)
  v.rerender(<FixturesPage lens="poster" today={date} motion="on" />)
  fireEvent.click(v.container.querySelector('.book-back')!)
  expect(document.activeElement).toBe(v.container.querySelector(`.book-spine[data-date="${opened}"]`))
})

it('takes Register focus to the current Table tab and preserves the selected league', () => {
  window.history.replaceState(null, '', '?date=' + date + '&league=pl')
  const v = render(<App />)
  fireEvent.click(v.container.querySelector('.rack-marker:last-child')!)
  fireEvent.click(v.container.querySelector('.rack-slide[data-position="center"] .rack-face-hit')!)
  expect(document.activeElement).toBe(v.container.querySelector('.imprint-tabs [aria-current="page"]'))
  expect(document.activeElement?.textContent).toBe('Table')
  expect(new URLSearchParams(location.search).get('league')).toBe('pl')
})

it('crosses from the last book back to the first and keeps turning', () => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const markers = v.container.querySelectorAll<HTMLButtonElement>('.rack-marker')
  const shown = () => [...markers].findIndex(marker => marker.hasAttribute('aria-current'))
  advance(FIRST_HOLD + (markers.length - 1) * (CROSS + HOLD) - 1)
  expect(shown()).toBe(markers.length - 1)
  advance(1)
  expect(v.container.querySelector('[data-crossing="auto"]')).toBeTruthy()
  advance(CROSS)
  expect(shown()).toBe(0)
  // Two whole loops later it is still turning.
  advance(2 * markers.length * (CROSS + HOLD) + HOLD + CROSS)
  expect(shown()).toBe(1)
})

it('shows a chosen book with a fresh hold and loops on from it', () => {
  vi.useFakeTimers()
  const v = render(<Rack />)
  const markers = v.container.querySelectorAll<HTMLButtonElement>('.rack-marker')
  advance(FIRST_HOLD + 500)
  const target = markers[markers.length - 1]!
  fireEvent.click(target)
  expect(target.getAttribute('aria-current')).toBe('true')
  expect(target.querySelector<HTMLElement>('.rack-hold')?.style.animationDuration).toBe(HOLD + 'ms')
  advance(HOLD - 1)
  expect(target.getAttribute('aria-current')).toBe('true')
  advance(1 + CROSS)
  expect(markers[0]!.getAttribute('aria-current')).toBe('true')
})

it('waits for the strong ticket and the quiet interval before starting an automatic crossing', () => {
  vi.useFakeTimers()
  const view = render(<Rack />)
  const rack = view.container.querySelector('.rack-faces')!
  const ornament = document.createElement('canvas')
  ornament.className = 'poster-ornament'
  rack.append(ornament)
  advance(FIRST_HOLD - 100)
  const start = performance.now()
  const foil = strong.request('foil', 1400)
  strong.advance(start)
  expect(foil.progress(start)).toBe(0)
  advance(1799)
  expect(rack.hasAttribute('data-crossing')).toBe(false)
  advance(32)
  expect(rack.getAttribute('data-crossing')).toBe('auto')
})

it('keeps the granted crossing ticket on repeated visible samples', () => {
  vi.useFakeTimers()
  const view = render(<Rack />)
  const rack = view.container.querySelector('.rack-faces')!
  const ornament = document.createElement('canvas')
  ornament.className = 'poster-ornament'
  rack.append(ornament)
  const marker = view.container.querySelector('.rack-marker[aria-current]')!
  advance(FIRST_HOLD)
  expect(rack.getAttribute('data-crossing')).toBe('auto')
  for (let i = 0; i < 15; i++) {
    advance(100)
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  }
  expect(marker.hasAttribute('aria-current')).toBe(false)
  advance(320)
  expect(rack.hasAttribute('data-crossing')).toBe(false)
})

describe('after a ticket released on the real clock', () => {
  // What the Rack's cleanup does in a worker that has run for a minute: it
  // releases a granted ticket at real time 60,000 ms, so the shared scheduler
  // stays quiet until 60,400 ms. The file's beforeEach runs after this.
  beforeAll(() => {
    const ticket = strong.request('auto', 1800)
    strong.advance(59000)
    ticket.cancel(60000)
  })

  it('grants the next test its first ticket at once', () => {
    const ticket = strong.request('auto', 1800)
    try {
      strong.advance(0)
      expect(ticket.progress(0)).toBe(0)
    } finally {
      ticket.cancel(0)
    }
  })
})

it('labels each marker with its weekday or REG, and keeps the full title as its name', () => {
  const v = render(<Rack />)
  const markers = [...v.container.querySelectorAll<HTMLButtonElement>('.rack-marker')]
  const labels = markers.map(marker => marker.textContent)
  expect(labels.at(-1)).toBe('REG')
  expect(new Set(labels).size).toBe(labels.length)
  for (const marker of markers) {
    expect(marker.textContent).toMatch(/^(MON|TUE|WED|THU|FRI|SAT|SUN|REG)$/)
    // The printed word is inside the name a voice user would say (WCAG 2.5.3).
    expect(marker.getAttribute('aria-label')!.toUpperCase()).toContain(marker.textContent!)
    expect(marker.getAttribute('aria-label')).toMatch(/^The /)
  }
})

describe('a Rack a mouse and a keyboard can drive', () => {
  const shown = (v: ReturnType<typeof render>) =>
    [...v.container.querySelectorAll('.rack-marker')].findIndex(marker => marker.hasAttribute('aria-current'))

  it('steps with previous and next, each named for the book it will show', () => {
    vi.useFakeTimers()
    const v = render(<Rack />)
    const count = v.container.querySelectorAll('.rack-marker').length
    const previous = v.container.querySelector<HTMLButtonElement>('.rack-step[data-step="previous"]')!
    const next = v.container.querySelector<HTMLButtonElement>('.rack-step[data-step="next"]')!
    expect(previous.getAttribute('aria-label')).toBe('Previous book, The Register, La Liga table')
    expect(next.getAttribute('aria-label')).toMatch(new RegExp(`^Next book, .*, 2 of ${count}$`))
    fireEvent.click(previous)
    expect(shown(v)).toBe(count - 1)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(shown(v)).toBe(1)
    // A step is a choice: the book gets a fresh 5 s hold. The pointer is not over the Rack.
    fireEvent.pointerLeave(v.getByRole('region'))
    advance(HOLD - 1)
    expect(shown(v)).toBe(1)
    advance(1 + CROSS)
    expect(shown(v)).toBe(2)
  })

  it('takes ← and → only while focus is inside the Rack, and leaves modified keys to the browser', () => {
    const v = render(<><input aria-label="Search" /><Rack /></>)
    const marker = v.container.querySelector<HTMLButtonElement>('.rack-marker')!
    marker.focus()
    expect(fireEvent.keyDown(marker, { key: 'ArrowRight' })).toBe(false)
    expect(shown(v)).toBe(1)
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    expect(shown(v)).toBe(v.container.querySelectorAll('.rack-marker').length - 1)
    expect(fireEvent.keyDown(marker, { key: 'ArrowRight', altKey: true })).toBe(true)
    expect(fireEvent.keyDown(marker, { key: 'ArrowRight', metaKey: true })).toBe(true)
    const field = v.getByRole('textbox', { name: 'Search' })
    field.focus()
    expect(fireEvent.keyDown(field, { key: 'ArrowRight' })).toBe(true)
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(shown(v)).toBe(v.container.querySelectorAll('.rack-marker').length - 1)
  })

  it('steps one book per horizontal trackpad gesture, and never holds a vertical wheel', () => {
    vi.useFakeTimers()
    const v = render(<Rack />)
    const faces = v.container.querySelector('.rack-faces')!
    // A vertical scroll passes through to the page.
    expect(fireEvent.wheel(faces, { deltaX: 4, deltaY: 60 })).toBe(true)
    expect(shown(v)).toBe(0)
    // One gesture: many small events, one step once the travel passes the threshold.
    for (let i = 0; i < 12; i++) { expect(fireEvent.wheel(faces, { deltaX: 15, deltaY: 2 })).toBe(false); advance(16) }
    expect(shown(v)).toBe(1)
    advance(400)
    for (let i = 0; i < 6; i++) { fireEvent.wheel(faces, { deltaX: -15 }); advance(16) }
    expect(shown(v)).toBe(0)
    // Travel under the threshold that settles steps nothing.
    fireEvent.wheel(faces, { deltaX: 20 })
    advance(400)
    fireEvent.wheel(faces, { deltaX: 20 })
    expect(shown(v)).toBe(0)
  })

  it('counts a gesture that drifts vertical in its middle as one gesture', () => {
    vi.useFakeTimers()
    const v = render(<Rack />)
    const faces = v.container.querySelector('.rack-faces')!
    // Pass 1's stream: sideways, twelve mostly vertical events, sideways again, every gap
    // well inside the settle. The vertical events still scroll the page.
    for (let i = 0; i < 4; i++) { fireEvent.wheel(faces, { deltaX: 15, deltaY: 1 }); advance(16) }
    expect(shown(v)).toBe(1)
    for (let i = 0; i < 12; i++) { expect(fireEvent.wheel(faces, { deltaX: 2, deltaY: 30 })).toBe(true); advance(20) }
    for (let i = 0; i < 4; i++) { fireEvent.wheel(faces, { deltaX: 15, deltaY: 1 }); advance(16) }
    expect(shown(v)).toBe(1)
    // A vertical scroll with no sideways gesture live leaves the next gesture free.
    advance(400)
    for (let i = 0; i < 12; i++) { fireEvent.wheel(faces, { deltaX: 0, deltaY: 30 }); advance(20) }
    for (let i = 0; i < 4; i++) { fireEvent.wheel(faces, { deltaX: 15, deltaY: 1 }); advance(16) }
    expect(shown(v)).toBe(2)
  })

  it('moves focus with a step from the centre opener, so Enter opens the book now shown', () => {
    const onOpen = vi.fn()
    const onRegister = vi.fn()
    const v = render(<PosterRack books={books} now={META.lastSyncAt} resting={books[0]!.date} motion="on"
      onOpen={onOpen} onRegister={onRegister} />)
    const centre = () => v.container.querySelector<HTMLButtonElement>('.rack-slide[data-position="center"] .rack-face-hit')!
    centre().focus()
    fireEvent.keyDown(centre(), { key: 'ArrowRight' })
    expect(shown(v)).toBe(1)
    expect(document.activeElement).toBe(centre())
    expect(centre().tabIndex).toBe(0)
    expect(centre().getAttribute('aria-label')).toMatch(new RegExp(`^Open .*, 2 of ${books.length + 1}$`))
    // Enter on a focused button is its click.
    fireEvent.click(document.activeElement!)
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen.mock.calls[0]![0]).toBe(books[1])
    // Back past the first book to the Register, and Enter goes to the Table.
    fireEvent.keyDown(centre(), { key: 'ArrowLeft' })
    fireEvent.keyDown(centre(), { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(centre())
    fireEvent.click(document.activeElement!)
    expect(onRegister).toHaveBeenCalledTimes(1)
    // A step taken from a marker leaves focus on the marker.
    const marker = v.container.querySelector<HTMLButtonElement>('.rack-marker')!
    marker.focus()
    fireEvent.keyDown(marker, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(marker)
  })

  it('names the inputs each device has, and puts the hint away when the Rack is paused', () => {
    const v = render(<Rack />)
    const hint = v.container.querySelector('.rack-hint')!
    expect(hint.querySelector('.rack-hint-touch')?.textContent).toBe('Tap to open · swipe')
    expect(hint.querySelector('.rack-hint-fine')?.textContent).toBe('Click to open · drag or ← →')
    fireEvent.pointerEnter(v.getByRole('region'), { pointerType: 'mouse' })
    expect(hint.hasAttribute('data-hidden')).toBe(false)
    fireEvent.click(v.container.querySelector('.rack-stop')!)
    expect(hint.hasAttribute('data-hidden')).toBe(true)
  })
})
