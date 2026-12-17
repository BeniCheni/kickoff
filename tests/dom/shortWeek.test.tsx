import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from '../../src/App'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { primeClock, wideWindow } from './rig'

/**
 * Beni's ruling of Thu 10 Dec 2026 ("Both"): the gallery wall hangs only a week of five slides,
 * four books or more and the Register. A shorter week, filtered or not, keeps the shipped Rack
 * at every width, with the band as the 1279 px layout has it, until a short wall is drawn.
 *
 * Two specimen weeks. The first is the full European week, six books. The second keeps only its
 * three European nights (Tuesday, Wednesday and Thursday), so its Rack has four slides.
 */
const thinned = vi.hoisted(() => async () => {
  const { specimenSnapshot, SPECIMEN_MONDAY: monday } = await import('./specimenSnapshot')
  const { addDays, brooklynDate } = await import('../../src/lib/time')
  const { fixtures, meta } = specimenSnapshot([0, 1])
  const weekend = new Set([4, 5, 6].map(day => addDays(monday, 7 + day)))
  const kept = fixtures.filter(fixture => !weekend.has(brooklynDate(fixture.kickoffUtc)))
  const counts: Record<string, number> = Object.fromEntries(Object.keys(meta.counts).map(key => [key, 0]))
  for (const fixture of kept) counts[fixture.competition]! += 1
  return { fixtures: kept, meta: { ...meta, counts, total: kept.length } }
})
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await thinned()).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await thinned()).meta }))

const SHORT_MONDAY = '2030-01-14'
let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function app(search: string) {
  undo.push(wideWindow(1440, 900))
  undo.push(primeClock(new Date(SPECIMEN_MONDAY + 'T12:00:00.000Z')))
  window.history.replaceState(null, '', '/' + search)
  render(<App />)
}
const root = document.documentElement
const hung = () => !!document.querySelector('.gallery-wall')
const rack = () => !!document.querySelector('.poster-rack .rack-faces')
const markers = () => document.querySelectorAll('.rack-marker').length

function expectRack(slides: number) {
  expect(rack()).toBe(true)
  expect(hung()).toBe(false)
  expect(markers()).toBe(slides)
  expect(document.querySelector('.poster-rack')!.hasAttribute('data-wall')).toBe(false)
  // The band is the 1279 px band: no plates, no next-kickoff line, no Drift.
  expect(root.dataset.band).toBeUndefined()
  expect(root.hasAttribute('data-band-settled')).toBe(false)
  expect(root.style.getPropertyValue('--wall-inset')).toBe('')
  expect(document.querySelector('.next-line, .the-drift')).toBeNull()
}
function expectWall(slides: number) {
  expect(hung()).toBe(true)
  expect(rack()).toBe(false)
  expect(markers()).toBe(slides)
  expect(root.dataset.band).toBe('wall')
  expect(document.querySelector('.the-drift')).not.toBeNull()
  // Every hook has its own book.
  const dates = ['far-left', 'left', 'center', 'right', 'far-right']
    .map(position => document.querySelector<HTMLElement>(`.wall-book[data-position="${position}"]`)?.dataset.date)
  expect(dates.every(Boolean)).toBe(true)
  expect(new Set(dates).size).toBe(5)
}

it('keeps the Rack for a week of three books at 1440 × 900, and hangs the wall for four', () => {
  app('?only=ucl%2Cuel')
  expectRack(4)
  cleanup(); for (const step of undo.reverse()) step(); undo = []
  app('?only=ucl%2Cpl')
  expectWall(5)
})

it('keeps the Rack for a short week that no filter made', () => {
  app('?date=' + SHORT_MONDAY)
  expectRack(4)
})

it('pages from the wall to a short week and back, keeping focus and the URL', () => {
  app('')
  expectWall(7)
  const next = screen.getByRole('button', { name: 'Next' })
  next.focus()
  fireEvent.click(next)
  expectRack(4)
  expect(document.activeElement).toBe(next)
  expect(window.location.search).toBe('?date=' + SHORT_MONDAY)
  expect(window.history.state).toBeNull()
  const previous = screen.getByRole('button', { name: 'Previous' })
  previous.focus()
  fireEvent.click(previous)
  expectWall(7)
  expect(document.activeElement).toBe(previous)
  // Back on today's week, the date is the default again and leaves the URL.
  expect(window.location.search).toBe('')
  expect(window.history.state).toBeNull()
})
