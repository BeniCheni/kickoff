import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseColor, secondEditionTokens } from './contrast'

it('keeps the photograph scrim at or above the contrast floor', () => {
  const { color, alpha } = parseColor(secondEditionTokens().black['fb-scrim']!)
  expect(color).toEqual([10, 10, 12])
  expect(alpha).toBeGreaterThanOrEqual(0.9)
})

const rules = [...readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]

it.each([
  ['.photograph-caption', 'var(--fb-scrim)'],
  ['.book-cover:has(> .photograph-picture) .book-title-block::before', 'var(--fb-scrim)'],
  ['.part-plate:has(> .photograph-picture) .part-plate-text::before', 'var(--fb-scrim)'],
  ['.book-imprint', 'var(--fb-blood)'],
])('keeps the painted background on %s', (selector, background) => {
  const values = rules.filter(([, selectors]) => selectors!.split(',').some(rule => rule.trim() === selector))
    .flatMap(([,, body]) => [...body!.matchAll(/(?:^|;)\s*background(?:-color)?:\s*([^;]+)/g)].map(match => match[1]!.trim()))
  expect(values).toEqual([background])
})

it('keeps the imprint band opaque over photographs', () => {
  expect(parseColor(secondEditionTokens().black['fb-blood']!).alpha).toBe(1)
})
