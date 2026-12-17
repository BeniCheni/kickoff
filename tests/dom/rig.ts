import { vi } from 'vitest'
import { act } from '@testing-library/react'
import { clock, clockSnapshotAt, createClock, browserClockEnv, type ClockSnapshot } from '../../src/lib/clock'

/**
 * The rig: what a component test needs that jsdom does not give it, each piece reaching the
 * app's own objects (the clock store in `src/lib/clock.ts`, `window.history`, `globalThis`)
 * rather than a stand-in. These are the five affordances v0.2.5 inherits
 * (`docs/v0.2.4-proposal.md`, "The five affordances") — extend them here, don't re-invent
 * them in a test file.
 */

/** Brooklyn wall-clock → instant. Every date used in this suite is in September, so the
 *  offset is EDT and written explicitly; the host machine's zone never enters. */
export function edt(local: string): Date {
  return new Date(`${local}-04:00`)
}

/**
 * jsdom has no `matchMedia`. The stub answers the two queries the app asks —
 * `prefers-color-scheme: dark` (theme.ts) and `prefers-reduced-motion: reduce`
 * (the lens cross-fade and the motion control) — and, when a test asks for a wide window,
 * `min-width: 1280px` (the gallery wall), or for a phone, `max-width: 599.98px` (the phone
 * wall). Nothing else matches. Given a `width`, as `wideWindow` gives one, every width query
 * is answered for that width instead, so the open book's layouts (src/lib/bookLayout.ts) are
 * chosen as a window of that width chooses them. The returned controls dispatch changes to the
 * same MediaQueryLists the app subscribed to; listenerCount checks cleanup.
 */
export function installMatchMedia({ dark = false, reducedMotion = false, wide = false, phone = false, width }: {
  dark?: boolean; reducedMotion?: boolean; wide?: boolean; phone?: boolean; width?: number
} = {}) {
  // Every `(min-width: N px)` and `(max-width: N px)` in the query, for the window's width.
  const sized = (query: string) => [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]
    .every(([, side, px]) => side === 'min' ? width! >= Number(px) : width! <= Number(px))
  const queries = new Map<string, MediaQueryList>()
  const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>()
  // `wide` is a window of 1280 px or more, where the Poster hangs the gallery wall.
  const matches = (query: string) => query.includes('prefers-color-scheme: dark')
    ? dark : query.includes('prefers-reduced-motion') ? reducedMotion : width !== undefined && /-width:/.test(query) ? sized(query)
      : query.includes('min-width: 1280px') ? wide
      : query.includes('max-width: 599.98px') ? phone : false
  const stub = (query: string): MediaQueryList => {
    const existing = queries.get(query)
    if (existing) return existing
    const callbacks = new Set<EventListenerOrEventListenerObject>()
    listeners.set(query, callbacks)
    const media = {
      get matches() { return matches(query) },
      media: query,
      onchange: null,
      addEventListener(type: string, fn: EventListenerOrEventListenerObject) { if (type === 'change') callbacks.add(fn) },
      removeEventListener(type: string, fn: EventListenerOrEventListenerObject) { if (type === 'change') callbacks.delete(fn) },
      addListener() {},
      removeListener() {},
      dispatchEvent(event: Event) {
        for (const fn of callbacks) typeof fn === 'function' ? fn.call(media, event) : fn.handleEvent(event)
        media.onchange?.call(media, event as MediaQueryListEvent)
        return true
      },
    } as unknown as MediaQueryList
    queries.set(query, media)
    return media
  }
  Object.defineProperty(globalThis, 'matchMedia', { value: stub, configurable: true, writable: true })
  const change = (update: () => void) => {
    act(() => {
      const before = new Map([...queries].map(([q, m]) => [q, m.matches]))
      update()
      for (const [query, media] of queries) {
        if (media.matches === before.get(query)) continue
        media.dispatchEvent(Object.assign(new Event('change'), { matches: media.matches, media: query }))
      }
    })
  }
  return {
    setDark: (value: boolean) => change(() => { dark = value }),
    setReducedMotion: (value: boolean) => change(() => { reducedMotion = value }),
    listenerCount: () => [...listeners.values()].reduce((n, list) => n + list.size, 0),
  }
}

/**
 * A `localStorage` that throws on mere access — Safari private mode, a storage-blocked
 * embed. Replaces the global and returns the restore function; call it in `finally`, because
 * setup.ts clears storage after every test and a leaked hostile one fails that step loudly
 * (on purpose: a leaked stub is a test-ordering bug).
 */
export function throwingStorage(): () => void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const deny = (): never => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  const hostile = { getItem: deny, setItem: deny, removeItem: deny, clear: deny, key: deny, length: 0 }
  Object.defineProperty(globalThis, 'localStorage', { value: hostile, configurable: true })
  return () => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete (globalThis as { localStorage?: unknown }).localStorage
  }
}

/**
 * A store that reads and will not write: a full quota, or one the browser has made
 * read-only. `throwingStorage` above refuses the read first, so a write is never tried
 * under it. Returns the spy, so a test can show the write was attempted, and the restore
 * function; call it in `finally`.
 */
