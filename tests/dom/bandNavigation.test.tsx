import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from '../../src/App'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { primeClock, wideWindow } from './rig'

// Two full specimen weeks, so Next week hangs a second wall under the same window.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 1]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 1]).meta }))

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

/**
 * Finding 5 of the cold read: after Next week the band kept reading the wall it was bound to,
 * which React had removed. The band no longer changes over the wall, so there is no reading to go
 * stale. What still follows the wall is the next kickoff and The Drift, across a change of week.
 */
it('keeps the next kickoff and The Drift with the wall that hangs now, across a change of week', () => {
  undo.push(wideWindow(1440, 900))
  undo.push(primeClock(new Date(SPECIMEN_MONDAY + 'T12:00:00.000Z')))
  window.history.replaceState(null, '', '/')
  render(<App />)
  const root = document.documentElement
  const band = document.querySelector<HTMLElement>('.imprint-band')!
  const wall = () => document.querySelector('.gallery-wall')
  const first = wall()
  const own = band.getAttribute('style')
  const hung = () => {
    expect(root.dataset.band).toBe('wall')
    expect(band.querySelectorAll('.imprint-lines > .next-line')).toHaveLength(1)
    expect(document.querySelectorAll('.the-drift')).toHaveLength(1)
    expect(wall()!.closest('.poster-rack')!.querySelector('.wall-drift > .the-drift')).not.toBeNull()
  }
  expect(first).not.toBeNull()
  hung()
  // Scrolling changes nothing on the band: it is opaque, and the same over the wall and past it.
  fireEvent.scroll(window)
  expect(band.getAttribute('style')).toBe(own)
  expect([...root.attributes].map(({ name }) => name).filter(name => name.startsWith('data-band'))).toEqual(['data-band'])
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(wall()).not.toBeNull()
  expect(wall()).not.toBe(first)
  hung()
})
