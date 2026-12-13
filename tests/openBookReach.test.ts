import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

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
  const long = rule(plaque, '  .plaque-scroll:has([data-fixture-id] ~ [data-fixture-id] ~ [data-fixture-id])')
  expect(long).toContain('flex-shrink: 1')
  expect(Number(long.match(/min-height: (\d+)px/)![1])).toBeGreaterThanOrEqual(2 * 73)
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
