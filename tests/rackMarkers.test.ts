import { expect, it } from 'vitest'
import { markerLabel } from '../src/lib/rackMarkers'
import { addDays, startOfWeek } from '../src/lib/time'
import type { MatchdayBook } from '../src/lib/lensSelectors'

const book = (date: string): MatchdayBook => ({ date, slot: 'fri', closed: false, shown: [] } as unknown as MatchdayBook)

it('prints the Brooklyn weekday in three capitals, and REG for the Register', () => {
  // 20 Nov 2026 is the Friday board B4 draws.
  expect(['2026-11-20', '2026-11-21', '2026-11-22'].map(d => markerLabel(book(d)))).toEqual(['FRI', 'SAT', 'SUN'])
  expect(markerLabel(null)).toBe('REG')
})

it('never gives two markers of a Mon–Sun week the same label, across a year of weeks', () => {
  for (let week = 0; week < 53; week++) {
    const monday = addDays(startOfWeek('2026-01-01'), 7 * week)
    const labels = [...Array.from({ length: 7 }, (_, i) => markerLabel(book(addDays(monday, i)))), markerLabel(null)]
    expect(labels).toEqual(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN', 'REG'])
    expect(new Set(labels).size).toBe(labels.length)
  }
})
