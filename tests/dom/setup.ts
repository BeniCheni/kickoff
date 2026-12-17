import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { installMatchMedia } from './rig'
import { releaseRack } from '../../src/lib/rackPause'

/**
 * Runs before every DOM test file (vite.config.ts → the `dom` project's `setupFiles`).
 *
 * jsdom ships no `matchMedia` at all, and App's lens effect calls it on every lens change,
 * so a default stub (nothing matches: light scheme, motion allowed) is installed here; a test
 * that wants dark or reduced motion calls `installMatchMedia` itself. Testing Library's
 * automatic unmount only fires when `afterEach` is a global, and this suite imports vitest
 * explicitly, so `cleanup` is wired by hand — a leaked tree would keep the app's clock
 * subscribed across tests and make every subscriber-count assertion a lie.
 */
installMatchMedia()

// jsdom traverses session history as queued tasks, so a Back begun in one test would land
// in a later one and change its URL. Here Back is the popstate a test fires itself (`popTo`,
// or `backTo` for an entry with state), as tests/dom/urlHistory.test.tsx already does; the
// call is still there to spy on.
window.history.back = () => {}

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  window.localStorage.clear()
  delete document.documentElement.dataset.lens
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.motion
  // The scene's mark that the wall's smoke is off lasts the visit; each test is a fresh visit.
  delete document.documentElement.dataset.smoke
  document.documentElement.className = ''
  installMatchMedia()
  // The Rack's visit pause lives in module memory, as it does in a document; each test is a
  // fresh visit.
  releaseRack()
})
