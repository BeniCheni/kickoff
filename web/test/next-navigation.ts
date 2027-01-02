import { useContext, useSyncExternalStore } from 'react'
import { SearchContext } from '../../src/lib/useUrlState'

/** A write to history that the router follows, as Next's own patch of pushState and replaceState does. */
const WROTE = 'next-navigation:wrote'

function follow(changed: () => void) {
  const { pushState, replaceState } = window.history
  const told = (write: typeof pushState): typeof pushState => function (this: History, ...args) {
    write.apply(window.history, args)
    window.dispatchEvent(new Event(WROTE))
  }
  window.history.pushState = told(pushState)
  window.history.replaceState = told(replaceState)
  window.addEventListener(WROTE, changed)
  window.addEventListener('popstate', changed)
  return () => {
    window.history.pushState = pushState
    window.history.replaceState = replaceState
    window.removeEventListener(WROTE, changed)
    window.removeEventListener('popstate', changed)
  }
}

export function useRouter() {
  return {
    push(url: string) {
      if (typeof window === 'undefined') return
      window.history.pushState(null, '', url)
    },
    refresh() {},
  }
}

/** The request's search in server markup and in the render that hydrates it, then the browser's address. */
export function useSearchParams() {
  const requested = useContext(SearchContext) ?? ''
  return new URLSearchParams(useSyncExternalStore(follow, () => window.location.search, () => requested))
}
