import { readFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { GLYPHS, Glyph, PlusFive } from '../../src/components/glyphs'
import { ImprintBand } from '../../src/components/ImprintBand'

it('draws the six stroke glyphs and the badge, with no accessible name', () => {
  const { container } = render(
    <>
      {GLYPHS.map((name) => <Glyph key={name} name={name} />)}
      <PlusFive />
    </>,
  )
  const drawn = [...container.querySelectorAll('svg')]
  expect(drawn).toHaveLength(GLYPHS.length + 1)
  for (const svg of drawn) {
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.querySelector('img, use')).toBeNull()
  }
  expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u)
})

it('sets the +5 in the wordmark as the imprint’s mark, never among the controls', () => {
  const { container } = render(
    <ImprintBand version="0.0.0" tab="fixtures" lens="poster" onSelectTab={() => {}} onSelectLens={() => {}}
      themeLabel="Dark mode" onToggleTheme={() => {}} motionLabel="Stop motion" onToggleMotion={() => {}} />,
  )
  const mark = container.querySelector('.plus-five')!
  expect(mark.closest('.wordmark')).toBeTruthy()
  expect(mark.closest('.imprint-controls, button, a, [tabindex]')).toBeNull()
  expect(mark.getAttribute('aria-hidden')).toBe('true')
  expect(mark.getAttribute('focusable')).toBe('false')
  expect(container.querySelector('.imprint-controls .plus-five')).toBeNull()
  // The tile keeps its black ground and loses the outline that drew it as a button.
  const css = readFileSync('src/shell.css', 'utf8')
  const ground = css.match(/^\.plus-five-ground \{([^}]*)\}/m)?.[1] ?? ''
  expect(ground).not.toMatch(/stroke/)
  expect(css).not.toMatch(/\.plus-five[^{]*\{[^}]*cursor/)
})
