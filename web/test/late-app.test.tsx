// @vitest-environment jsdom
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LATE_AFTER, LATE_BOOT, PAGE_OWNED } from '../app/boot'
import { Shell } from '../app/shell'

// The two scripts the Next app's page runs before its app does, together as the parser runs them:
// the one that puts the wall's dark stage over the server's Rack, and the one that gives the Rack
// back when the app does not come. The real browser's turn is web/scripts/late-app.mjs's.
const root = document.documentElement
let undo: (() => void)[] = []
let asked: object[] = []
let width = 0
const told = new Set<() => void>()
/** The window at another width, as its media queries tell of it. */
function sizeTo(px: number) { width = px; for (const fn of [...told]) fn() }
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-28T17:00:00Z') })
  asked = []
  told.clear()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { const [, side, px] = /\((min|max)-width: ([\d.]+)px\)/.exec(query) ?? []; return !!px && (side === 'min' ? width >= Number(px) : width <= Number(px)) },
    addEventListener: (_: string, fn: () => void) => told.add(fn), removeEventListener: (_: string, fn: () => void) => told.delete(fn),
  }))
  vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => asked as PerformanceEntryList)
})
afterEach(() => {
  document.dispatchEvent(new Event(PAGE_OWNED))
  for (const step of undo.reverse()) step()
  undo = []
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function run(code: string, script: HTMLScriptElement | null = null) {
  Object.defineProperty(document, 'currentScript', { value: script, configurable: true })
  try { (0, eval)(code) } finally { delete (document as { currentScript?: unknown }).currentScript }
}
/** The server's page in this window, up to its Rack. Returns the Rack's region. */
function serve(px = 1440, since = 0) {
  sizeTo(px)
  vi.spyOn(performance, 'now').mockReturnValue(since)
  run(LATE_BOOT)
  document.body.innerHTML = renderToString(<Shell search="?date=2026-12-07" />)
  const region = document.querySelector<HTMLElement>('.poster-rack')!
  const script = region.querySelector<HTMLScriptElement>('script[data-kickoff-wall]')!
  run(script.textContent!, script)
  return region
}
const own = location.origin + '/_next/static/chunks/a.js'
function fail(tag: 'script' | 'link' | 'img', address: string) {
  const node = document.createElement(tag)
  node.setAttribute(tag === 'link' ? 'href' : 'src', address)
  document.head.append(node)
  undo.push(() => node.remove())
  node.dispatchEvent(new Event('error'))
}
const wall = (region: HTMLElement) => [region.dataset.wall ?? null, root.hasAttribute('data-app-late')]

it('leaves the stage up for ten seconds from when the page began to load, and then gives the Rack back', () => {
  const region = serve(1440, 1200)
  expect(wall(region)).toEqual(['desk', false])
  vi.advanceTimersByTime(LATE_AFTER - 1201)
  expect(wall(region)).toEqual(['desk', false])
  vi.advanceTimersByTime(1)
  expect(wall(region)).toEqual([null, true])
  expect(LATE_AFTER).toBe(10_000)
})

it("gives it back at once when one of the page's own script files fails, and for nothing else", () => {
  const region = serve(390)
  fail('script', 'https://elsewhere.example/_next/a.js')
  fail('script', location.origin + '/other.js')
  fail('img', location.origin + '/_next/a.png')
  fail('link', own)
  expect(wall(region)).toEqual(['phone', false])
  fail('script', own)
  expect(wall(region)).toEqual([null, true])
})

// A file's record: the bytes that travelled, the bytes that were read, and the status.
it.each([
  ['blocked', [0, 0, 0], true], ['missing', [390, 90, 404], true], ['refused with nothing said', [300, 0, 503], true],
  ['here', [9300, 9000, 200], false], ['kept from before', [0, 9000, 200], false], ['asked after and not changed', [300, 9000, 304], false],
  // Safari keeps no status, and reads nothing of a healthy file from its cache. So nothing is known of this one.
  ["kept from before, in Safari's words", [0, 0, undefined], false], ["here, in Safari's words", [9300, 9000, undefined], false],
] as const)('knows of a file that was %s before it was listening', (_, [transferSize, decodedBodySize, responseStatus], late) => {
  asked = [{ name: own, initiatorType: 'script', transferSize, decodedBodySize, responseStatus }, { name: own, initiatorType: 'link', decodedBodySize: 0, responseStatus: 0 }, { name: location.origin + '/x.js', initiatorType: 'script', decodedBodySize: 0, responseStatus: 0 }]
  const region = serve()
  expect(wall(region)).toEqual(late ? [null, true] : ['desk', false])
  // What a record cannot say is left to the ten seconds.
  vi.advanceTimersByTime(LATE_AFTER)
  expect(wall(region)).toEqual([null, true])
})

it('does not put the stage up again when the window changes size', () => {
  const region = serve(1440)
  for (const [px, hangs] of [[390, 'phone'], [1000, null], [1440, 'desk']] as const) {
    sizeTo(px)
    expect(wall(region), `${px}, before`).toEqual([hangs, false])
  }
  fail('script', own)
  for (const px of [390, 1000, 1440]) {
    sizeTo(px)
    expect(wall(region), `${px}, after`).toEqual([null, true])
  }
})

it('stands down when the app has the page, before or after it gave the Rack back', () => {
  const region = serve()
  document.dispatchEvent(new Event(PAGE_OWNED))
  fail('script', own)
  vi.advanceTimersByTime(LATE_AFTER * 2)
  expect(wall(region)).toEqual(['desk', false])
  const second = serve()
  fail('script', own)
  expect(root.hasAttribute('data-app-late')).toBe(true)
  document.dispatchEvent(new Event(PAGE_OWNED))
  expect(wall(second)).toEqual([null, false])
})
