import { afterEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, within } from '@testing-library/react'
import { installMatchMedia, refusingWrites, throwingStorage, wideWindow } from './rig'
import { TheDrift } from '../../src/components/TheDrift'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SPECIMEN_MONDAY } from './specimenSnapshot'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

afterEach(() => { delete document.documentElement.dataset.drift; delete document.documentElement.dataset.motion; installMatchMedia() })

const group = (view: { container: HTMLElement }) => within(view.container).getByRole('radiogroup')
const settings = (view: { container: HTMLElement }) => within(group(view)).getAllByRole('radio') as HTMLButtonElement[]
const state = (view: { container: HTMLElement }) => settings(view).map(radio => [radio.getAttribute('aria-label'), radio.textContent, radio.getAttribute('aria-checked'), radio.tabIndex])
// The scene's word on the smoke, which it sets on the root once the wall's layer exists or is
// refused. The dom setup clears it after each test. The observer tells The Drift in a microtask.
const smoke = (value: 'live' | 'still') => act(async () => { document.documentElement.dataset.smoke = value })

it('is a radio group named for what it does, each setting named from its visible word', () => {
  installMatchMedia()
  const view = render(<TheDrift motion="on" />)
  expect(group(view).getAttribute('aria-label')).toBe('The Drift: how fast the smoke moves')
  expect(view.container.querySelector('.drift-label')!.textContent).toBe('The Drift')
  // No saved value means Roll. One Tab stop: the chosen setting.
  expect(state(view)).toEqual([['Creep: slow', 'Creep', 'false', -1], ['Roll: normal', 'Roll', 'true', 0], ['Rush: fast', 'Rush', 'false', -1]])
  for (const radio of settings(view)) expect(radio.getAttribute('aria-label')!.startsWith(radio.textContent!)).toBe(true)
  // Chosen by shape as well as colour: only the chosen setting carries the tick.
  expect(settings(view).map(radio => !!radio.querySelector('svg[aria-hidden="true"]'))).toEqual([false, true, false])
  expect(document.documentElement.dataset.drift).toBe('roll')
  expect(view.container.querySelector('.the-drift')!.hasAttribute('data-still')).toBe(false)
  expect(view.container.querySelector('.drift-reason')).toBeNull()
})

