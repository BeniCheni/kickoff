import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { bookWeek, posterBooks } from '../../src/lib/lensSelectors'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { phoneWallGeometry } from '../../src/lib/wallGeometry'
import { getPhotograph, getWallBook } from '../../src/lib/photographs'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { popTo, wideWindow } from './rig'

// The phone wall (G5): under 600 px, on the Poster's Fixtures tab, in a week of five slides.
// One European week, eight slides, as the desktop wall's tests use.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const books = posterBooks(bookWeek(SPECIMEN_MONDAY, BY_DATE, META.window), new Set(COMPETITION_KEYS))
const URL = '/?date=' + SPECIMEN_MONDAY

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

function phone(width: number, url = URL, lens: 'poster' | 'ledger' = 'poster', motion: 'on' | 'off' = 'off') {
  undo.push(wideWindow(width, 844))
  window.history.replaceState(null, '', url)
  // The shell's band: the page prints parts into it over the wall.
  const band = document.createElement('header')
  band.className = 'imprint-band'
  band.innerHTML = '<div class="imprint-tools"><button type="button">Stop motion</button></div>'
  document.body.prepend(band)
  undo.push(() => band.remove())
  // With motion on the band's toggle is there, as the app always passes it, so Pause is live.
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens={lens} motion={motion} toggleMotion={motion === 'on' ? () => {} : undefined} version="9.9.9" />)
  const hung = (position: string) => view.container.querySelector<HTMLElement>(`.wall-book[data-position="${position}"]`)
  return { view, band, hung }
}
/** The shipped stylesheet, for a token the cascade sets. */
function shellCss() {
  const style = document.createElement('style')
  style.textContent = readFileSync('src/shell.css', 'utf8')
  document.head.append(style)
  undo.push(() => style.remove())
}

it('hangs the cover and a sliver each side under 600 px, where the phone template draws them', () => {
  const { view, hung } = phone(390)
  const wall = view.container.querySelector<HTMLElement>('.gallery-wall')!
  expect(wall.dataset.size).toBe('phone')
  expect(view.container.querySelector('.poster-rack')!.getAttribute('data-wall')).toBe('phone')
  expect(view.container.querySelector('.rack-faces')).toBeNull()
  expect(document.documentElement.dataset.band).toBe('wall')
  // The stylesheet sets the wall's height on a phone: 75 svh, held between 486 and 498.
  expect(wall.style.height).toBe('')
  const geometry = phoneWallGeometry(390)
  for (const position of ['left', 'center', 'right'] as const) {
    const { left, top, width, height } = geometry.hangs[position]
    expect(hung(position)!.style.cssText).toBe(`left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px;`)
  }
  // Three hang; the rest of the week waits outside, the far hangs too.
  expect(hung('far-left')).toBeNull()
  expect(hung('far-right')).toBeNull()
  expect(view.container.querySelectorAll('.wall-book[data-position="outside"]')).toHaveLength(books.length + 1 - 3)
  // A sliver is its photograph in its frame: no caption and no placard (G5a).
  for (const position of ['left', 'right']) {
    expect(hung(position)!.querySelector('.book-frame picture')).not.toBeNull()
    expect(hung(position)!.querySelector('.photograph-caption')).toBeNull()
    expect(hung(position)!.querySelector('.wall-placard')).toBeNull()
  }
  expect(hung('center')!.querySelector('.book-cover .book-title')).not.toBeNull()
})

