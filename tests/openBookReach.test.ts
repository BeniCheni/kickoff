import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LIST_FLOOR, plaqueScroller, SCROLLER } from '../src/lib/plaqueScroller'

const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')

/** The body of the first rule in `scope` whose selector is exactly `selector`. */
function rule(scope: string, selector: string): string {
  const at = scope.indexOf('\n' + selector + ' {')
  expect(at, selector).toBeGreaterThan(-1)
  return scope.slice(at, scope.indexOf('}', at))
}

const wide = css.slice(css.indexOf('@media (min-width: 840px) {\n  .opened-book'))
const plaque = wide.slice(0, wide.indexOf('\n}\n'))

// jsdom lays nothing out, so these hold the rules the browser check measured (#474 review,
// findings 11 and 12): a window 844 × 390 left the list 0 px tall, and the fade left the
// caption at 2.74:1.
it('a plaque too short for its heading and its list scrolls as a whole, and keeps two rows', () => {
  const box = rule(plaque, '  .book-plaque')
  expect(box).toContain('max-height: calc(100% - var(--band-height) - 30px)')
  expect(box).toContain('overflow-y: auto')
  // The plaque is the last scroller before the locked page.
  expect(box).toContain('overscroll-behavior: contain')

  const list = rule(plaque, '  .plaque-scroll')
  expect(list).toContain('overflow-y: auto')
  // A short day is never cut: by default the list does not shrink at all.
  expect(list).toContain('flex: 0 0 auto')
  // The list hands its leftover scrolling to the plaque, so it does not contain it.
  expect(list).not.toContain('overscroll-behavior')

  // Three rows or more may give way, and never past 160 px: two rows of 68 to 73 px.
  const long = rule(plaque, `  .book-plaque:not([${SCROLLER}='plaque']) .plaque-scroll:has([data-fixture-id] ~ [data-fixture-id] ~ [data-fixture-id])`)
  expect(long).toContain('flex-shrink: 1')
  expect(Number(long.match(/min-height: (\d+)px/)![1])).toBeGreaterThanOrEqual(2 * 73)
  // The page's measure and the stylesheet's floor are one figure.
  expect(Number(long.match(/min-height: (\d+)px/)![1])).toBe(LIST_FLOOR)
})

// #474 review, finding 27. At 1440 x 500 the list was a 56 px strip in a plaque that scrolled
// as well, and eight turns of a wheel on the strip showed no whole row. The browser check
// measures it; these hold the rule the page and the stylesheet share.
it('the plaque and the list never both scroll: a plaque too short for two rows lays the list out whole', () => {
  // The list shrinks, and so scrolls, only where the page has not named the plaque.
  const giving = [...plaque.matchAll(/\n {2}([^\n{}]*\.plaque-scroll[^\n{}]*) \{([^}]*)\}/g)]
    .filter(([, , body]) => /flex-shrink: 1|min-height: [1-9]/.test(body!))
  expect(giving.map(([, selector]) => selector)).toEqual([
    `.book-plaque:not([${SCROLLER}='plaque']) .plaque-scroll:has([data-fixture-id] ~ [data-fixture-id] ~ [data-fixture-id])`,
  ])
  // Where it has, the list clips nothing, so it has nowhere to scroll and the plaque takes the gesture.
  const whole = rule(plaque, `  .book-plaque[${SCROLLER}='plaque'] .plaque-scroll`)
  expect(whole).toContain('overflow-y: visible')
  expect(whole).not.toMatch(/height|flex/)
  // The plaque is still the scroller it was, and the last before the locked page.
  expect(rule(plaque, '  .book-plaque')).toContain('overflow-y: auto')
  // No window height decides it: the band and the heading change the room.
  expect(plaque).not.toMatch(/max-height: \d|min-height: \d+px\)|@media[^{]*height/)
})

it('the page names the plaque exactly when the heading and two rows do not fit', () => {
  // Saturday 12 December at 1440 wide, as measured: 289 px of back line, heading and imprint,
  // a 1,562 px list. The plaque has 476 px at 660 tall, 436 at 620.
  expect(plaqueScroller(476, 289, 1562)).toBe('list')
  expect(plaqueScroller(289 + LIST_FLOOR, 289, 1562)).toBe('list')
  expect(plaqueScroller(289 + LIST_FLOOR - 1, 289, 1562)).toBe('plaque')
  expect(plaqueScroller(436, 289, 1562)).toBe('plaque')
  // The staleness notice adds 91 px to the heading, and the limit moves with it.
  expect(plaqueScroller(476, 380, 1587)).toBe('plaque')
  expect(plaqueScroller(380 + LIST_FLOOR, 380, 1587)).toBe('list')
  // A Champions League night's rows are 98 px at 1280 and wider, so two of them need 197, not 160:
  // Thursday 10 December at 1440 x 660 showed one whole row in a list 186 px tall.
  expect(plaqueScroller(476, 289, 3004, 197)).toBe('plaque')
  expect(plaqueScroller(289 + 197, 289, 3004, 197)).toBe('list')
  // Two short rows do not lower the floor, and a whole day of two is never asked for more than itself.
  expect(plaqueScroller(289 + LIST_FLOOR - 1, 289, 1562, 147)).toBe('plaque')
  expect(plaqueScroller(289 + 196, 289, 196, 197)).toBe('list')
  // A day of one or two matches is never cut, so it needs only its own height.
  expect(plaqueScroller(289 + 147, 289, 147)).toBe('list')
  expect(plaqueScroller(289 + 146, 289, 147)).toBe('plaque')
  expect(plaqueScroller(289 + 74, 289, 74)).toBe('list')
})

it('the sheet under 840 px still scrolls as one column', () => {
  const sheet = css.slice(css.indexOf('\n.opened-book {'), css.indexOf('@media (min-width: 840px) {\n  .opened-book'))
  expect(rule(sheet, '.opened-book')).toContain('overflow-y: auto')
  expect(rule(sheet, '.plaque-scroll')).toContain('flex: 1 0 auto')
  expect(rule(sheet, '.plaque-scroll')).not.toContain('overflow')
})

it('the wall cover paints its caption over the title fade', () => {
  const fade = rule(css, '.wall-book .book-scrim::before')
  expect(fade).toContain('height: 36px')
  expect(fade).not.toContain('z-index')
  // The scrim block is positioned with no z-index, so a caption at 1 is above its fade.
  expect(rule(css, '.wall-book .book-cover .book-scrim')).not.toContain('z-index')
  expect(rule(css, '.wall-book .book-cover .photograph-caption')).toContain('z-index: 1')
  // It keeps its own plate under the text, which is what the reader's contrast rests on.
  expect(rule(css, '.photograph-caption')).toContain('background: var(--fb-scrim)')
})
