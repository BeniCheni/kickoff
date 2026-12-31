import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import type { BookEditions } from '../../src/components/OpenedBook'
import { EDITION_KEY } from '../../src/lib/editions'
import { addDays } from '../../src/lib/time'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { popKeeping, popTo, refusingWrites, throwingStorage, wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// Browse to Apply (Living Editions, step 3): the open Sunday book with the feature on. The rules for moving
// between editions are held in tests/editions.test.ts. These hold what the reader meets: the controls, the
// focus, Escape, history, storage and the window. jsdom lays nothing out, so sizes are the browser receipts'.
const sunday = addDays(SPECIMEN_MONDAY, 6)
const URL = '/?date=' + SPECIMEN_MONDAY
const WIDTHS = [[390, 'phone'], [1000, 'page'], [1440, 'spread']] as const

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = []; vi.unstubAllEnvs(); vi.doUnmock('../../src/components/Editions'); window.localStorage.clear() })

/** The feature as a page that has just loaded has it: the visit's editions live in its module. */
async function visit(): Promise<BookEditions> {
  vi.resetModules()
  return (await import('../../src/components/Editions')).editions
}
function pageWith(editions: BookEditions | null | undefined, width = 1440) {
  undo.push(wideWindow(width, 900))
  window.history.replaceState(null, '', URL)
  const page = (given: BookEditions | null | undefined) => <><button>Elsewhere</button><FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" editions={given} /></>
  const view = render(page(editions))
  return { view, give: (given: BookEditions | null | undefined) => view.rerender(page(given)), ...book(view.container) }
}
function book(container: HTMLElement) {
  const opened = () => container.querySelector<HTMLElement>('.opened-book')
  const open = (date = sunday) => {
    const spine = container.querySelector<HTMLButtonElement>(`.book-spine[data-date="${date}"]`)!
    spine.focus()
    fireEvent.click(spine)
    return opened()!
  }
  const front = () => opened()!.querySelector<HTMLElement>('.book-front')!
  const press = (name: string | RegExp) => fireEvent.click(within(opened()!).getByRole('button', { name }))
  return {
    opened, open, front, press,
    strip: () => front().querySelector('.edition-strip .strip-words > p')!.textContent,
    /** The names of the buttons a reader can reach beside the register, in order. */
    buttons: () => within(front()).getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent),
    said: () => within(front()).getByRole('status').textContent,
  }
}
const escape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
const focused = () => document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent
const plain = (html: string) => html.replace(/(?:id|aria-labelledby)="[^"]+"/g, '')

describe('where it is drawn', () => {
  for (const [width, layout] of WIDTHS) {
    it(`the ${layout}: the title, its strip and Browse, and nothing it is not showing`, async () => {
      const at = pageWith(await visit(), width), opened = at.open()
      expect(opened.dataset).toMatchObject({ layout, editions: '' })
      // The book is still named by its title, and there is one title to read.
      const title = within(opened).getByRole('heading', { name: 'The Tower Counts' })
      expect(opened.querySelector('.book-leaf')!.getAttribute('aria-labelledby')).toBe(title.id)
      expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
      expect(at.buttons()).toEqual(['Browse editions'])
      // Every other state is laid out behind it, out of reach of focus and of a screen reader.
      const blocks = [...opened.querySelectorAll('.edition-block')]
      expect(blocks).toHaveLength(7)
      for (const block of blocks.slice(1)) {
        expect(block.hasAttribute('inert')).toBe(true)
        expect(block.getAttribute('aria-hidden')).toBe('true')
      }
      // The phone's own ticket bar says it too.
      expect(opened.querySelector('.pass-stub')?.textContent).toBe(layout === 'phone' ? 'In use: First BellPreset: Omen' : undefined)
    })
  }
  it('no other book, and no Sunday drawn as the sheet, is changed by it', async () => {
    const editions = await visit()
    const markup = (given: BookEditions | undefined, width: number, date: string) => {
      const html = plain(pageWith(given, width).open(date).outerHTML)
      cleanup(); for (const step of undo.reverse()) step(); undo = []
      return html
    }
    for (const [width, date] of [[1440, addDays(sunday, -1)], [390, addDays(sunday, -2)], [1000, addDays(sunday, -5)], [700, sunday], [340, sunday]] as const) {
      expect(markup(editions, width, date), `${date} at ${width}`).toBe(markup(undefined, width, date))
    }
  })
  it('keeps the leaf empty until the feature arrives, and draws today’s book where it never will', async () => {
    const editions = await visit(), at = pageWith(null)
    at.open()
    expect(at.front().childElementCount).toBe(0)
    expect(at.opened()!.dataset.editions).toBe('')
    expect(document.activeElement!.closest('.book-plaque')).not.toBeNull()
    at.give(editions)
    expect(at.buttons()).toEqual(['Browse editions'])
    expect(document.activeElement!.closest('.book-plaque')).not.toBeNull()
    at.give(undefined)
    expect(at.opened()!.dataset.editions).toBeUndefined()
    expect(at.front().querySelector('.book-title')!.textContent).toBe('The Tower Counts')
  })
})

