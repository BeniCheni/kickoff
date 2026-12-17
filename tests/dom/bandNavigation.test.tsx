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
 * which React had removed. A removed node measures as nothing, as a browser's does, so the
 * band stayed settled over the new wall and The Drift was hidden until a reload.
 */
it('settles against the wall that hangs now, across a change of week', () => {
  undo.push(wideWindow(1440, 900))
  undo.push(primeClock(new Date(SPECIMEN_MONDAY + 'T12:00:00.000Z')))
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect')
  undo.push(() => rect.mockRestore())
  let wall = { top: 0, bottom: 792 }
  rect.mockImplementation(function (this: Element) {
    const hung = this.classList.contains('gallery-wall') && this.isConnected
    return (hung ? { ...wall, height: wall.bottom - wall.top } : { top: 0, bottom: 0, height: 0 }) as DOMRect
  })
  window.history.replaceState(null, '', '/')
  render(<App />)
  const root = document.documentElement
  const settled = () => root.hasAttribute('data-band-settled')
  const first = document.querySelector('.gallery-wall')
  expect(first).not.toBeNull()
  expect(settled()).toBe(false)
  expect(document.querySelector('.the-drift')).not.toBeNull()
  // Read to the foot of the week: the wall passes under the band, which settles.
  wall = { top: -639, bottom: 153 }
  fireEvent.scroll(window)
  expect(settled()).toBe(true)
  // Next week hangs a new wall at the top of the window. The band is over it at once.
  wall = { top: 0, bottom: 792 }
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  const second = document.querySelector('.gallery-wall')
  expect(second).not.toBeNull()
  expect(second).not.toBe(first)
  expect(settled()).toBe(false)
  // And it keeps reading the new wall as the reader scrolls.
  wall = { top: -639, bottom: 153 }
  fireEvent.scroll(window)
  expect(settled()).toBe(true)
  wall = { top: 0, bottom: 792 }
  fireEvent.scroll(window)
  expect(settled()).toBe(false)
  expect(root.dataset.band).toBe('wall')
  expect(document.querySelector('.the-drift')).not.toBeNull()
})
