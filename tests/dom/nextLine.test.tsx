import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import App from '../../src/App'
import { FixturesPage } from '../../src/components/FixturesPage'
import { ImprintBand } from '../../src/components/ImprintBand'
import type { Lens } from '../../src/lib/lens'
import { FIXTURES } from '../../src/lib/fixtures'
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
  // Above the sync line in the band's middle, by the stylesheet's order.
  expect(line()!.parentElement).toBe(band.querySelector('.imprint-lines'))
  expect(line()!.dataset.nextFixture).toBe(first.id)
  expect([...line()!.querySelectorAll('.next-label, .next-names, .next-clock, .next-local')].map(part => part.textContent)).toEqual([
    'Next', first.home.name + ' v ' + first.away.name, times.brooklyn.time + ' ET', times.local.clock24 + ' local',
  ])
  expect(line()!.querySelector('.next-clock')!.textContent).toBe('7:00 AM ET')
  // The dots between the parts are drawn: what is read is the words and the spaces between them.
  expect(line()!.textContent!.replace(/\s+/g, ' ')).toBe('Next ' + first.home.name + ' v ' + first.away.name + ' 7:00 AM ET ' + times.local.clock24 + ' local')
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

// The Next app's page: the band and the Fixtures page beside it, as web/app/shell.tsx has them, in
// the server's HTML and then with the app in it. Where the line is drawn is the stylesheet's.
function served(at: string, { width = 1440, search = '', lens = 'poster' as Lens, today = '2030-01-08' } = {}) {
  undo.push(wideWindow(width, 900))
  undo.push(primeClock(new Date(at)))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY + search)
  const page = <>
    <ImprintBand version="0.0.0" tab="fixtures" lens={lens} onSelectTab={() => {}} onSelectLens={() => {}}
      themeLabel="Dark mode" onToggleTheme={() => {}} motionLabel="Stop motion" onToggleMotion={() => {}} serveNext />
    <FixturesPage today={today} lens={lens} motion="off" version="0.0.0" />
  </>
  const host = document.createElement('div')
  host.innerHTML = renderToString(page)
  document.body.append(host)
  undo.push(() => host.remove())
  const lines = () => [...host.querySelectorAll('.next-line')].map(line => line.parentElement!.className + ': ' + line.textContent)
  const before = lines()
  const recovered: unknown[] = []
  let root: ReturnType<typeof hydrateRoot>
  act(() => { root = hydrateRoot(host, page, { onRecoverableError(error) { recovered.push(error) } }) })
  undo.push(() => act(() => root.unmount()))
  expect(recovered).toEqual([])
  return [before, lines()]
}

it("is in the server's band already, the same line, and the page's own takes its place", () => {
  const [before, after] = served('2030-01-08T11:00:00.000Z')
  expect(before).toHaveLength(1)
  expect(before![0]).toMatch(/^imprint-lines: Next .+ v .+ 7:00 AM ET/)
  expect(after).toEqual(before)
  // A window that hangs no wall keeps none of it.
  cleanup()
  for (const step of undo.reverse()) step()
  undo = []
  expect(served('2030-01-08T11:00:00.000Z', { width: 1000 })[1]).toEqual([])
})

it("is not in the server's band when there is none to print: nothing ahead, a kickoff not set, the filters, or the Ledger", () => {
  const sunday = '2030-01-13T15:00:00.000Z'
  for (const [name, at, options] of [
    ['nothing ahead', '2030-01-14T06:00:00.000Z', { today: '2030-01-14' }], ['not set', '2030-01-09T11:00:00.000Z', { today: '2030-01-09' }],
    ['the filters', sunday, { today: '2030-01-13', search: '&only=pl' }], ['the Ledger', '2030-01-08T11:00:00.000Z', { lens: 'ledger' as Lens, search: '&lens=ledger' }],
  ] as const) {
    expect(served(at, options), name).toEqual([[], []])
    for (const step of undo.reverse()) step()
    undo = []
  }
})