describe('browse, draft, apply, undo, reset', () => {
  it('moves focus with each step, says what happened, and touches neither the matches nor the URL', async () => {
    const at = pageWith(await visit())
    at.open()
    const rows = at.opened()!.querySelector('.plaque-scroll')!.innerHTML, url = window.location.href, entries = window.history.length
    at.press('Browse editions')
    expect(focused()).toBe('Browse editions')
    expect(document.activeElement!.tagName).toBe('H3')
    expect(at.buttons()).toEqual(['Close', 'Weather Mistfall', 'Light Blood Moon', 'Print Matchbill'])
    at.press('Print Matchbill')
    expect(focused()).toBe('Draft: Matchbill')
    expect(at.front().dataset.edition).toBe('matchbill')
    // A draft is not in use: the strip keeps the edition that is, and nothing is stored.
    expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
    expect(window.localStorage.getItem(EDITION_KEY)).toBeNull()
    expect(at.buttons()).toEqual(['Cancel draft', 'Browse', 'Apply'])
    at.press('Apply')
    expect(focused()).toBe('Undo')
    expect(at.said()).toBe('Matchbill is applied.')
    expect(at.strip()).toBe('Applied / Preset: NewsprintMatchbill')
    expect(at.buttons()).toEqual(['Undo', 'Reset to First Bell', 'Browse editions'])
    expect(window.localStorage.getItem(EDITION_KEY)).toBe('matchbill')
    at.press('Undo')
    expect(focused()).toBe('Browse editions')
    expect(at.said()).toBe('First Bell is in use.')
    expect(at.buttons()).toEqual(['Browse editions'])
    expect(window.localStorage.getItem(EDITION_KEY)).toBe('first-bell')
    expect(at.opened()!.querySelector('.plaque-scroll')!.innerHTML).toBe(rows)
    expect([window.location.href, window.history.length]).toEqual([url, entries])
  })
  it('puts focus back on Browse when the panel or the draft is dropped', async () => {
    const at = pageWith(await visit())
    at.open()
    at.press('Browse editions'); at.press('Close')
    expect(focused()).toBe('Browse editions')
    expect(document.activeElement!.tagName).toBe('BUTTON')
    at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Cancel draft')
    expect(document.activeElement!.tagName).toBe('BUTTON')
    expect(at.front().dataset.edition).toBe('first-bell')
  })
  it('keeps what is in use when the book closes and opens, and when the page loads again', async () => {
    const at = pageWith(await visit(), 390)
    at.open()
    at.press('Browse editions'); at.press('Light Blood Moon'); at.press('Apply')
    act(() => popTo(URL))
    at.open()
    expect(at.strip()).toBe('In use / Preset: NocturneBlood Moon')
    expect(at.opened()!.querySelector('.pass-stub')!.textContent).toBe('In use: Blood MoonPreset: Nocturne')
    expect(at.buttons()).toEqual(['Undo', 'Reset to First Bell', 'Browse editions'])
    cleanup()
    const again = pageWith(await visit())
    again.open()
    expect(again.strip()).toBe('In use / Preset: NocturneBlood Moon')
    expect(again.buttons()).toEqual(['Reset to First Bell', 'Browse editions'])
  })
  it('leaves the picture’s place empty when its file cannot be loaded, and asks again the next time', async () => {
    const at = pageWith(await visit())
    at.open()
    const picture = () => at.front().querySelector<HTMLElement>('.edition-picture:not([data-waiting])')?.dataset.photograph
    expect(picture()).toBe('edition-first-bell')
    at.press('Browse editions'); at.press('Print Matchbill')
    // First Bell stays until the draft's picture is ready.
    expect(picture()).toBe('edition-first-bell')
    fireEvent.error(at.front().querySelector('.edition-picture[data-waiting] img')!)
    expect(picture()).toBeUndefined()
    // Nor is it another edition's while the one in use comes back.
    const arrive = () => fireEvent.load(at.front().querySelector('.edition-picture[data-waiting] img')!)
    at.press('Cancel draft')
    expect(picture()).toBeUndefined()
    arrive()
    expect(picture()).toBe('edition-first-bell')
    at.press('Browse editions'); at.press('Print Matchbill')
    arrive()
    expect(picture()).toBe('edition-matchbill')
  })
})