it('arrow keys move and choose, wrapping; a click chooses; each choice is saved under its own key', () => {
  installMatchMedia()
  document.documentElement.dataset.smoke = 'live'
  const view = render(<TheDrift motion="on" />)
  const [creep, roll, rush] = settings(view) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement]
  roll.focus()
  fireEvent.keyDown(roll, { key: 'ArrowRight' })
  expect(state(view).map(row => row[2])).toEqual(['false', 'false', 'true'])
  expect(document.activeElement).toBe(rush)
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
  expect(document.documentElement.dataset.drift).toBe('rush')
  fireEvent.keyDown(rush, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(creep)
  expect(localStorage.getItem('kickoff-drift')).toBe('creep')
  fireEvent.keyDown(creep, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(rush)
  fireEvent.keyDown(rush, { key: 'ArrowUp' })
  expect(document.activeElement).toBe(roll)
  fireEvent.keyDown(roll, { key: 'End' })
  expect(document.documentElement.dataset.drift).toBe('rush')
  fireEvent.keyDown(rush, { key: 'Home' })
  expect(document.documentElement.dataset.drift).toBe('creep')
  fireEvent.click(roll)
  expect(state(view).map(row => [row[2], row[3]])).toEqual([['false', -1], ['true', 0], ['false', -1]])
  expect(localStorage.getItem('kickoff-drift')).toBe('roll')
  // The motion preference and the theme have their own keys, untouched.
  expect([localStorage.getItem('kickoff-motion'), localStorage.getItem('kickoff-theme')]).toEqual([null, null])
})

it('opens on the saved pace, from the root attribute the pre-paint script set or from storage', () => {
  installMatchMedia()
  document.documentElement.dataset.drift = 'rush'
  const first = render(<TheDrift motion="on" />)
  expect(state(first).map(row => row[2])).toEqual(['false', 'false', 'true'])
  first.unmount()
  delete document.documentElement.dataset.drift
  localStorage.setItem('kickoff-drift', 'creep')
  const second = render(<TheDrift motion="on" />)
  expect(state(second).map(row => row[2])).toEqual(['true', 'false', 'false'])
  expect(document.documentElement.dataset.drift).toBe('creep')
})

it('survives a localStorage that throws, and one that will not write', () => {
  installMatchMedia()
  const restore = throwingStorage()
  document.documentElement.dataset.smoke = 'live'
  try {
    const view = render(<TheDrift motion="on" />)
    expect(state(view).map(row => row[2])).toEqual(['false', 'true', 'false'])
    fireEvent.click(settings(view)[2]!)
    // Nothing is kept, and the pace still changes for this visit.
    expect(state(view).map(row => row[2])).toEqual(['false', 'false', 'true'])
    expect(document.documentElement.dataset.drift).toBe('rush')
    view.unmount()
  } finally { restore() }
  delete document.documentElement.dataset.drift
  const full = refusingWrites()
  try {
    const view = render(<TheDrift motion="on" />)
    fireEvent.click(settings(view)[0]!)
    expect(full.setItem).toHaveBeenCalledWith('kickoff-drift', 'creep')
    expect(document.documentElement.dataset.drift).toBe('creep')
  } finally { full.restore() }
})

it('stopped motion wins: dashed, unfilled, aria-disabled, with the reason, and the saved pace kept', async () => {
  installMatchMedia()
  localStorage.setItem('kickoff-drift', 'rush')
  const view = render(<TheDrift motion="off" />)
  expect(view.container.querySelector('.the-drift')!.hasAttribute('data-still')).toBe(true)
  const reason = view.container.querySelector('.drift-reason')!
  expect(reason.textContent).toBe('Still: motion is stopped')
  for (const radio of settings(view)) {
    expect(radio.getAttribute('aria-disabled')).toBe('true')
    expect(radio.getAttribute('aria-checked')).toBe('false')
    expect(radio.getAttribute('aria-describedby')).toBe(reason.id)
    expect(radio.querySelector('svg')).toBeNull()
    // aria-disabled, not disabled: the group keeps its one Tab stop and can say why.
    expect(radio.disabled).toBe(false)
  }
  expect(settings(view).map(radio => radio.tabIndex)).toEqual([-1, -1, 0])
  // They cannot be chosen, by pointer or by key, and a saved pace never restarts the smoke.
  fireEvent.click(settings(view)[0]!)
  fireEvent.keyDown(settings(view)[2]!, { key: 'ArrowLeft' })
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
  expect(document.documentElement.dataset.drift).toBe('rush')
  expect(document.documentElement.dataset.motion).toBeUndefined()
  expect(localStorage.getItem('kickoff-motion')).toBeNull()
  // Start motion: the settings show the saved pace, and wake once the scene has the smoke.
  view.rerender(<TheDrift motion="on" />)
  expect(state(view).map(row => row[2])).toEqual(['false', 'false', 'true'])
  expect(view.container.querySelector('.drift-reason')).toBeNull()
  expect(settings(view).every(radio => radio.getAttribute('aria-disabled') === 'true')).toBe(true)
  await smoke('live')
  expect(view.container.querySelector('.drift-reason')).toBeNull()
  expect(settings(view).some(radio => radio.hasAttribute('aria-disabled') || radio.hasAttribute('aria-describedby'))).toBe(false)
})

it('reduced motion wins too, and says so, even after Start motion', () => {
  const media = installMatchMedia({ reducedMotion: true })
  const view = render(<TheDrift motion="off" />)
  expect(view.container.querySelector('.drift-reason')!.textContent).toBe('Still: reduced motion is on')
  view.rerender(<TheDrift motion="on" />)
  expect(view.container.querySelector('.drift-reason')!.textContent).toBe('Still: reduced motion is on')
  expect(settings(view).every(radio => radio.getAttribute('aria-disabled') === 'true')).toBe(true)
  // The system setting changes while the page is open.
  media.setReducedMotion(false)
  expect(view.container.querySelector('.drift-reason')).toBeNull()
  expect(state(view).map(row => row[2])).toEqual(['false', 'true', 'false'])
})

// Finding 13 of the cold read: while the scene's chunk loaded, The Drift took and saved a
// choice for smoke that WebGL then refused.
it('waits for the scene: the saved pace shows but takes no choice, and a refusal gives the ruled reason', async () => {
  installMatchMedia()
  localStorage.setItem('kickoff-drift', 'rush')
  const view = render(<TheDrift motion="on" />)
  const drift = view.container.querySelector<HTMLElement>('.the-drift')!
  expect(drift.hasAttribute('data-waiting')).toBe(true)
  expect(drift.hasAttribute('data-still')).toBe(false)
  expect(group(view).getAttribute('aria-busy')).toBe('true')
  expect(state(view).map(row => row[2])).toEqual(['false', 'false', 'true'])
  expect(settings(view).every(radio => radio.getAttribute('aria-disabled') === 'true' && !radio.disabled)).toBe(true)
  expect(view.container.querySelector('.drift-reason')).toBeNull()
  // A click and a key do nothing yet: the saved pace is not replaced.
  fireEvent.click(settings(view)[0]!)
  fireEvent.keyDown(settings(view)[2]!, { key: 'ArrowLeft' })
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
  expect(document.documentElement.dataset.drift).toBe('rush')
  // WebGL is refused: the settings are stilled with the ruled reason, the pace still saved.
  await smoke('still')
  expect(drift.hasAttribute('data-waiting')).toBe(false)
  expect(view.container.querySelector('.drift-reason')!.textContent).toBe('Still: the smoke is off on this screen')
  expect(state(view).map(row => row[2])).toEqual(['false', 'false', 'false'])
  fireEvent.click(settings(view)[0]!)
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
})

it('takes a choice once the scene says the smoke can move', async () => {
  installMatchMedia()
  localStorage.setItem('kickoff-drift', 'rush')
  const view = render(<TheDrift motion="on" />)
  fireEvent.click(settings(view)[0]!)
  expect(localStorage.getItem('kickoff-drift')).toBe('rush')
  await smoke('live')
  expect(view.container.querySelector('.the-drift')!.hasAttribute('data-waiting')).toBe(false)
  expect(group(view).hasAttribute('aria-busy')).toBe(false)
  expect(settings(view).some(radio => radio.hasAttribute('aria-disabled'))).toBe(false)
  fireEvent.click(settings(view)[0]!)
  expect(localStorage.getItem('kickoff-drift')).toBe('creep')
  expect(document.documentElement.dataset.drift).toBe('creep')
})

it('says the smoke is off when no scene can run: no IntersectionObserver on this screen', () => {
  const restore = wideWindow(1440, 900)
  const saved = window.IntersectionObserver
  // @ts-expect-error A browser without it.
  delete window.IntersectionObserver
  window.history.replaceState(null, '', '?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="on" toggleMotion={() => {}} />)
  try {
    expect(document.documentElement.dataset.smoke).toBe('still')
    expect(view.container.querySelector('.wall-drift .drift-reason')!.textContent).toBe('Still: the smoke is off on this screen')
  } finally { view.unmount(); restore(); if (saved) window.IntersectionObserver = saved }
})

it('sits on the wall where the desk wall shows, after the band\'s controls, beside Pause on a phone, and nowhere between', () => {
  for (const [width, shown] of [[1440, true], [1280, true], [1279, false], [600, false], [390, false]] as const) {
    const restore = wideWindow(width, 900)
    window.history.replaceState(null, '', '?date=' + SPECIMEN_MONDAY)
    const band = document.createElement('header')
    band.className = 'imprint-band'
    band.innerHTML = '<div class="imprint-lines"></div><div class="imprint-controls"><button type="button">Stop motion</button></div>'
    document.body.prepend(band)
    const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="on" toggleMotion={() => {}} />)
    try {
      // Never in the band, at any width: it scrolls away with the wall it sets.
      expect(band.querySelector('.the-drift')).toBeNull()
      const drift = view.container.querySelector('.poster-rack[data-wall="desk"] > .wall-drift > .the-drift')
      expect(!!drift).toBe(shown)
      if (drift) {
        // Document order is Tab order: the band's controls, The Drift, then the page (Pause first).
        const order = [...document.querySelectorAll('.imprint-controls button, .the-drift [role="radio"][tabindex="0"], .rack-stop')].map(el => el.className || el.getAttribute('aria-label') || el.textContent)
        expect(order).toEqual(['Stop motion', 'Roll: normal', 'rack-stop'])
        expect(drift.hasAttribute('data-size')).toBe(false)
      }
      // On a phone wall it is the compact form, in the controls after Pause (G8 at 390).
      const compact = view.container.querySelector('.rack-controls > .the-drift')
      expect(!!compact).toBe(width < 600)
      if (compact) {
        expect(compact.getAttribute('data-size')).toBe('compact')
        expect(compact.previousElementSibling!.className).toBe('rack-stop')
        // The title is in the row, or, while the smoke is still, leads the reason line.
        expect((compact.querySelector('.drift-label') ?? compact.querySelector('.drift-reason-title'))!.textContent).toBe('The Drift')
      }
      expect(view.container.querySelectorAll('.the-drift')).toHaveLength(compact || drift ? 1 : 0)
    } finally { view.unmount(); band.remove(); restore() }
  }
})

it('in its phone form, moves the title into the reason line when still, and keeps it while the smoke can move', async () => {
  installMatchMedia()
  const off = render(<TheDrift motion="off" compact />)
  try {
    const drift = off.container.querySelector('.the-drift')!
    expect(drift.getAttribute('data-size')).toBe('compact')
    // Still: no title in the row; it leads the reason line instead (G-Drift-States).
    expect(drift.querySelector('.drift-label')).toBeNull()
    const reason = drift.querySelector('.drift-reason')!
    expect(reason.textContent).toBe('The Drift · still: motion is stopped')
    for (const radio of settings(off)) expect(radio.getAttribute('aria-describedby')).toBe(reason.id)
  } finally { off.unmount() }
  installMatchMedia({ reducedMotion: true })
  const reduced = render(<TheDrift motion="on" compact />)
  try {
    expect(reduced.container.querySelector('.drift-reason')!.textContent).toBe('The Drift · still: reduced motion is on')
  } finally { reduced.unmount() }
  installMatchMedia()
  const live = render(<TheDrift motion="on" compact />)
  await smoke('live')
  expect(live.container.querySelector('.drift-label')!.textContent).toBe('The Drift')
  expect(live.container.querySelector('.drift-reason')).toBeNull()
})