export function refusingWrites() {
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
  })
  return { setItem, restore: () => setItem.mockRestore() }
}

/**
 * Drive the clock the app actually reads. Fake timers take over `Date` and `setTimeout` —
 * only those; React's scheduler keeps its own primitives — then one subscription is held for
 * the test's life so the store re-reads the faked instant now, not when App's first
 * `useNow()` arrives (the store resyncs on its first subscriber, so without this the first
 * render would see the instant the module loaded and correct itself a render later).
 * Returns the release function; call it in `afterEach`. `subscriberCount()` reads one higher
 * than the mounted tree while the primer is held — compare counts, don't assume zero.
 */
export function primeClock(at: Date): () => void {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: at })
  const release = clock.subscribe(() => {})
  return () => {
    release()
    vi.useRealTimers()
  }
}

/** A request-scoped clock on the real browser listeners, held at `at` until release.
 *  Unlike `primeClock`, nothing subscribes early: the mounted `useNow` is the first
 *  subscriber, so catch-up is the effect's own sample. */
export function mountRequestClock(at: Date, initial?: ClockSnapshot) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: at })
  const snapshot = initial ?? clockSnapshotAt(at.getTime())
  const store = createClock(browserClockEnv(), snapshot)
  return {
    snapshot,
    store,
    release() {
      vi.useRealTimers()
    },
  }
}
export function tick(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/** Exercise visibilitychange with the same document state the Rack observes. */
export function hiddenTabRig() {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  return {
    set(value: boolean) {
      act(() => { hidden.mockReturnValue(value); document.dispatchEvent(new Event('visibilitychange')) })
    },
    restore: () => hidden.mockRestore(),
  }
}

export function intersectionRig() {
  const targets = new Map<Element, IntersectionObserver>()
  const callbacks = new Map<IntersectionObserver, IntersectionObserverCallback>()
  class Observer {
    constructor(fn: IntersectionObserverCallback) { callbacks.set(this as unknown as IntersectionObserver, fn) }
    observe(target: Element) { targets.set(target, this as unknown as IntersectionObserver) }
    unobserve(target: Element) { targets.delete(target) }
    disconnect() { for (const [el, owner] of targets) if (owner === this as unknown as IntersectionObserver) targets.delete(el) }
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  return {
    set(target: Element, visible: boolean) {
      const observer = targets.get(target)!
      act(() => callbacks.get(observer)!([{ target, isIntersecting: visible } as IntersectionObserverEntry], observer))
    },
    restore: () => vi.unstubAllGlobals(),
  }
}

/** A tab waking after a sleep: time has moved with no timer having fired, and the
 *  environment signals `focus` — the catch-up path in clock.ts's `listen`. */
export function wake(at: Date): void {
  act(() => {
    vi.setSystemTime(at)
    window.dispatchEvent(new Event('focus'))
  })
}

/** URL state without navigating: the method the browser matrix prescribes
 *  (`browser-matrix.md`, "URL state without navigating"), verbatim. */
export function popTo(url: string): void {
  window.history.replaceState(null, '', url)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/** The popstate of a traversal to an entry that kept its state: Forward to an entry made
 *  while a book was open, or a URL change under one. `popTo` lands on a stateless entry,
 *  which is what Back from an open book reaches. */
export function popKeeping(url: string): void {
  window.history.replaceState(window.history.state, '', url)
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
}

/** Scroll/focus affordance used by the selected Moments heading. Layout stays browser QA. */
export function installSelectionScroll() {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
}

/** Read/write refusal independently, preserving a real serialized disk copy across attempts. */
export function referenceStorageRig(initial: string | null = null) {
  let raw = initial
  let readRefused = false
  let writeRefused = false
  const storage = {
    getItem: vi.fn(() => { if (readRefused) throw new Error('read refused'); return raw }),
    setItem: vi.fn((_key: string, value: string) => { if (writeRefused) throw new Error('write refused'); raw = value }),
  }
  return { access: () => storage, storage, disk: () => raw,
    refuseRead: (value: boolean) => { readRefused = value },
    refuseWrite: (value: boolean) => { writeRefused = value } }
}

/**
 * A desktop window for the gallery wall: jsdom lays nothing out, so the page's width and the
 * window's height are set by hand, with the `min-width: 1280px` query answering to match, and
 * under 600 px the phone's `max-width: 599.98px`.
 * Returns the restore function; call it in `finally`.
 */
export function wideWindow(width: number, height: number): () => void {
  const page = Object.getOwnPropertyDescriptor(document.documentElement, 'clientWidth')
  const tall = window.innerHeight
  Object.defineProperty(document.documentElement, 'clientWidth', { value: width, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true, writable: true })
  installMatchMedia({ wide: width >= 1280, phone: width < 600, width })
  return () => {
    if (page) Object.defineProperty(document.documentElement, 'clientWidth', page)
    else delete (document.documentElement as { clientWidth?: number }).clientWidth
    Object.defineProperty(window, 'innerHeight', { value: tall, configurable: true, writable: true })
    installMatchMedia()
  }
}
