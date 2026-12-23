import { useMemo, useSyncExternalStore } from 'react'
import { PHONE_WALL_MAX, phoneWallGeometry, WALL_MIN_WIDTH, wallGeometry, type WallGeometry } from './wallGeometry'

const desk = '(min-width: ' + WALL_MIN_WIDTH + 'px)'
// 599.98, not 599: a zoomed window can be a fraction of a pixel wide, and 599.5 is a phone.
const phone = '(max-width: ' + (PHONE_WALL_MAX - .02) + 'px)'

function subscribe(change: () => void) {
  window.addEventListener('resize', change)
  return () => window.removeEventListener('resize', change)
}

// The media queries decide, as CSS does, so the wall's layout rules and its markup switch at
// the same widths. The wall is laid out across the page's own width, which a classic
// scrollbar makes narrower than the window. A phone wall depends on the width alone.
function windowKey() {
  if (typeof window.matchMedia !== 'function') return null
  if (window.matchMedia(phone).matches) return 'phone:' + document.documentElement.clientWidth
  if (!window.matchMedia(desk).matches) return null
  return document.documentElement.clientWidth + 'x' + window.innerHeight
}

// The band has no room for the sync line under 820 px, as src/shell.css reads it.
const narrow = '(max-width: 819.98px)'
const syncInPage = () => typeof window.matchMedia === 'function' && window.matchMedia(narrow).matches

/**
 * Whether the sync line is in the page, under 820 px, and not in the band. A server cannot know
 * the window, so it sends the line and the stylesheet hides it from 820 px; the app then takes it
 * out, so a document never holds the line twice.
 */
export function useSyncInPage(): boolean {
  return useSyncExternalStore(subscribe, syncInPage, () => true)
}

/** Whether the window is still wide enough for the desk wall, as the stylesheet reads it. */
export function deskWindow() {
  return typeof window.matchMedia === 'function' && window.matchMedia(desk).matches
}

/**
 * The gallery wall's geometry for this window: the desktop wall from 1280 px, the phone wall
 * under 600 px, or null between them, where the shipped Rack stays. A server render and the
 * first hydration pass have no window: they render the Rack, and the wall takes its place
 * before the first paint a reader sees move.
 */
export function useWallWindow(): WallGeometry | null {
  const key = useSyncExternalStore(subscribe, windowKey, () => null)
  return useMemo(() => {
    if (!key) return null
    if (key.startsWith('phone:')) return phoneWallGeometry(Number(key.slice(6)))
    const [width, height] = key.split('x').map(Number) as [number, number]
    return wallGeometry(width, height)
  }, [key])
}
