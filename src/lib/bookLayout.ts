import { useSyncExternalStore } from 'react'

/**
 * How the open book is drawn at this window's width (Living Editions slice 1). B3 draws three
 * of them: the phone leaf from 360 to 599 px (`FnhFt`, `YysYa` and `F6BMp` P4 and P5), one page
 * from 820 to 1119 (`F6BMp`'s single pages) and the two-page spread from 1120 (`vw4Qx`; the
 * floor is `F6BMp`'s breakpoint note). B3 draws no other width, so under 360 and from 600 to
 * 819 the book is the sheet that shipped before this slice, unchanged.
 */
export type BookLayout = 'sheet' | 'phone' | 'page' | 'spread'

// 599.98 and 1119.98, not 599 and 1119: a zoomed window can be a fraction of a pixel wide.
export const BOOK_LAYOUTS: ReadonlyArray<readonly [Exclude<BookLayout, 'sheet'>, string]> = [
  ['spread', '(min-width: 1120px)'],
  ['page', '(min-width: 820px) and (max-width: 1119.98px)'],
  ['phone', '(min-width: 360px) and (max-width: 599.98px)'],
]

function subscribe(change: () => void) {
  window.addEventListener('resize', change)
  return () => window.removeEventListener('resize', change)
}

/** The layout for the window as it is now. Without a window, or without media queries, the
 *  sheet: the stylesheet then draws what it always has. */
export function bookLayout(): BookLayout {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'sheet'
  return BOOK_LAYOUTS.find(([, query]) => window.matchMedia(query).matches)?.[0] ?? 'sheet'
}

/** The page names the layout on the book, and the stylesheet draws from that name alone, so the
 *  markup and the rules that lay it out can never disagree about the width. */
export function useBookLayout(): BookLayout {
  return useSyncExternalStore(subscribe, bookLayout, () => 'sheet')
}
