import type { MatchdayBook } from './lensSelectors'
import { weekdayShort } from './time'

/** What a marker prints, as board B4 draws it: the book's Brooklyn weekday in three
 *  capitals, MON to SUN, and REG for the Register. The full title and date stay the
 *  marker's accessible name, which begins with the same letters. */
export function markerLabel(book: MatchdayBook | null): string {
  return book ? weekdayShort(book.date).toUpperCase() : 'REG'
}