describe('Escape closes one layer at a time', () => {
  const places = {
    'the panel or the card': () => {},
    'the matches': () => document.querySelector<HTMLElement>('.opened-book [data-fixture-id]')!.closest<HTMLElement>('.plaque-scroll')!.focus(),
    'the page round the book': () => [...document.querySelectorAll('button')].find(button => button.textContent === 'Elsewhere')!.focus(),
    'nothing at all': () => (document.activeElement as HTMLElement).blur(),
  }
  for (const [name, go] of Object.entries(places)) {
    it(`with focus in ${name}`, async () => {
      const at = pageWith(await visit())
      at.open()
      at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Browse')
      go(); escape()
      expect(at.front().dataset.view).toBe('draft')
      expect(focused()).toBe('Draft: Mistfall')
      go(); escape()
      expect(at.front().dataset.view).toBe('closed')
      expect(focused()).toBe('Browse editions')
      const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
      undo.push(() => back.mockRestore())
      go(); escape()
      expect(back).toHaveBeenCalledOnce()
    })
  }
  it('and leaves an Escape that something else has handled alone', async () => {
    const at = pageWith(await visit())
    at.open()
    at.press('Browse editions')
    const taken = (event: Event) => event.preventDefault()
    window.addEventListener('keydown', taken, true)
    undo.push(() => window.removeEventListener('keydown', taken, true))
    escape()
    expect(at.front().dataset.view).toBe('browse')
  })
})

describe('Back, Forward and the window', () => {
  it('Back closes the book with a draft open, and Forward opens it without the draft', async () => {
    const at = pageWith(await visit())
    at.open()
    const entry: unknown = window.history.state
    at.press('Browse editions'); at.press('Print Matchbill'); at.press('Apply')
    at.press('Browse editions'); at.press('Weather Mistfall')
    act(() => popTo(URL))
    expect(at.opened()).toBeNull()
    act(() => { window.history.replaceState(entry, '', URL); popKeeping(URL) })
    expect(at.opened()).not.toBeNull()
    expect([at.front().dataset.view, at.front().dataset.edition]).toEqual(['closed', 'matchbill'])
    expect(at.buttons()).toEqual(['Undo', 'Reset to First Bell', 'Browse editions'])
  })
  it('keeps a draft across every layout, the sheet that cannot draw it included', async () => {
    const at = pageWith(await visit(), 390)
    at.open()
    at.press('Browse editions'); at.press('Print Matchbill')
    for (const [width, layout] of [[1000, 'page'], [700, 'sheet'], [1440, 'spread'], [340, 'sheet'], [390, 'phone']] as const) {
      undo.push(wideWindow(width, 900))
      act(() => { window.dispatchEvent(new Event('resize')) })
      expect(at.opened()!.dataset.layout).toBe(layout === 'sheet' ? undefined : layout)
      if (layout === 'sheet') expect(at.opened()!.querySelector('.edition-strip')).toBeNull()
      else expect([at.front().dataset.view, at.front().dataset.edition]).toEqual(['draft', 'matchbill'])
    }
    // On the sheet Escape is the book's: it has no draft that the reader can see.
    undo.push(wideWindow(340, 900))
    act(() => { window.dispatchEvent(new Event('resize')) })
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
    undo.push(() => back.mockRestore())
    escape()
    expect(back).toHaveBeenCalledOnce()
  })
})

