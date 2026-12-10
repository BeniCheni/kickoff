import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { FixturesPage } from '../../src/components/FixturesPage'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'

vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let undo: (() => void)[] = []
afterEach(() => { cleanup(); for (const step of undo.reverse()) step(); undo = [] })

const page = <FixturesPage today={SPECIMEN_MONDAY} lens="poster" motion="off" />
const face = (scope: ParentNode, tree: 'rack-slide' | 'wall-book', date: string) =>
  scope.querySelector<HTMLButtonElement>(`.${tree}[data-date="${date}"] .rack-face-hit`)
const resize = (width: number) => act(() => {
  undo.push(wideWindow(width, 900))
  fireEvent(window, new Event('resize'))
})

/**
 * Finding 14 of the cold read: the server renders the Rack, hydration hangs the wall in its
 * place, and a reader who had already focused the Rack's centre face was left on BODY.
 */
it('keeps focus on the same book when hydration hangs the wall over the server\'s Rack', () => {
  undo.push(wideWindow(1440, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const host = document.createElement('div')
  host.innerHTML = renderToString(page)
  document.body.append(host)
  let root: Root | undefined
  undo.push(() => { act(() => root?.unmount()); host.remove() })
  // The server's Rack, before scripts: the reader tabs to its centre face.
  expect(host.querySelector('.gallery-wall')).toBeNull()
  const served = host.querySelector<HTMLButtonElement>('.rack-slide[data-position="center"] .rack-face-hit')!
  const date = served.closest<HTMLElement>('[data-date]')!.dataset.date!
  served.focus()
  expect(document.activeElement).toBe(served)
  const recoverable: unknown[] = []
  act(() => { root = hydrateRoot(host, page, { onRecoverableError(error) { recoverable.push(error) } }) })
  expect(recoverable).toEqual([])
  // The wall hangs, and the reader is on the same book's face in it, in the centre.
  const hung = face(host, 'wall-book', date)!
  expect(host.querySelector('.rack-slide')).toBeNull()
  expect(hung.closest<HTMLElement>('.wall-book')!.dataset.position).toBe('center')
  expect(document.activeElement).toBe(hung)
})

it('carries a focused face across 1280 px both ways, and leaves a reader who moved on alone', () => {
  undo.push(wideWindow(1279, 900))
  window.history.replaceState(null, '', '/?date=' + SPECIMEN_MONDAY)
  const view = render(page)
  const centre = () => view.container.querySelector<HTMLButtonElement>('[data-position="center"] .rack-face-hit')!
  const date = centre().closest<HTMLElement>('[data-date]')!.dataset.date!
  centre().focus()
  resize(1440)
  expect(document.activeElement).toBe(face(view.container, 'wall-book', date))
  resize(1279)
  expect(document.activeElement).toBe(face(view.container, 'rack-slide', date))
  // The reader tabs on to Next week: the swap leaves them there.
  const next = screen.getByRole('button', { name: 'Next' })
  next.focus()
  resize(1440)
  expect(document.activeElement).toBe(next)
  // The reader comes back to a face, then presses on the page outside it, and focus goes to
  // the body: the swap does not pull them back.
  face(view.container, 'wall-book', date)!.focus()
  fireEvent.pointerDown(document.body)
  face(view.container, 'wall-book', date)!.blur()
  resize(1279)
  expect(document.activeElement).toBe(document.body)
})
