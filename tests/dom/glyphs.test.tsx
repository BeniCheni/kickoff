import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { GLYPHS, Glyph } from '../../src/components/glyphs'
import { ImprintBand } from '../../src/components/ImprintBand'

it('draws the six stroke glyphs, with no accessible name', () => {
  const { container } = render(
    <>
      {GLYPHS.map((name) => <Glyph key={name} name={name} />)}
    </>,
  )
  const drawn = [...container.querySelectorAll('svg')]
  expect(drawn).toHaveLength(GLYPHS.length)
  for (const svg of drawn) {
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.querySelector('img, use')).toBeNull()
  }
  expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u)
})

// Beni, 31 Dec 2026: no +5 beside the name, and no word "Layout" before Poster and Ledger.
it('the wordmark is words alone, and Poster and Ledger stand without a printed caption', () => {
  const { container } = render(
    <ImprintBand version="0.0.0" tab="fixtures" lens="poster" onSelectTab={() => {}} onSelectLens={() => {}}
      themeLabel="Dark mode" onToggleTheme={() => {}} motionLabel="Stop motion" onToggleMotion={() => {}} />,
  )
  const wordmark = container.querySelector('.wordmark')!
  expect(wordmark.textContent).toBe('KickoffBrooklyn · ET')
  expect(wordmark.querySelector('svg, img')).toBeNull()
  // The group keeps its name for a screen reader; only the printed word is gone.
  expect(container.querySelector('.lens-switch')!.getAttribute('aria-label')).toBe('Layout')
  expect(container.querySelector('.imprint-controls')!.textContent).not.toContain('Layout')
})
