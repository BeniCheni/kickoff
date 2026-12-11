import { useMemo, useSyncExternalStore } from 'react'
import { WALL_MIN_WIDTH, wallGeometry, type WallGeometry } from './wallGeometry'

const query = '(min-width: ' + WALL_MIN_WIDTH + 'px)'

function subscribe(change: () => void) {
  window.addEventListener('resize', change)
  return () => window.removeEventListener('resize', change)
}

// The media query decides, as CSS does, so the wall's layout rules and its markup switch at
// the same width. The wall is laid out across the page's own width, which a classic
// scrollbar makes narrower than the window.
function windowKey() {
  if (typeof window.matchMedia !== 'function' || !window.matchMedia(query).matches) return null
  return document.documentElement.clientWidth + 'x' + window.innerHeight
}

/**
 * The gallery wall's geometry for this window, or null under 1280 px, where the shipped
 * Rack stays. A server render and the first hydration pass have no window: they render the
 * Rack, and the wall takes its place before the first paint a reader sees move.
 */
export function useWallWindow(): WallGeometry | null {
  const key = useSyncExternalStore(subscribe, windowKey, () => null)
  return useMemo(() => {
    if (!key) return null
    const [width, height] = key.split('x').map(Number) as [number, number]
    return wallGeometry(width, height)
  }, [key])
}