describe('storage that will not keep an edition', () => {
  /** A write that goes nowhere and says nothing, as some private windows do. */
  function droppedWrites() {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {})
    return () => setItem.mockRestore()
  }
  /** What a reader who blocks storage meets: the page is given none, and reaching for it throws. */
  function noStorage() {
    const own = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError') } })
    return () => Object.defineProperty(globalThis, 'localStorage', own)
  }
  const failures = { 'a write that throws': () => refusingWrites().restore, 'a write that is dropped': droppedWrites, 'no storage at all': noStorage }
  for (const [name, break_] of Object.entries(failures)) {
    it(`${name}: the draft stays, and can be used for this visit or tried again`, async () => {
      const mend = break_()
      try {
        const editions = await visit(), at = pageWith(editions, 390)
        at.open()
        at.press('Browse editions'); at.press('Light Blood Moon'); at.press('Apply')
        expect(focused()).toBe('Couldn’t apply edition')
        expect(at.front().querySelector('[data-on] .card-words')!.textContent).toBe('Storage is blocked. Your draft is still open. First Bell is still in use.')
        expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
        expect(at.buttons()).toEqual(['Cancel draft', 'Use for this visit', 'Try again', 'Browse editions'])
        at.press('Try again')
        expect(focused()).toBe('Couldn’t apply edition')
        at.press('Use for this visit')
        expect(focused()).toBe('Undo')
        expect(at.strip()).toBe('For this visitBlood Moon')
        expect(at.opened()!.querySelector('.pass-stub')!.textContent).toBe('Blood MoonFor this visit')
        act(() => popTo(URL))
        at.open()
        expect(at.strip()).toBe('For this visitBlood Moon')
      } finally { mend() }
      cleanup()
      // The next load has nothing of it.
      const again = pageWith(await visit())
      again.open()
      expect(again.strip()).toBe('In use / Preset: OmenFirst Bell')
    })
  }
  it('storage that throws on every call, from the first: the same, and nowhere that it is for this visit', async () => {
    const mend = throwingStorage()
    try {
      const at = pageWith(await visit(), 390)
      at.open()
      at.press('Browse editions'); at.press('Light Blood Moon'); at.press('Apply')
      expect(focused()).toBe('Couldn’t apply edition')
      expect(at.front().querySelector('[data-on] .card-words')!.textContent).toBe('Storage is blocked. Your draft is still open. First Bell is still in use.')
      expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
      expect(at.buttons()).toEqual(['Cancel draft', 'Use it anyway', 'Try again', 'Browse editions'])
      at.press('Try again')
      expect(focused()).toBe('Couldn’t apply edition')
      at.press('Use it anyway')
      expect(focused()).toBe('Undo')
      expect(at.said()).toBe('Blood Moon is in use.')
      expect(at.strip()).toBe('In use / Preset: NocturneBlood Moon')
      expect(at.opened()!.querySelector('.pass-stub')!.textContent).toBe('In use: Blood MoonPreset: Nocturne')
      act(() => popTo(URL))
      at.open()
      expect(at.strip()).toBe('In use / Preset: NocturneBlood Moon')
    } finally { mend() }
    cleanup()
    // The next load has nothing of it.
    const again = pageWith(await visit())
    again.open()
    expect(again.strip()).toBe('In use / Preset: OmenFirst Bell')
  })
  it('Try again applies the draft once storage works', async () => {
    const { restore } = refusingWrites(), at = pageWith(await visit())
    at.open()
    try { at.press('Browse editions'); at.press('Print Matchbill'); at.press('Apply') } finally { restore() }
    at.press('Try again')
    expect(at.strip()).toBe('Applied / Preset: NewsprintMatchbill')
    expect(window.localStorage.getItem(EDITION_KEY)).toBe('matchbill')
  })
})

