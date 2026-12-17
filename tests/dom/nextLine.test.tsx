import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import App from '../../src/App'
import { FIXTURES } from '../../src/lib/fixtures'
import { COMPETITIONS } from '../../src/lib/competitions'
import { fixtureTimes } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { primeClock, wideWindow } from './rig'

// The specimen week, with Wednesday's first kickoff not yet set by the league.
const UNSET = '2030-01-09T12:00:00.000Z'
vi.mock('../../src/data/fixtures.json', async () => {
  const fixtures = (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures
  return { default: fixtures.map((fixture, i) => fixtures.findIndex(f => f.kickoffUtc === '2030-01-09T12:00:00.000Z') === i ? { ...fixture, timeConfidence: 'tbd' } : fixture) }
})
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function app(at: string, { width = 1440, height = 900, search = '?date=' + SPECIMEN_MONDAY } = {}) {
  undo.push(wideWindow(width, height))
  undo.push(primeClock(new Date(at)))
  window.history.replaceState(null, '', '/' + search)
  render(<App />)
  return {
    band: document.querySelector<HTMLElement>('.imprint-band')!,
    line: () => document.querySelector<HTMLElement>('.next-line'),
  }
}

it('prints the next kickoff in the band over the wall, both clocks from its one instant', () => {
  const { band, line } = app('2030-01-08T11:00:00.000Z')
  const first = FIXTURES.find(f => f.kickoffUtc > '2030-01-08T11:00:00.000Z')!
  const times = fixtureTimes(first.kickoffUtc, first.venueTz!)
  expect(document.documentElement.dataset.band).toBe('wall')
  expect(line()!.parentElement).toBe(band)
  expect(line()!.dataset.nextFixture).toBe(first.id)
  expect([...line()!.querySelectorAll('.next-label, .next-names, .next-clock, .next-local, .next-comp')].map(part => part.textContent)).toEqual([
    'Next', first.home.name + ' v ' + first.away.name, times.brooklyn.time + ' ET', times.local.clock24 + ' local', COMPETITIONS[first.competition].name,
  ])
  expect(line()!.querySelector('.next-clock')!.textContent).toBe('7:00 AM ET')
  // The line is read, not operated: the band's Tab stops are what they were.
  expect(line()!.querySelector('button, a, [tabindex]')).toBeNull()
})

it('shows nothing while the first fixture ahead has no kickoff set, though later ones do', () => {
  const { line } = app('2030-01-09T11:00:00.000Z')
  expect(FIXTURES.find(f => f.kickoffUtc === UNSET)!.timeConfidence).toBe('tbd')
  expect(FIXTURES.some(f => f.timeConfidence === 'exact' && f.kickoffUtc > UNSET)).toBe(true)
  expect(document.documentElement.dataset.band).toBe('wall')
  expect(line()).toBeNull()
})

it('shows nothing when the filter hides every competition with a kickoff ahead', () => {
  // Sunday, after the Premier League's last kickoff and before Serie A's.
  const sunday = '2030-01-13T15:00:00.000Z'
  expect(app(sunday).line()).not.toBeNull()
  cleanup()
  expect(app(sunday, { search: '?only=pl&date=' + SPECIMEN_MONDAY }).line()).toBeNull()
})

it('shows nothing when no fixture is ahead', () => {
  const { line } = app('2030-01-14T06:00:00.000Z')
  expect(document.documentElement.dataset.band).toBe('wall')
  expect(line()).toBeNull()
})

it('leaves the band as it shipped under 1280 px, on the Ledger, on the Table and on Moments', () => {
  const tuesday = '2030-01-08T11:00:00.000Z'
  const plain = () => {
    expect(document.documentElement.dataset.band).toBeUndefined()
    expect(document.documentElement.style.getPropertyValue('--wall-inset')).toBe('')
    expect(document.querySelector('.next-line')).toBeNull()
  }
  app(tuesday, { width: 1279, height: 800 })
  plain()
  cleanup()
  app(tuesday, { search: '?date=' + SPECIMEN_MONDAY + '&lens=ledger' })
  plain()
  cleanup()
  const { line } = app(tuesday)
  expect(line()).not.toBeNull()
  for (const tab of ['Table', 'Moments']) {
    fireEvent.click([...document.querySelectorAll('nav[aria-label="Primary"] button')].find(button => button.textContent === tab)!)
    plain()
  }
})

it('settles to its own ground once the wall is no longer behind it', () => {
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect')
  undo.push(() => rect.mockRestore())
  const at = (top: number, bottom: number) => rect.mockImplementation(function (this: Element) {
    return (this.classList.contains('gallery-wall') ? { top, bottom, height: bottom - top } : { top: 0, bottom: 0, height: 0 }) as DOMRect
  })
  at(0, 792)
  app('2030-01-08T11:00:00.000Z')
  const settled = () => document.documentElement.hasAttribute('data-band-settled')
  expect(settled()).toBe(false)
  // The hang margin at 1440 is 16 px; the plates are never closer to the edge than 24.
  expect(document.documentElement.style.getPropertyValue('--wall-inset')).toBe('24px')
  at(-637, 155)
  fireEvent.scroll(window)
  expect(settled()).toBe(false)
  at(-639, 153)
  fireEvent.scroll(window)
  expect(settled()).toBe(true)
  // A staleness banner stands above the wall: the band is on its own ground until the wall arrives.
  at(96, 888)
  fireEvent.scroll(window)
  expect(settled()).toBe(true)
})
