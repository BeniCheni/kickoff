import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { OfflineApp } from '../../src/offline'
import { edt, primeClock, wideWindow } from './rig'
import { SPECIMEN_MONDAY } from './specimenSnapshot'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let release: (() => void) | null = null, undo: (() => void) | null = null
afterEach(() => { release?.(); release = null; undo?.(); undo = null; window.history.replaceState(null, '', '/') })

const label = () => document.querySelector<HTMLElement>('[data-offline-snapshot]')!
/** Whether `first` comes before `then` in the page. */
const before = (first: Element, then: Element) => !!(first.compareDocumentPosition(then) & Node.DOCUMENT_POSITION_FOLLOWING)

// #515 cold read, finding 5: the label stood between the bar and the old-data warning.
it.each(['', '&tab=table', '&lens=ledger'])('the offline label comes after the sync line and the warning, and before the view%s', (view) => {
  // Long past the 24 hours the warning waits for, and at 700 px, where the sync line is in the page.
  undo = wideWindow(700, 900)
  release = primeClock(edt('2099-01-01T12:00:00'))
  window.history.replaceState(null, '', `/?date=${SPECIMEN_MONDAY}${view}`)
  render(<OfflineApp />)
  const strip = document.querySelector('.staleness[data-strip]')!
  expect(strip.nextElementSibling).toBe(label())
  expect(label().textContent).toBe('Offline snapshot')
  expect(label().parentElement!.dataset.momentsBackground).toBe('route')
  expect(label().nextElementSibling).toBeTruthy()
  if (!view.includes('table')) expect(before(document.querySelector('.page-sync')!, strip)).toBe(true)
})

it('an open book hides the label with the rest of the page behind it', () => {
  release = primeClock(edt(`${SPECIMEN_MONDAY}T12:00:00`))
  window.history.replaceState(null, '', `/?date=${SPECIMEN_MONDAY}`)
  render(<OfflineApp />)
  expect(label().closest('[inert]')).toBeNull()
  fireEvent.click(document.querySelector('.book-spine')!)
  expect(document.querySelector('.opened-book')).toBeTruthy()
  expect(label().closest('[inert]')).toBe(label())
  fireEvent.click(document.querySelector('.book-back, .book-ticket button')!)
  expect(label().closest('[inert]')).toBeNull()
})