describe('storage that cannot be checked', () => {
  /** Reads of this key throw from the first write on, and so does every write after it: nothing can be taken back. */
  function lostAfterWriting() {
    const { getItem, setItem, removeItem } = Storage.prototype
    let wrote = false
    const spies = [
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key) { if (wrote && key === EDITION_KEY) throw new Error('read'); return getItem.call(this, key) }),
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) { if (wrote && key === EDITION_KEY) throw new Error('write'); setItem.call(this, key, value); wrote ||= key === EDITION_KEY }),
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(function (this: Storage, key) { if (wrote && key === EDITION_KEY) throw new Error('write'); removeItem.call(this, key) }),
    ]
    return () => { for (const spy of spies) spy.mockRestore() }
  }
  it('says the draft may be saved, and nowhere that it is for this visit', async () => {
    const mend = lostAfterWriting()
    try {
      const at = pageWith(await visit(), 390)
      at.open()
      at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Apply')
      expect(at.front().querySelector('[data-on] .card-words')!.textContent).toBe('Storage failed. The draft may be saved. First Bell is still in use.')
      expect(at.buttons()).toEqual(['Cancel draft', 'Use it anyway', 'Try again', 'Browse editions'])
      at.press('Use it anyway')
      expect(at.said()).toBe('Mistfall is in use.')
      expect(at.strip()).toBe('In use / Preset: NocturneMistfall')
      expect(at.opened()!.querySelector('.pass-stub')!.textContent).toBe('In use: MistfallPreset: Nocturne')
    } finally { mend() }
  })
})

describe('another tab', () => {
  /** What a browser does in every other tab once one has written: the value is there, and then the event comes. */
  const elsewhere = (value: string | null, key: string | null = EDITION_KEY) => act(() => {
    if (value === null) window.localStorage.clear()
    else window.localStorage.setItem(key!, value)
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: value, storageArea: window.localStorage }))
  })
  it('shows what that tab stored, and moves focus only if its button has gone', async () => {
    const at = pageWith(await visit(), 390)
    at.open()
    at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Apply')
    const list = at.opened()!.querySelector<HTMLElement>('.plaque-scroll')!
    list.focus()
    elsewhere('matchbill')
    expect(at.strip()).toBe('In use / Preset: NewsprintMatchbill')
    expect(at.opened()!.querySelector('.pass-stub')!.textContent).toBe('In use: MatchbillPreset: Newsprint')
    expect(at.said()).toBe('Matchbill is in use.')
    expect(at.buttons()).toEqual(['Reset to First Bell', 'Browse editions'])
    expect(document.activeElement).toBe(list)
    at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Apply')
    expect(focused()).toBe('Undo')
    elsewhere('blood-moon')
    expect(focused()).toBe('Browse editions')
    expect(window.localStorage.getItem(EDITION_KEY)).toBe('blood-moon')
    // A tab that clears its storage names no key.
    elsewhere(null, null)
    expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
  })
  it('puts focus on Browse when its button goes while the reader is in that other tab', async () => {
    const at = pageWith(await visit())
    at.open()
    at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Apply')
    // Leaving the tab blurs the button, which stays the page's active element.
    fireEvent.blur(document.activeElement!)
    expect(focused()).toBe('Undo')
    elsewhere('blood-moon')
    expect(focused()).toBe('Browse editions')
    // A blur that takes focus out of the leaf is the end of it: nothing is given back.
    at.press('Browse editions'); at.press('Weather Mistfall'); at.press('Apply')
    act(() => (document.activeElement as HTMLElement).blur())
    elsewhere('matchbill')
    expect(document.activeElement).toBe(document.body)
  })
  it('leaves a draft where it is, and is not told of any other key', async () => {
    const at = pageWith(await visit())
    at.open()
    at.press('Browse editions'); at.press('Print Matchbill')
    // The other tab has stored an edition, and what arrives first is about another key: nothing is read for that.
    window.localStorage.setItem(EDITION_KEY, 'blood-moon')
    elsewhere('dark', 'kickoff-theme')
    expect(at.said()).toBe('')
    expect(at.strip()).toBe('In use / Preset: OmenFirst Bell')
    elsewhere('blood-moon')
    expect([at.front().dataset.view, at.front().dataset.edition]).toEqual(['draft', 'matchbill'])
    expect(focused()).toBe('Draft: Matchbill')
    expect(at.strip()).toBe('In use / Preset: NocturneBlood Moon')
  })
  it('is listened to while the book is open and not after, and is caught up with when it opens again', async () => {
    const on = vi.spyOn(window, 'addEventListener'), off = vi.spyOn(window, 'removeEventListener')
    undo.push(() => { on.mockRestore(); off.mockRestore() })
    const listening = () => on.mock.calls.filter(([type]) => type === 'storage').length - off.mock.calls.filter(([type]) => type === 'storage').length
    const at = pageWith(await visit())
    expect(listening()).toBe(0)
    at.open()
    expect(listening()).toBe(1)
    act(() => popTo(URL))
    expect(listening()).toBe(0)
    elsewhere('matchbill')
    at.open()
    expect(at.strip()).toBe('In use / Preset: NewsprintMatchbill')
    expect(listening()).toBe(1)
    cleanup()
    expect(listening()).toBe(0)
  })
})

