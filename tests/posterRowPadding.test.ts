import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const rule = (selector: string) => {
  const at = css.indexOf('\n' + selector + ' {')
  expect(at, selector).toBeGreaterThan(-1)
  return css.slice(at, css.indexOf('}', at))
}

// Beni, 20 Dec 2026: the Poster week's names and clocks sat flush against their paper's edges.
// This holds the rule's text. Whether a later rule overrides it, and where the rows and their names
// land, is laid out in a browser: web/scripts/row-padding-evidence.mjs, at 360 to 1440 px with every
// "More stories" open.
it('gives the Poster week\'s rows side padding that the text does not pay for', () => {
  const row = rule('.poster-week .fixture-poster')
  expect(Number(row.match(/--row-pad: (\d+)px/)![1])).toBeGreaterThanOrEqual(12)
  expect(row).toContain('padding-inline: var(--row-pad)')
  // The strip is wider by the same 12 px a side, so no row has less room for its words.
  expect(row).toContain('width: calc(min(100% + 8px, var(--fb-measure)) + 2 * var(--row-pad))')
  // From 1280 px the row is a grid of one line. It sets its height there and leaves the sides alone.
  const wide = css.slice(css.indexOf('grid-template-rows: 47px;'))
  expect(wide.slice(0, wide.indexOf('}'))).toMatch(/padding-block: 0;/)
  // "More stories" cuts its rows in height while it opens, and not the strip's sides.
  expect(rule('.poster-week .more-rows > div')).toContain('overflow: visible clip')
})
