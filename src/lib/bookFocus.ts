/** What opened a book: the control the reader pressed, when the page still has it, and the book's date. */
export type Opener = { source: HTMLElement | null; date: string }

/**
 * Whether any of the element shows in the window, below the foot of the pinned band. An
 * element with no box, one that is not laid out, does not.
 */
export function showsInWindow(el: Element): boolean {
  const box = el.getBoundingClientRect()
  if (!box.width || !box.height) return false
  const band = Math.max(0, document.querySelector('.imprint-band')?.getBoundingClientRect().bottom ?? 0)
  // Over the wall the band takes no room and the cover hangs under its plates, so the band
  // hides only what ends above its foot.
  return box.bottom > band && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth
}

/**
 * Where focus may go when a book closes, best first: the control that opened it, while the page
 * still has it and it is the centre face or no face at all; the book's own cover, when it is the
 * centre face of the wall or the Rack; then its spine on the shelf. Those are the book's own.
 * Only where the page has none of them is there a last resort: whatever face is in the centre,
 * or the week's first control.
 */
export function returnTargets(opener: Opener, root: ParentNode = document): HTMLElement[] {
  const own: HTMLElement[] = []
  const slide = opener.source?.closest('.rack-slide, .wall-book')
  if (opener.source?.isConnected && (!slide || slide.getAttribute('data-position') === 'center')) own.push(opener.source)
  const face = root.querySelector<HTMLElement>(`:is(.rack-slide, .wall-book)[data-position="center"][data-date="${opener.date}"] .rack-face-hit`)
  const spine = root.querySelector<HTMLElement>(`.book-spine[data-date="${opener.date}"]`)
  for (const el of [face, spine]) if (el && !own.includes(el)) own.push(el)
  if (own.length) return own
  const last = root.querySelector<HTMLElement>(':is(.rack-slide, .wall-book)[data-position="center"] .rack-face-hit, .week-row button')
  return last ? [last] : []
}

/**
 * Once the page's scroll has been put back: focus belongs on the first of the book's own
 * targets that shows in the window. If none shows, the focused one stays and the page has to
 * bring it in (`reveal`).
 */
export function settledTarget(opener: Opener, focused: HTMLElement, root: ParentNode = document,
  shows: (el: Element) => boolean = showsInWindow): { target: HTMLElement; reveal: boolean } {
  const seen = returnTargets(opener, root).find(shows)
  return seen ? { target: seen, reveal: false } : { target: focused, reveal: true }
}