describe('what the stylesheet and the browser’s own figures decide', () => {
  /** The sentences that show, by the rules of src/shell.css that say when. */
  function sentences(at: ReturnType<typeof pageWith>) {
    const rules = readFileSync('src/shell.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\.(?:edition-credit|credit-)[^{}]*\{[^{}]*display:[^{}]*\}/g)!
    const sheet = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: rules.join('\n') }))
    try { return [...at.front().querySelectorAll('[data-on] .edition-credit > span')].filter(line => getComputedStyle(line).display !== 'none').map(line => line.textContent!.trim()) } finally { sheet.remove() }
  }
  const fail = (at: ReturnType<typeof pageWith>, images: string) => { for (const image of [...at.front().querySelectorAll(images)]) fireEvent.error(image) }
  it('says the photographs are generated in the panel while any shows, and elsewhere of the large one alone', async () => {
    const at = pageWith(await visit()), title = 'The title is ILLUSTRATIVE.', both = 'The title and tagline are ILLUSTRATIVE.'
    at.open()
    expect(sentences(at)).toEqual(['The photograph is generated.', both])
    at.press('Browse editions')
    expect(sentences(at)).toEqual(['Every photograph is generated.', title])
    fail(at, '.edition-picture img')
    expect(at.front().querySelectorAll('.edition-thumb')).toHaveLength(3)
    expect(sentences(at)).toEqual(['Every photograph is generated.', title])
    fail(at, '.edition-tile:not(:last-child) img')
    expect(at.front().querySelectorAll('.edition-thumb')).toHaveLength(1)
    expect(sentences(at)).toEqual(['Every photograph is generated.', title])
    at.press('Close')
    expect(sentences(at)).toEqual([both])
    at.press('Browse editions')
    fail(at, '.edition-tile img')
    expect(sentences(at)).toEqual([title])
  })
  it('lets the sync line at the page’s foot break while the phone’s book is open over it, and at no other time', async () => {
    // A line that does not break makes a phone lay the page out wider and taller than its screen at 200% text, and the book with it.
    const rules = readFileSync('src/shell.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/(?<=[;}]\s*)[^{};@]*\.provenance-sync(?![\w-])[^{}]*\{[^{}]*white-space:[^{}]*\}/g)!
    const sheet = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: rules.filter(rule => !rule.includes('.page-sync')).join('\n') }))
    undo.push(() => sheet.remove())
    const line = () => getComputedStyle(document.querySelector('.page-foot .provenance-sync')!).whiteSpace
    const editions = await visit()
    for (const [width, given, open] of [[390, editions, 'normal'], [390, undefined, 'nowrap'], [1000, editions, 'nowrap'], [1440, editions, 'nowrap'], [340, editions, 'nowrap']] as const) {
      const at = pageWith(given, width)
      expect(line(), `${width}, closed`).toBe('nowrap')
      at.open()
      expect(line(), `${width}, open`).toBe(open)
      act(() => popTo(URL))
      expect(line(), `${width}, closed again`).toBe('nowrap')
      cleanup()
    }
  })
  it('goes to the top of a leaf that will not rest at a card’s head', async () => {
    const at = pageWith(await visit(), 390), leaf = at.open().querySelector<HTMLElement>('.book-leaf')!
    // 390 × 844 at 200%: the storage card is from 134 to 609 on the leaf, 794 px of it show, and it rests at 0 and at 220.
    let stands = 220
    leaf.setAttribute('data-scroller', 'leaf')
    Object.defineProperty(leaf, 'scrollTop', { configurable: true, get: () => stands, set: (to: number) => { stands = to < 110 ? 0 : 220 } })
    Object.defineProperty(leaf, 'clientHeight', { configurable: true, value: 794 })
    const boxes = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.matches('.edition-blocked[data-on] .edition-card') ? new DOMRect(8, 134 - stands, 374, 475) : this.matches('.edition-card') ? new DOMRect(8, 20, 374, 300) : new DOMRect()
    })
    const { restore } = refusingWrites()
    undo.push(() => { restore(); boxes.mockRestore() })
    at.press('Browse editions'); at.press('Print Matchbill')
    expect(stands).toBe(220)
    at.press('Apply')
    expect(focused()).toBe('Couldn’t apply edition')
    expect(stands).toBe(0)
  })
  it('cuts the title until its longest word is inside its column', async () => {
    const measured = { offsetHeight: () => 60, clientWidth: () => 156, scrollWidth: (cut: number) => Math.round(183 * cut) }
    const own = Object.keys(measured).map(name => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
    for (const [name, figure] of Object.entries(measured)) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) {
      return this.classList.contains('edition-title') ? figure(Number(this.closest<HTMLElement>('.book-front')!.style.getPropertyValue('--edition-cut') || 1)) : 0
    } })
    undo.push(() => { for (const [name, was] of own) if (was) Object.defineProperty(HTMLElement.prototype, name, was); else Reflect.deleteProperty(HTMLElement.prototype, name) })
    const at = pageWith(await visit(), 390)
    at.open()
    expect(at.front().style.getPropertyValue('--edition-cut')).toBe('0.8')
    expect(at.front().hasAttribute('data-alone')).toBe(false)
  })
})

