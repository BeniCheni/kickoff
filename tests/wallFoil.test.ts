import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
const CENTRE = ".gallery-wall .wall-book[data-position='center'] .book-title"
const THROB = ".gallery-wall[style*='--wall-throb'] .wall-book[data-position='center'] .book-title"

function supported(selector: string) {
  const block = css.slice(css.indexOf('@supports (background-clip: text)', css.indexOf(THROB)))
  const at = block.indexOf(selector + ' {')
  expect(at).toBeGreaterThan(-1)
  return block.slice(at + selector.length + 2, block.indexOf('}', at)).replace(/\s+/g, ' ').trim()
}

// Finding 3 of the cold read: the wall's title pulsed in plain cover ink. G1 draws it under the
// foil: linear-gradient(100deg, #E8D9B8 0%, #FF7AB8 16%, #C9A2FF 34%, #7FE0FF 52%, #B8F5A0 70%,
// #E8D9B8 86%, #FF7AB8 100%), clipped to the glyphs, the handoff's static gradient.
it('hangs the centre title under the static foil, in the board\'s stops, clipped to its glyphs', () => {
  const rule = supported(CENTRE)
  const token = (n: string) => css.match(new RegExp(`--fb-foil-${n}: (#[0-9A-F]{6});`))![1]
  const stops = [...rule.matchAll(/var\(--fb-foil-(\d)\) (\d+)%/g)].map(([, n, at]) => token(n!) + ' ' + at + '%')
  expect(rule).toContain('linear-gradient(100deg,')
  expect(stops).toEqual(['#E8D9B8 0%', '#FF7AB8 16%', '#C9A2FF 34%', '#7FE0FF 52%', '#B8F5A0 70%', '#E8D9B8 86%', '#FF7AB8 100%'])
  expect(rule).toContain('background-clip: text;')
  expect(rule).toContain('-webkit-background-clip: text;')
  expect(rule).toContain('-webkit-text-fill-color: transparent;')
  // Not keyed on the throb: the foil is there with motion off, reduced or refused.
  expect(CENTRE).not.toContain('wall-throb')
})

it('keeps the throb\'s glow on the foiled title, behind the glyphs rather than over them', () => {
  const rule = supported(THROB)
  expect(rule).toContain('text-shadow: none;')
  expect(rule).toContain('filter: drop-shadow(0 0 calc(4px + 14px * var(--wall-throb)) rgb(157 255 200 / calc(.1 + .32 * var(--wall-throb))));')
})
