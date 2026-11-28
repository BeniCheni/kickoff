import { expect, it } from 'vitest'
import { parseColor, secondEditionTokens } from './contrast'

it('keeps the photograph scrim at or above the contrast floor', () => {
  const { color, alpha } = parseColor(secondEditionTokens().black['fb-scrim']!)
  expect(color).toEqual([10, 10, 12])
  expect(alpha).toBeGreaterThanOrEqual(0.9)
})
