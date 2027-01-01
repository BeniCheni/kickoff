// @vitest-environment jsdom
//
// A web suite with a document, as late-app.test.tsx is: jsdom is the repo root's, found by walking
// up, as the build finds its tsx. Everything else here stays server markup on node.
import { act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PAGE_OWNED } from '../app/boot'
import { Shell } from '../app/shell'

vi.hoisted(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true })

let root: Root | undefined
let host: HTMLElement

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T17:00:00Z') })
  // jsdom has no matchMedia. No query matches: a window between the phone's and the desk's.
  vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  host.remove()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** The page as the reader gets it: the server's HTML for the address, then the app taking it over. */
function visit(address: string) {
  window.history.replaceState(null, '', address)
  const page = <Shell search={new URL(address, 'http://n').search} />
  host = document.createElement('div')
  host.innerHTML = renderToString(page)
  document.body.append(host)
  const served = host.innerHTML
  const recovered: unknown[] = []
  act(() => { root = hydrateRoot(host, page, { onRecoverableError(error) { recovered.push(error) } }) })
  expect(recovered).toEqual([])
  return served
}
const one = (selector: string) => host.querySelector<HTMLElement>(selector)!
const named = (scope: string, name: string) => [...host.querySelectorAll<HTMLElement>(`${scope} button`)].find(node => node.textContent!.trim().endsWith(name))!
const press = (node: HTMLElement) => act(() => node.click())
const tab = (name: string) => press(named('nav[aria-label="Primary"]', name))
const lens = (name: string) => press(named('.lens-switch', name))
/** jsdom does not walk the session's history, so a test stands where Back or Forward would land. */
const land = (address: string) => act(() => {
  window.history.replaceState(null, '', address)
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
})
const here = () => window.location.pathname + window.location.search + window.location.hash
const league = () => one('[data-league][aria-pressed="true"]').dataset.league
const shown = () => one('.week-filters').getAttribute('aria-label')

it('comes Forward to the Table on the league the address names (issue 360)', () => {
  visit('/?lens=ledger&only=pl,uel&date=2026-11-25#read')
  const fixtures = here()
  tab('Table')
  expect(league()).toBe('laliga')
  press(one('[data-league="pl"]'))
  const table = here()
  expect(table).toContain('league=pl')
  expect(table).toContain('#read')
  const leader = one('.register-name').textContent
  land(fixtures)
  expect(shown()).toBe('Filters, 2 of 14 competitions shown')
  land(table)
  expect(league()).toBe('pl')
  expect(one('.register-name').textContent).toBe(leader)
  expect(here()).toBe(table)
})

it('keeps the filters and the week chosen since the page was opened, whatever mounts again', () => {
  visit('/?date=2026-11-25')
  press(named('.filter-panel', 'La Liga'))
  press(one('.week-next'))
  const [filters, week] = [shown(), one('.week-range').textContent]
  expect(filters).toBe('Filters, 13 of 14 competitions shown')
  lens('Ledger')
  expect([shown(), one('.week-range').textContent]).toEqual([filters, week])
  const ledger = here()
  tab('Table')
  land(ledger)
  expect([shown(), one('.week-range').textContent]).toEqual([filters, week])
})

it('hydrates the view the request asked for, and the first value of a repeated key', () => {
  const served = visit('/?tab=table&league=seriea&league=pl&lens=nope&x=1&x=2')
  expect(served).toMatch(/aria-pressed="true" data-league="seriea"/)
  expect(league()).toBe('seriea')
  expect(new URLSearchParams(window.location.search).getAll('x')).toEqual(['1', '2'])
})

it("tells the page's own script that the app has the page, once (web/app/boot.ts)", () => {
  const owned = vi.fn()
  document.addEventListener(PAGE_OWNED, owned)
  visit('/')
  tab('Table')
  document.removeEventListener(PAGE_OWNED, owned)
  expect(owned).toHaveBeenCalledTimes(1)
})
