// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FACES_LIMIT, FACES_SHOW, LATE_BOOT, PAGE_OWNED, facesHold } from '../app/boot'

// The page's two scripts that keep it unseen until its typefaces have come, as the parser runs
// them. What they spare a reader is measured in a real browser, by web/scripts/first-wall.mjs.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('../app/shell', () => ({ Shell: () => <main /> }))

type Face = { family: string, status: string, loaded: Promise<unknown>, come: () => void, fail: () => void }
function face(family: string, status = 'loading'): Face {
  let come = () => {}, fail = () => {}
  const loaded = new Promise<void>((resolve, reject) => { come = resolve; fail = () => reject(new Error('refused')) })
  return { family, status, loaded, come, fail }
}
let faces: Face[] = [], asked: string[] = []
const hidden = () => document.documentElement.hasAttribute('data-faces')
const run = (code: string) => { (0, eval)(code) }
const settle = () => vi.advanceTimersByTimeAsync(0)
beforeEach(() => {
  vi.useFakeTimers()
  faces = []; asked = []
  Object.defineProperty(document, 'fonts', { configurable: true, value: {
    forEach: (each: (face: Face) => void) => faces.forEach(each),
    load: (font: string) => { asked.push(font); return Promise.reject(new Error('refused')) },
  } })
})
afterEach(() => {
  vi.useRealTimers()
  delete (document as { fonts?: unknown }).fonts
  document.documentElement.removeAttribute('data-faces')
  history.replaceState(null, '')
})

it('keeps the page unseen until the last face its words are in has come', async () => {
  const oswald = face('Oswald'), caslon = face('"Libre Caslon Text"')
  faces = [oswald, caslon, face('Kickoff Display', 'unloaded'), face('Oswald', 'loaded')]
  run(facesHold(['1em "Kickoff Display"']))
  expect(asked).toEqual(['1em "Kickoff Display"'])
  run(FACES_SHOW)
  await settle()
  expect(hidden()).toBe(true)
  oswald.come(); await settle()
  expect(hidden()).toBe(true)
  caslon.come(); await settle()
  expect(hidden()).toBe(false)
})

it('takes a face that is refused for one that has come', async () => {
  const oswald = face('Oswald')
  faces = [oswald]
  run(facesHold([])); run(FACES_SHOW)
  oswald.fail(); await settle()
  expect(hidden()).toBe(false)
})

it('waits for no face that moves nothing, and not at all where every face is there', async () => {
  for (const waiting of [[face('Inter'), face('"Chakra Petch"'), face('"Kickoff Mono"')], []]) {
    faces = waiting
    run(facesHold([])); run(FACES_SHOW); await settle()
    expect(hidden()).toBe(false)
  }
  // The text of the next kickoff and of the sync line wraps as this one comes.
  faces = [face('"Kickoff Mono Text"')]
  run(facesHold([])); run(FACES_SHOW); await settle()
  expect(hidden()).toBe(true)
})

it('shows the page when the time is up, whether or not its HTML has all come', async () => {
  expect(FACES_LIMIT).toBe(10_000)
  for (const ended of [true, false]) {
    faces = [face('Oswald')]
    run(facesHold([]))
    if (ended) run(FACES_SHOW)
    await vi.advanceTimersByTimeAsync(FACES_LIMIT - 1)
    expect(hidden()).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(hidden()).toBe(false)
  }
})

it('never puts the page away in a browser that cannot say when a face has come', () => {
  Object.defineProperty(document, 'fonts', { configurable: true, value: undefined })
  run(facesHold(['1em "Kickoff Display"'])); run(FACES_SHOW)
  expect(hidden()).toBe(false)
})

it('ends with the app taking the page over, as the Vite app paints whatever its faces do', async () => {
  const oswald = face('Oswald')
  faces = [oswald]
  run(facesHold([])); run(FACES_SHOW)
  await vi.advanceTimersByTimeAsync(FACES_LIMIT - 1)
  expect(hidden()).toBe(true)
  // At once: a book that is open takes the keyboard in the same step, and nothing unseen can.
  document.dispatchEvent(new Event(PAGE_OWNED))
  expect(hidden()).toBe(false)
  oswald.come(); await settle()
  expect(hidden()).toBe(false)
})

it('goes on when a script of the page fails, since its faces are still to come', async () => {
  const oswald = face('Oswald')
  faces = [oswald]
  run(LATE_BOOT); run(facesHold([])); run(FACES_SHOW)
  const script = document.createElement('script')
  script.setAttribute('src', location.origin + '/_next/static/chunks/a.js')
  document.head.append(script)
  script.dispatchEvent(new Event('error'))
  script.remove()
  expect(document.documentElement.hasAttribute('data-app-late')).toBe(true)
  document.documentElement.removeAttribute('data-app-late')
  await settle()
  expect(hidden()).toBe(true)
  oswald.come(); await settle()
  expect(hidden()).toBe(false)
})

it('puts the page away on a screen alone, so one that is printed in that time has its words', () => {
  const rules = readFileSync('app/globals.css', 'utf8').split('\n').filter(line => line.includes('html[data-faces]'))
  expect(rules).toEqual(['@media screen { html[data-faces] body, html[data-faces] body * { visibility: hidden !important; } }'])
})

it("asks early for the faces of each page's own first screen, around the page's HTML", async () => {
  const { default: Home } = await import('../app/page')
  const page = async (query: Record<string, string>) => renderToStaticMarkup(await Home({ searchParams: Promise.resolve(query) }))
  const text = '1em "Kickoff Mono Text"', title = '1em "Kickoff Display"', aside = 'italic 1em "Libre Caslon Text"'
  for (const [query, ask] of [[{}, [text, aside, title]], [{ lens: 'ledger' }, [text]], [{ tab: 'table', lens: 'ledger' }, [text, title]], [{ tab: 'moments' }, [text]]] as const) {
    expect(await page(query)).toBe(`<script data-kickoff-faces="">${facesHold(ask)}</script><main></main><script data-kickoff-faces="">${FACES_SHOW}</script>`)
  }
})
