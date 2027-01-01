import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

// A server cannot know the window, so it sends the Rack, and a script inside it names the wall the
// window will hang before anything is painted. jsdom has no layout: what the stage looks like is
// web/scripts/first-wall.mjs's to measure, in both apps.
let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

const page = <FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" version="0.0.0" />
/** The server's HTML in the document, and its own script run as the parser runs it, in this window. */
function serve(width: number, search = '') {
  undo.push(wideWindow(width, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY + search)
  const host = document.createElement('div')
  host.innerHTML = renderToString(page)
  document.body.append(host)
  undo.push(() => host.remove())
  const script = host.querySelector<HTMLScriptElement>('script[data-kickoff-wall]')
  if (script) {
    Object.defineProperty(document, 'currentScript', { value: script, configurable: true })
    try { (0, eval)(script.textContent!) } finally { delete (document as { currentScript?: unknown }).currentScript }
  }
  return { host, script, region: host.querySelector<HTMLElement>('.poster-rack')! }
}
function hydrate(host: HTMLElement) {
  let root: Root | undefined
  const recovered: unknown[] = []
  act(() => { root = hydrateRoot(host, page, { onRecoverableError(error) { recovered.push(error) } }) })
  undo.push(() => act(() => root?.unmount()))
  expect(recovered).toEqual([])
}

it.each([[1440, 'desk'], [1280, 'desk'], [1279, undefined], [600, undefined], [599, 'phone'], [360, 'phone']])(
  'names the wall a window %i px wide will hang before the app runs, and the app then hangs it', (width, wall) => {
    const errors = vi.spyOn(console, 'error')
    undo.push(() => errors.mockRestore())
    const { host, region } = serve(width)
    expect(region.dataset.wall).toBe(wall)
    // The Rack is what was sent, for a reader with no scripts.
    expect(host.querySelectorAll('.rack-slide').length).toBeGreaterThanOrEqual(5)
    hydrate(host)
    expect(region.isConnected).toBe(true)
    expect(region.dataset.wall).toBe(wall)
    expect(!!host.querySelector('.gallery-wall')).toBe(!!wall)
    expect(!!host.querySelector('.rack-slide')).toBe(!wall)
    // Nothing the server sent to hold the wall's place outlives it.
    expect(host.querySelector('script, [data-served], link[rel="preload"]')).toBeNull()
    expect(host.querySelectorAll('.the-drift')).toHaveLength(wall ? 1 : 0)
    expect(errors).not.toHaveBeenCalled()
  })

it('lets go of a wall named for a window that no longer hangs one as the app takes over', () => {
  const { host, region } = serve(1440)
  expect(region.dataset.wall).toBe('desk')
  undo.push(wideWindow(1000, 900))
  hydrate(host)
  expect(host.querySelector('.rack-slide')).not.toBeNull()
  expect(region.hasAttribute('data-wall')).toBe(false)
})

it("asks for the resting cover at the Rack's widths alone until the app runs, and for the others as they are drawn", () => {
  const { host } = serve(1000)
  expect(host.querySelectorAll('.rack-slide img')).toHaveLength(host.querySelectorAll('.rack-slide').length)
  for (const image of host.querySelectorAll('.rack-slide img')) expect(image.getAttribute('loading')).toBe('lazy')
  const centre = host.querySelector('.rack-slide[data-position="center"]')!
  const asked = [...centre.querySelectorAll('link[rel="preload"]')]
  const sources = [...centre.querySelectorAll('source[type="image/avif"]')]
  // Each of the cover's own AVIF sources, word for word, and the media that picks it.
  expect(asked.map(link => [link.getAttribute('imagesrcset'), link.getAttribute('imagesizes')]))
    .toEqual(sources.map(source => [source.getAttribute('srcset'), source.getAttribute('sizes')]))
  expect(asked.map(link => link.getAttribute('media'))).toEqual([
    '(min-width: 600px) and (max-width: 1279.98px) and (min-width: 900px)',
    '(min-width: 600px) and (max-width: 1279.98px) and (not (min-width: 900px))',
  ])
  hydrate(host)
  expect(host.querySelector('.rack-slide[data-position="center"] img')!.getAttribute('loading')).toBe('eager')
})

it('leaves a week too short for the wall, and an app with no server, as they were', () => {
  // The Premier League alone: two books and the Register.
  const short = serve(1440, '&only=pl')
  expect(short.host.querySelectorAll('.rack-slide')).toHaveLength(3)
  expect(short.host.innerHTML).not.toMatch(/<script|data-served|rel="preload"/)
  expect(short.host.querySelector('.rack-slide[data-position="center"] img')!.getAttribute('loading')).toBe('eager')
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(page)
  expect(view.container.querySelector('.gallery-wall')).not.toBeNull()
  expect(view.container.innerHTML).not.toMatch(/<script|data-served|rel="preload"/)
})