describe('the switch, read in src/App.tsx alone', () => {
  async function shell(value?: string) {
    vi.resetModules()
    if (value) vi.stubEnv('VITE_EDITIONS', value)
    const { default: App } = await import('../../src/App')
    undo.push(wideWindow(1440, 900))
    window.history.replaceState(null, '', URL)
    const view = render(<App />)
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    return { view, ...book(view.container) }
  }
  for (const value of [undefined, 'off', 'true', '1']) {
    it(`is off when it is ${value ?? 'not set'}`, async () => {
      const loaded = vi.fn()
      vi.doMock('../../src/components/Editions', () => { loaded(); return {} })
      const at = await shell(value)
      expect(at.open().dataset.editions).toBeUndefined()
      expect(at.front().querySelector('.book-title')!.textContent).toBe('The Tower Counts')
      expect(loaded).not.toHaveBeenCalled()
    })
  }
  it('is on when it is on, under the header’s own menu', async () => {
    const at = await shell('on')
    at.open()
    await vi.waitFor(() => expect(at.buttons()).toEqual(['Browse editions']), { timeout: 10_000 })
    // The leaf arrives in a drawing of its own, and its store is listened to only once that has settled: a press
    // in between is kept, and shows a moment later.
    at.press('Browse editions')
    await vi.waitFor(() => expect(at.front().dataset.view).toBe('browse'))
    escape()
    expect(at.front().dataset.view).toBe('closed')
  })
  it('gives today’s book when the feature cannot be loaded', async () => {
    vi.doMock('../../src/components/Editions', () => { throw new Error('the chunk is gone') })
    const at = await shell('on')
    at.open()
    await vi.waitFor(() => expect(at.opened()!.dataset.editions).toBeUndefined(), { timeout: 10_000 })
    expect(at.front().querySelector('.book-title')!.textContent).toBe('The Tower Counts')
  })
})