it('leaves the next-kickoff line out of the band and prints the provenance line under the markers', () => {
  shellCss()
  const { view, band } = phone(360)
  expect(band.querySelector('.next-line')).toBeNull()
  expect(band.querySelector('.the-drift')).toBeNull()
  const controls = view.container.querySelector('.rack-controls')!
  const provenance = controls.querySelector('.provenance')!
  expect(provenance.textContent).toContain('v9.9.9')
  expect(provenance.textContent).toContain(`${META.total} fixtures`)
  // After the markers in the document, as the template stacks them.
  const markers = controls.querySelector('.rack-markers')!
  expect(markers.compareDocumentPosition(provenance) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(markers.querySelectorAll('.rack-marker')).toHaveLength(books.length + 1)
  // The controls take the black stock's tokens, as the templates draw them, so the line reads
  // on cover black in the light theme too (the paper's #6E4B00 would be 2.5 to 1 there).
  expect(getComputedStyle(controls).getPropertyValue('--fb-amber').trim()).toBe('#F7C948')
})

it('keeps the Rack from 600 px, in a week shorter than five slides, and on the Ledger', () => {
  const wide = phone(600)
  expect(wide.view.container.querySelector('.gallery-wall')).toBeNull()
  expect(wide.view.container.querySelector('.rack-faces')).not.toBeNull()
  expect(document.documentElement.dataset.band).toBeUndefined()
  cleanup()
  // Champions League alone: two nights and the Register.
  shellCss()
  const short = phone(390, '/?only=ucl&date=' + SPECIMEN_MONDAY)
  expect(short.view.container.querySelector('.gallery-wall')).toBeNull()
  expect(short.view.container.querySelector('.rack-faces')).not.toBeNull()
  expect(short.view.container.querySelector('.rack-controls .provenance')).toBeNull()
  // The Rack's controls stand on cover black too, so they take the black stock's tokens at
  // every width, as the walls' do (Beni's Yes of 12 Dec 2026; this said `not` until then).
  const rack = getComputedStyle(short.view.container.querySelector('.rack-controls')!)
  expect(rack.getPropertyValue('--fb-amber').trim()).toBe('#F7C948')
  expect(rack.getPropertyValue('--fb-pitch').trim()).toBe('#56C083')
  cleanup()
  const ledger = phone(390, URL, 'ledger')
  expect(ledger.view.container.querySelector('.gallery-wall')).toBeNull()
  expect(document.documentElement.dataset.band).toBeUndefined()
})

it('opens the cover\'s book as the existing sheet, at the same URL, and Back closes it there', () => {
  const { view, hung } = phone(390, '/?only=ucl,pl,laliga,seriea,bundesliga,ligue1,uel&date=' + SPECIMEN_MONDAY + '&lens=poster')
  const href = window.location.href
  // The week's first book, by its marker.
  fireEvent.click(view.container.querySelector('.rack-marker')!)
  const centre = hung('center')!
  const date = centre.dataset.date!
  expect(date).toBe(books[0]!.date)
  fireEvent.click(centre.querySelector('.rack-face-hit')!)
  const opened = view.container.querySelector<HTMLElement>('.opened-book')
  expect(opened).not.toBeNull()
  expect(window.history.state).toEqual({ kickoffBook: date })
  expect(window.location.href).toBe(href)
  act(() => popTo(href.slice(window.location.origin.length)))
  expect(view.container.querySelector('.opened-book')).toBeNull()
  expect(window.location.href).toBe(href)
})

it('shows The Second Night and The Night Between in their own plates on every surface under 1280 px', () => {
  // Their own plates, not Tuesday's and Friday's, which the same week shows beside them.
  expect(getPhotograph('secondNight')!.name).toBe('second-night')
  expect(getPhotograph('midweek')!.name).toBe('midweek')
  expect(getWallBook('secondNight', 304)!.name).toBe('second-night')
  expect(getWallBook('midweek', 304)!.name).toBe('midweek')
  const second = books.find(book => book.slot === 'secondNight')!
  for (const width of [390, 1000]) {
    const { view } = phone(width)
    fireEvent.click(view.container.querySelectorAll('.rack-marker')[books.indexOf(second)]!)
    const face = view.container.querySelector(`:is(.wall-book, .rack-slide)[data-date="${second.date}"]`)!
    expect(face.getAttribute('data-position')).toBe('center')
    expect(face.querySelector('picture')!.getAttribute('data-photograph')).toBe('second-night')
    cleanup()
  }
})

it('stands the controls\' foot on the bottom safe area, once', () => {
  shellCss()
  const { view } = phone(390)
  // The device's bottom inset, beside its top one: 0 wherever the browser keeps clear of its bars.
  expect(getComputedStyle(document.documentElement).getPropertyValue('--safe-bottom').replace(/\s/g, '')).toBe('env(safe-area-inset-bottom,0px)')
  // The controls' own foot carries it, under the provenance line. jsdom cannot expand a
  // shorthand that holds var(), so the rule is read; the browser's figures are in the receipts.
  expect(view.container.querySelector(".poster-rack[data-wall='phone'] .rack-controls[data-markers] .provenance")).not.toBeNull()
  const css = readFileSync('src/shell.css', 'utf8')
  expect(css).toContain(".poster-rack[data-wall='phone'] .rack-controls[data-markers] { height: auto; justify-content: flex-start; align-items: center; column-gap: 10px; padding: 10px 12px var(--safe-bottom); }")
  // Once: no other box on the page adds the inset, so nothing is padded twice (the provenance
  // keeps its own 10 px and 4 px, and the page sets no scroll padding at the bottom). The open
  // book's pass-out check is the one other foot that carries it, and it covers the page, controls
  // and all, while it shows (Living Editions slice 1).
  expect(css.match(/safe-area-inset-bottom/g)).toHaveLength(1)
  expect(css.match(/var\(--safe-bottom\)/g)).toHaveLength(2)
  expect(css).toContain('.book-pass { flex: none; display: flex; padding: 10px 16px calc(10px + var(--safe-bottom)); background: var(--fb-cover-black); }')
  expect(css).not.toMatch(/scroll-padding-bottom|scroll-padding-block/)
})

/** The window crossing a width, as a reader's resize does: the media queries and the event. */
function resizeTo(width: number) {
  undo.push(wideWindow(width, 844))
  act(() => { window.dispatchEvent(new Event('resize')) })
}

it('hands focus on a Drift setting to Pause when the window widens to 600 px, and keeps it there back at 599', () => {
  const { view } = phone(599, URL, 'poster', 'on')
  const setting = view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift .drift-settings button[tabindex="0"]')!
  act(() => setting.focus())
  expect(document.activeElement).toBe(setting)
  resizeTo(600)
  // The Rack, with no Drift: the setting went with it, and focus did not fall to the page.
  expect(view.container.querySelector('.gallery-wall')).toBeNull()
  expect(view.container.querySelector('.the-drift')).toBeNull()
  const pause = view.container.querySelector<HTMLButtonElement>('.rack-controls .rack-stop')!
  expect(document.activeElement).toBe(pause)
  resizeTo(599)
  expect(document.activeElement).toBe(pause)
  // The Drift is back beside Pause with its one Tab stop.
  expect(view.container.querySelectorAll('.rack-controls .the-drift [tabindex="0"]')).toHaveLength(1)
  expect(view.container.querySelectorAll('.rack-controls .the-drift button:not([tabindex="-1"])')).toHaveLength(1)
})

it('hands it to the resting marker where Pause cannot be pressed, and leaves a reader who pressed elsewhere', () => {
  const { view } = phone(599)
  expect(view.container.querySelector<HTMLButtonElement>('.rack-controls .rack-stop')!.disabled).toBe(true)
  act(() => view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift button[tabindex="0"]')!.focus())
  resizeTo(600)
  const resting = view.container.querySelector('.rack-controls .rack-marker[aria-current]')
  expect(resting).not.toBeNull()
  expect(document.activeElement).toBe(resting)
  cleanup()
  // A press outside The Drift forgets it: focus stays where the reader left it.
  const again = phone(599, URL, 'poster', 'on')
  act(() => again.view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift button[tabindex="0"]')!.focus())
  fireEvent.pointerDown(document.body)
  act(() => (document.activeElement as HTMLElement).blur())
  resizeTo(600)
  expect(document.activeElement).toBe(document.body)
})

/**
 * What the page hears as a focused element is taken out of it. jsdom says nothing. Chrome 158
 * dispatches blur and focusout first, with the element still connected and no related target,
 * exactly as an explicit blur() does (measured; the receipt is in the PR).
 */
function reportRemovedFocus() {
  const remove = Node.prototype.removeChild
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    const at = document.activeElement
    if (at instanceof HTMLElement && at !== document.body && child.contains(at)) at.blur()
    return remove.call(this, child) as T
  }
  undo.push(() => { Node.prototype.removeChild = remove })
}

it.each(['says nothing', 'reports focusout'] as const)('moves only a focus that was in The Drift as the window widened, where the browser %s of its removal', browser => {
  const setting = (view: ReturnType<typeof phone>['view']) => view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift button[tabindex="0"]')!
  const heard: EventTarget[] = []
  const hear = (event: FocusEvent) => { heard.push(event.target!) }
  document.addEventListener('focusout', hear)
  undo.push(() => document.removeEventListener('focusout', hear))
  if (browser === 'reports focusout') reportRemovedFocus()

  // Focus on the setting as it leaves: Pause takes it, whatever the browser says of the removal.
  const held = phone(599, URL, 'poster', 'on')
  const roll = setting(held.view)
  act(() => roll.focus())
  resizeTo(600)
  expect(heard).toEqual(browser === 'reports focusout' ? [roll] : [])
  expect(document.activeElement).toBe(held.view.container.querySelector('.rack-controls .rack-stop'))
  cleanup()

  // Focus the reader took off it first, with no press and no other control: the page keeps it,
  // at 600 and back at 599.
  const left = phone(599, URL, 'poster', 'on')
  act(() => setting(left.view).focus())
  act(() => setting(left.view).blur())
  expect(document.activeElement).toBe(document.body)
  resizeTo(600)
  expect(document.activeElement).toBe(document.body)
  resizeTo(599)
  expect(document.activeElement).toBe(document.body)

  // Back on the setting, it is in The Drift again, and goes on to Pause.
  act(() => setting(left.view).focus())
  resizeTo(600)
  expect(document.activeElement).toBe(left.view.container.querySelector('.rack-controls .rack-stop'))
})

it('keeps focus on the cover and on a marker, and an open book open, across 600 px', () => {
  const cases = [
    ['cover', '.wall-book[data-position="center"] .rack-face-hit', ':is(.rack-slide)[data-position="center"] .rack-face-hit'],
    ['marker', '.rack-marker[aria-current]', '.rack-marker[aria-current]'],
  ] as const
  for (const [name, at599, at600] of cases) {
    const { view } = phone(599, URL, 'poster', 'on')
    const start = view.container.querySelector<HTMLElement>(at599)!
    const label = start.getAttribute('aria-label')
    act(() => start.focus())
    resizeTo(600)
    const now = document.activeElement as HTMLElement
    expect(now.matches(at600), name).toBe(true)
    expect(now.getAttribute('aria-label'), name).toBe(label)
    cleanup()
  }
  const { view, hung } = phone(599, URL, 'poster', 'on')
  fireEvent.click(hung('center')!.querySelector('.rack-face-hit')!)
  expect(view.container.querySelector('.opened-book')).not.toBeNull()
  resizeTo(600)
  expect(view.container.querySelector('.opened-book')).not.toBeNull()
})

it('keeps a cover fixture\'s names on one 13 px line, ending in an ellipsis, with its whole text', () => {
  shellCss()
  const { hung } = phone(390)
  const entries = [...hung('center')!.querySelectorAll<HTMLElement>('.cover-band .band-entry')]
  expect(entries.length).toBeGreaterThan(0)
  for (const entry of entries) {
    const names = entry.querySelector<HTMLElement>('.band-names')!
    const style = getComputedStyle(names)
    // G5-1: two lines a row, the names and then both clocks. A pair too long for the cover's
    // 272 px (Brighton & Hove Albion v Manchester United, Paris Saint-Germain v Olympique de
    // Marseille) took a second name line under the shared two-line clamp.
    expect([style.display, style.whiteSpace, style.overflow, style.textOverflow, style.fontSize]).toEqual(['block', 'nowrap', 'hidden', 'ellipsis', '13px'])
    // The text is the whole pair, so its accessible name is too; the clocks are never cut.
    const id = entry.dataset.bandFixture!
    const fixture = books.flatMap(book => book.shown).find(f => f.id === id)!
    expect(names.textContent).toBe(`${fixture.home.name} v ${fixture.away.name}`)
    const clocks = entry.querySelector<HTMLElement>('.band-clocks, .band-result')
    if (clocks) expect(getComputedStyle(clocks).whiteSpace).toBe('nowrap')
  }
})

it('under 360 px trades the lens switch and the tools between the band\'s rows, and hangs eight markers in two rows of four', () => {
  // The strip's rule keys on its count: the specimen week hangs seven slides, which fit one row
  // of 44 px targets down to 316 px; the week of 7 December hangs eight, which need 360.
  const { view } = phone(359)
  expect(view.container.querySelector('.rack-controls')!.getAttribute('data-markers')).toBe(String(books.length + 1))
  // jsdom has no layout: this reads the rules; the measured boxes at 320, 344, 359, 360 and 375
  // are in the PR's receipts (no overlap and no clipped target under 360, no change from 360).
  const css = readFileSync('src/shell.css', 'utf8')
  const at = css.indexOf('@media (max-width: 359.98px) {')
  expect(at).toBeGreaterThan(-1)
  const narrow = css.slice(at, css.indexOf('\n}\n', at))
  // The band: the lockup and the lens switch above, the tabs and the tools below, so the tabs
  // (201.63 px) and the lens switch (130) never share a row they cannot fit.
  expect(narrow).toContain("html[data-band='wall'] .imprint-band .lens-switch { inset: calc(var(--safe-top) + 8px) 12px auto auto; }")
  expect(narrow).toContain("html[data-band='wall'] .imprint-band .motion-control { inset: calc(var(--safe-top) + 52px) 56px auto auto; }")
  expect(narrow).toContain("html[data-band='wall'] .imprint-band .theme-toggle { inset: calc(var(--safe-top) + 52px) 12px auto auto; }")
  // The strip: eight 44 px targets need 360 px with 4 px each side; under it, two rows of four
  // from 4 px to 4 px of the edges.
  expect(narrow).toContain(".poster-rack[data-wall='phone'] .rack-controls[data-markers='8'] .rack-markers { flex-basis: calc(100% + 16px); display: grid; grid-template-columns: repeat(4, 44px); justify-content: space-between; }")
  // From 360 px the shipped rows stand: the lens switch on the lower row, the tools on the upper.
  expect(css).toContain("html[data-band='wall'] .imprint-band .lens-switch { inset: calc(var(--safe-top) + 52px) 12px auto auto; }")
  expect(css).toContain("html[data-band='wall'] .imprint-band .motion-control { inset: calc(var(--safe-top) + 8px) 56px auto auto; }")
  // Nothing else is scoped under 360 px.
  expect(css.match(/@media \(max-width: 35\d(\.\d+)?px\)/g)).toEqual(['@media (max-width: 359.98px)'])
})

it('an arrow key in The Drift moves the setting and leaves the book where it is', async () => {
  // #474 review, finding 15: on a phone The Drift sits inside the Rack, whose own arrow keys
  // step a book. Right on Roll chose Rush and turned Saturday to Sunday as well; with the
  // smoke still, the setting stayed and the book still turned.
  for (const motion of ['on', 'off'] as const) {
    const { view, hung } = phone(390, URL, 'poster', motion)
    if (motion === 'on') await act(async () => { document.documentElement.dataset.smoke = 'live' })
    const centre = hung('center')!.dataset.date
    const setting = () => view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift button[tabindex="0"]')!
    expect(setting().getAttribute('aria-label')).toBe('Roll: normal')
    act(() => setting().focus())
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) {
      fireEvent.keyDown(document.activeElement!, { key })
      expect(hung('center')!.dataset.date).toBe(centre)
    }
    // The setting moved where the smoke can take a choice (Roll, Rush, Roll, Creep), and stayed otherwise.
    expect(setting().getAttribute('aria-label')).toBe(motion === 'on' ? 'Creep: slow' : 'Roll: normal')
    expect(view.container.querySelector('.the-drift')!.contains(document.activeElement)).toBe(true)
    // The Rack's own arrows are untouched: from the cover, Right still steps one book.
    const face = hung('center')!.querySelector<HTMLButtonElement>('.rack-face-hit')!
    act(() => face.focus())
    fireEvent.keyDown(face, { key: 'ArrowRight' })
    expect(hung('center')!.dataset.date).not.toBe(centre)
    cleanup()
    for (const step of undo.reverse()) step()
    undo = []
    delete document.documentElement.dataset.drift
    delete document.documentElement.dataset.smoke
    window.localStorage.clear()
  }
})

it('hands focus on the band\'s Drift setting on when the desk wall narrows, and leaves a reader who had left it', () => {
  // #474 review, finding 16: the band's Drift is there only over the desk wall, so 1280 to
  // 1279, 1440 to 1279 and 1440 to 390 took a focused setting away and focus fell to the page.
  const bandSetting = (band: HTMLElement) => band.querySelector<HTMLButtonElement>('.the-drift button[tabindex="0"]')!
  for (const from of [1280, 1440]) {
    // To the Rack, which has no Drift: Pause takes it, the next control after it in the page.
    const { view, band } = phone(from, URL, 'poster', 'on')
    act(() => bandSetting(band).focus())
    expect(document.activeElement).toBe(bandSetting(band))
    resizeTo(1279)
    expect(band.querySelector('.the-drift')).toBeNull()
    expect(view.container.querySelector('.gallery-wall')).toBeNull()
    expect(document.activeElement).toBe(view.container.querySelector('.rack-controls .rack-stop'))
    cleanup()
  }
  // Where Pause cannot be pressed, the resting marker.
  const still = phone(1280)
  expect(still.view.container.querySelector<HTMLButtonElement>('.rack-controls .rack-stop')!.disabled).toBe(true)
  act(() => bandSetting(still.band).focus())
  resizeTo(1279)
  expect(document.activeElement).toBe(still.view.container.querySelector('.rack-controls .rack-marker[aria-current]'))
  cleanup()
  // To the phone's wall, which has a Drift of its own: the same setting there.
  document.documentElement.dataset.drift = 'rush'
  const narrow = phone(1440)
  expect(bandSetting(narrow.band).getAttribute('aria-label')).toBe('Rush: fast')
  act(() => bandSetting(narrow.band).focus())
  resizeTo(390)
  expect(narrow.band.querySelector('.the-drift')).toBeNull()
  const compact = narrow.view.container.querySelector<HTMLButtonElement>('.rack-controls .the-drift button[tabindex="0"]')!
  expect(compact.getAttribute('aria-label')).toBe('Rush: fast')
  expect(document.activeElement).toBe(compact)
  cleanup()
  delete document.documentElement.dataset.drift
  // A reader who took focus off the setting first is left alone, and so is one elsewhere.
  const left = phone(1440, URL, 'poster', 'on')
  act(() => bandSetting(left.band).focus())
  act(() => bandSetting(left.band).blur())
  resizeTo(1279)
  expect(document.activeElement).toBe(document.body)
  resizeTo(1440)
  const tools = left.band.querySelector<HTMLButtonElement>('.imprint-tools button')!
  act(() => tools.focus())
  resizeTo(390)
  expect(document.activeElement).toBe(tools)
})

it('still hands focus on when the stylesheet hides the band\'s Drift before the page renders again', () => {
  // Measured on the built reader, one resize in six from 1280 to 1279 with motion on: the
  // media query stops drawing the setting first, and the browser blurs a control it no longer
  // draws before React has taken it out. jsdom draws nothing, so the browser's answer is set here.
  const drawn = { value: true }
  const visibility = Object.getOwnPropertyDescriptor(Element.prototype, 'checkVisibility')
  Object.defineProperty(Element.prototype, 'checkVisibility', { configurable: true, value() { return drawn.value } })
  undo.push(() => {
    if (visibility) Object.defineProperty(Element.prototype, 'checkVisibility', visibility)
    else delete (Element.prototype as { checkVisibility?: unknown }).checkVisibility
  })
  const { view, band } = phone(1280, URL, 'poster', 'on')
  const setting = () => band.querySelector<HTMLButtonElement>('.the-drift button[tabindex="0"]')!
  act(() => setting().focus())
  // The window narrows; the stylesheet and the browser act before the resize is heard.
  undo.push(wideWindow(1279, 844))
  drawn.value = false
  act(() => setting().blur())
  expect(document.activeElement).toBe(document.body)
  act(() => { window.dispatchEvent(new Event('resize')) })
  expect(band.querySelector('.the-drift')).toBeNull()
  expect(document.activeElement).toBe(view.container.querySelector('.rack-controls .rack-stop'))

  // A reader's own blur is not that: the setting is still drawn, or the window is still wide.
  resizeTo(1280)
  drawn.value = true
  act(() => setting().focus())
  act(() => setting().blur())
  resizeTo(1279)
  expect(document.activeElement).toBe(document.body)
  resizeTo(1280)
  act(() => setting().focus())
  drawn.value = false
  act(() => setting().blur())
  drawn.value = true
  act(() => (band.querySelector<HTMLButtonElement>('.imprint-tools button')!).focus())
  resizeTo(1279)
  expect(document.activeElement).toBe(band.querySelector('.imprint-tools button'))
})
