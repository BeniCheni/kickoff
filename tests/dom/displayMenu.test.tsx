import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import App from '../../src/App'
import { ImprintBand } from '../../src/components/ImprintBand'
import { SYNC_STAMP } from '../../src/lib/fixtures'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { primeClock, wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

const root = document.documentElement
const display = () => document.querySelector<HTMLButtonElement>('.display-button')!
const menu = () => document.querySelector<HTMLElement>('#display-menu')
const row = (name: string) => within(menu()!).getByRole('radiogroup', { name })
const chosen = (name: string) => within(row(name)).getByRole('radio', { checked: true }).textContent
const setting = (name: string) => within(menu()!).getByRole('radio', { name }) as HTMLButtonElement
const at = (width: number, height: number) => undo.push(wideWindow(width, height))

function app(width = 390, height = 844, search = '?date=' + SPECIMEN_MONDAY, day = SPECIMEN_MONDAY) {
  at(width, height)
  undo.push(primeClock(new Date(day + 'T14:00:00.000Z')))
  window.localStorage.setItem('kickoff-theme', 'light')
  root.dataset.theme = 'light'
  root.dataset.motion = 'on'
  window.history.replaceState(null, '', '/' + search)
  render(<App />)
}

it('is a button that opens three named rows, and none of them is in the page while it is shut', () => {
  app()
  expect(display().textContent).toBe('Display')
  expect(display().getAttribute('aria-expanded')).toBe('false')
  expect(display().hasAttribute('aria-controls')).toBe(false)
  expect(menu()).toBeNull()
  // The band's own Layout switch is the one set of these controls in the document.
  expect(document.querySelectorAll('.imprint-band [role="radiogroup"]')).toHaveLength(1)
  fireEvent.click(display())
  expect(display().getAttribute('aria-expanded')).toBe('true')
  expect(document.getElementById(display().getAttribute('aria-controls')!)).toBe(menu())
  expect(menu()!.getAttribute('aria-label')).toBe('Display')
  expect(within(menu()!).getAllByRole('radiogroup').map(group => [group.getAttribute('aria-label'), ...within(group).getAllByRole('radio').map(radio => radio.textContent)])).toEqual([
    ['Motion', 'Moving', 'Stopped'], ['Theme', 'Light', 'Dark'], ['Layout', 'Poster', 'Ledger'],
  ])
  // Chosen by shape as well as by colour, and one Tab stop to a row.
  for (const group of within(menu()!).getAllByRole('radiogroup')) {
    const radios = within(group).getAllByRole('radio')
    expect(radios.filter(radio => radio.querySelector('svg'))).toEqual([within(group).getByRole('radio', { checked: true })])
    expect(radios.filter(radio => radio.tabIndex === 0)).toEqual([within(group).getByRole('radio', { checked: true })])
  }
  expect(menu()!.querySelector('.display-foot p')!.textContent).toBe('Motion and theme stay on this device. Layout is part of the page link.')
  expect(menu()!.querySelector('.display-foot [data-provenance]')!.textContent).toContain('SYNCED ' + SYNC_STAMP)
  // A second press shuts it.
  fireEvent.click(display())
  expect(menu()).toBeNull()
  expect(display().getAttribute('aria-expanded')).toBe('false')
})

it('moves and chooses with the arrow keys, through the app’s own motion, theme and layout', () => {
  app()
  fireEvent.click(display())
  expect([chosen('Motion'), chosen('Theme'), chosen('Layout')]).toEqual(['Moving', 'Light', 'Poster'])
  act(() => setting('Moving').focus())
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(setting('Stopped'))
  expect([chosen('Motion'), root.dataset.motion, window.localStorage.getItem('kickoff-motion')]).toEqual(['Stopped', 'off', 'off'])
  // Wraps, as every radio group in the app does.
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
  expect([chosen('Motion'), root.dataset.motion]).toEqual(['Moving', 'on'])
  act(() => setting('Light').focus())
  fireEvent.keyDown(document.activeElement!, { key: 'End' })
  expect(document.activeElement).toBe(setting('Dark'))
  expect([chosen('Theme'), root.dataset.theme, window.localStorage.getItem('kickoff-theme')]).toEqual(['Dark', 'dark', 'dark'])
  act(() => setting('Poster').focus())
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(chosen('Layout')).toBe('Ledger')
  expect(new URLSearchParams(window.location.search).get('lens')).toBe('ledger')
  // The menu stays open through all of it, and keeps the reader's place in it.
  expect(document.activeElement).toBe(setting('Ledger'))
  // Nothing new is stored: the two keys are the ones the band's own buttons write.
  expect(Object.keys(window.localStorage).filter(key => !['kickoff-motion', 'kickoff-theme', 'kickoff-drift'].includes(key))).toEqual([])
})

it('shuts on Escape and gives focus back to Display, and on a press or focus outside without taking it', () => {
  app()
  fireEvent.click(display())
  act(() => setting('Dark').focus())
  const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  act(() => { document.activeElement!.dispatchEvent(escape) })
  expect(menu()).toBeNull()
  expect(escape.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(display())
  // A press inside leaves it open; a press on the page shuts it.
  fireEvent.click(display())
  fireEvent.pointerDown(setting('Light'))
  expect(menu()).not.toBeNull()
  fireEvent.pointerDown(document.querySelector('.page-measure')!)
  expect(menu()).toBeNull()
  // The dim is outside too. It shuts the menu on its click, so the tap ends there and never on
  // a cover it was over.
  fireEvent.click(display())
  const dim = document.querySelector('.display-dim')!
  fireEvent.pointerDown(dim)
  expect(menu()).not.toBeNull()
  fireEvent.click(dim)
  expect(menu()).toBeNull()
  // Tab past its last row: focus is the page's, and stays there.
  fireEvent.click(display())
  const pause = document.querySelector<HTMLButtonElement>('.rack-stop')!
  act(() => pause.focus())
  expect(menu()).toBeNull()
  expect(document.activeElement).toBe(pause)
})

it('takes the first Escape over an open book, and leaves the book the second', () => {
  app()
  fireEvent.click(document.querySelector('.wall-book[data-position="center"] .rack-face-hit')!)
  const book = () => document.querySelector('.opened-book')
  expect(book()).not.toBeNull()
  // The page behind the book is out of reach; the band is not.
  expect(display().closest('[inert]')).toBeNull()
  fireEvent.click(display())
  expect(menu()).not.toBeNull()
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
  undo.push(() => back.mockRestore())
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  expect(menu()).toBeNull()
  expect(book()).not.toBeNull()
  expect(back).not.toHaveBeenCalled()
  // The next one is the book's: Escape is Back.
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(back).toHaveBeenCalledTimes(1)
})

it('shuts when the window grows past the width it is for', () => {
  app(1279, 900)
  fireEvent.click(display())
  expect(menu()).not.toBeNull()
  at(1100, 900)
  act(() => { window.dispatchEvent(new Event('resize')) })
  expect(menu()).not.toBeNull()
  at(1280, 900)
  act(() => { window.dispatchEvent(new Event('resize')) })
  expect(menu()).toBeNull()
})

it('shows Motion as it is and out of reach where the page has no motion control', () => {
  at(390, 844)
  root.dataset.motion = 'on'
  render(<ImprintBand version="0.0.0" tab="fixtures" lens="poster" onSelectTab={() => {}} onSelectLens={() => {}}
    themeLabel="Dark mode" onToggleTheme={() => {}} motionLabel="Start motion" onToggleMotion={null} />)
  fireEvent.click(display())
  expect(chosen('Motion')).toBe('Stopped')
  expect(within(row('Motion')).getAllByRole('radio').every(radio => (radio as HTMLButtonElement).disabled)).toBe(true)
  expect(within(row('Theme')).getAllByRole('radio').some(radio => (radio as HTMLButtonElement).disabled)).toBe(false)
})

it('prints the sync line in the page under 820 px alone, and once in the document from there up', () => {
  const inPage = () => document.querySelector('.page-measure > .page-sync, .register-cover > .page-sync')
  const lines = () => document.querySelectorAll('[data-provenance]').length
  const tab = (name: string) => fireEvent.click([...document.querySelectorAll('nav[aria-label="Primary"] button')].find(button => button.textContent === name)!)
  app(820, 1180)
  expect(inPage()).toBeNull()
  // Moments has no foot, so the band's is the only one.
  tab('Moments')
  expect(lines()).toBe(1)
  at(819, 1100)
  act(() => { window.dispatchEvent(new Event('resize')) })
  // Directly under the band, before the page's own first part.
  expect(document.querySelector('.page-measure')!.firstElementChild).toBe(inPage())
  expect(inPage()!.getAttribute('data-stock')).toBe('black')
  // On the Table it closes the Register's cover, under the title.
  tab('Table')
  expect(document.querySelectorAll('.page-sync')).toHaveLength(1)
  expect(document.querySelector('.register-cover')!.lastElementChild).toBe(inPage())
  tab('Fixtures')
  fireEvent.click(display())
  fireEvent.click(setting('Ledger'))
  expect(inPage()!.getAttribute('data-stock')).toBe('paper')
  expect(inPage()!.textContent).toContain('SYNCED ' + SYNC_STAMP)
})

it('prints the old-data warning under that line on every tab, with the words and hours it had', () => {
  // The specimen syncs on its Monday; two days on, its data is past 24 hours and not yet 72.
  app(390, 500, '?date=' + SPECIMEN_MONDAY, '2030-01-09')
  const strip = () => document.querySelector<HTMLElement>('.page-measure .staleness[data-strip]')
  for (const name of ['Fixtures', 'Table', 'Moments']) {
    fireEvent.click([...document.querySelectorAll('nav[aria-label="Primary"] button')].find(button => button.textContent === name)!)
    expect(document.querySelectorAll('.staleness'), name).toHaveLength(1)
    expect(strip()!.dataset.plane, name).toBe('amber')
    expect(strip()!.textContent, name).toMatch(/^Data may have moved\. Last synced \d days? ago \(2030-01-\d\d\)\. Fixtures get rescheduled — run npm run sync before staking anything on a kickoff time\.$/)
    // Nothing to press in it, and no live region.
    expect(strip()!.querySelector('button, a, [aria-live], [role]'), name).toBeNull()
  }
  // In the book it is the book's own, in the column it has always had, and not a strip.
  fireEvent.click([...document.querySelectorAll('nav[aria-label="Primary"] button')][0]!)
  fireEvent.click(document.querySelector('.wall-book[data-position="center"] .rack-face-hit')!)
  const inBook = document.querySelector<HTMLElement>('.opened-book .staleness')!
  expect(inBook.hasAttribute('data-strip')).toBe(false)
  expect(inBook.textContent).toContain('Data may have moved.')
})
