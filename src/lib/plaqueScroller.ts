/** The least of a long day's list the plaque keeps under a held heading (src/shell.css): two
 *  rows of 68 to 73 px. A European night's rows run to 98 px, so a day can ask for more. */
export const LIST_FLOOR = 160

/** The attribute the stylesheet reads: on the plaque, `plaque`, and on the phone's leaf, `leaf`,
 *  while the leaf scrolls with the plaque laid out whole inside it. Absent, the list scrolls. */
export const SCROLLER = 'data-scroller'

/**
 * Which box scrolls in the open book where B3 draws it: the list, or the register around it.
 * The picture is in neither. `room` is the height the register has, `rest` is everything in it
 * but the list (the heading, a warning, the counterfoil), `list` is the list laid out whole,
 * and `pair` is as far as the foot of its second row.
 * While the heading and the first two rows fit, and never less than the floor, or all of a
 * shorter list, the heading is held and the list scrolls. When they do not, the
 * list would be left a strip inside a plaque that scrolls as well, and a wheel or a finger
 * that starts on the strip moves the strip and nothing else. So the list is laid out whole
 * there and the box is the one that scrolls, as the sheet does where B3 draws no book.
 */
export function plaqueScroller(room: number, rest: number, list: number, pair = 0): 'list' | 'plaque' {
  return room >= rest + Math.min(Math.max(LIST_FLOOR, pair), list) ? 'list' : 'plaque'
}

/**
 * Where a box that scrolls by whole matches comes to rest, for a gesture that set out from
 * `from` and would end at `aim`: the resting place nearest to it, or, where that is the one it
 * left, the next one the way it was going. A short push is then never swallowed.
 */
export function restNear(rests: readonly number[], from: number, aim: number): number {
  if (!rests.length) return aim
  const near = rests.reduce((best, rest) => Math.abs(rest - aim) < Math.abs(best - aim) ? rest : best)
  const way = Math.sign(aim - from)
  if (!way || (near - from) * way > 1) return near
  const ahead = rests.filter(rest => (rest - from) * way > 1)
  return ahead.length ? way > 0 ? Math.min(...ahead) : Math.max(...ahead) : near
}

/** A part of the sheet, measured from the head of what the sheet scrolls. */
export interface Span { top: number; bottom: number }

/** The warning's last line with the padding under it, as a short window trims it, at 100% type. */
const WARNING_LINE = 22

/**
 * Where the sheet stands once it has opened. Focus has left it `at`, with the day's heading and the
 * first two matches in view. A warning is above them, and a short sheet that opens there has gone
 * past it. So the sheet goes back until the warning stands under its Back line, where it can be
 * read on entry (design ruling, 23 Dec 2026). It goes back only as far as leaves in view the
 * matches the sheet showed under the old header, which put the heading in the middle of a sheet too
 * short to hold it and left a taller sheet at its top. Where the two do not both fit, the matches stay.
 *
 * With no warning the sheet stays where focus left it, unless no match is whole there, as at larger
 * type: then it goes on to the foot of the first.
 *
 * `port` is the height the sheet shows, `back` the Back line that holds over it, and `bar` the band
 * above it. A `narrow` sheet is one under 360 px wide, and `trim` is what the warning has given up.
 */
export function sheetOpening({ at, port, back, bar, narrow, trim, heading, warning, rows }: {
  at: number; port: number; back: number; bar: number; narrow: boolean; trim: number
  heading: Span; warning?: Span; rows: readonly Span[]
}): number {
  const first = rows[0]
  if (!first) return at
  if (!warning) return first.bottom > at + port && first.bottom - first.top <= port - back ? first.bottom - port : at
  // The old header was 62 px taller (118 to 56), and 49 at 200% type (173 to 124). Under 360 px it was 36
  // (136 to 100), and 88 at 200% (206 to 118), when the sheet took its place, and 104 px tall afterwards.
  const taller = narrow ? 36 + 3 * (bar - 100) : 62 - 13 * (bar - 56) / 68
  const room = port - taller, grew = narrow ? taller + bar - 104 : 0
  // Whole pixels, as a sheet scrolls, and one more: a match cut by less still counts.
  const foot = Math.round((heading.top + heading.bottom + room) / 2) + grew + 1
  // And there the photograph over the heading has given up what the bar is past 104 px.
  const stood = heading.top + trim + (narrow ? Math.max(0, bar - 104) : 0)
  const kept = stood < room ? 0 : Math.max(1, rows.filter(row => row.bottom <= foot).length)
  const top = Math.max(0, Math.min(at, warning.top - back), kept ? rows[kept - 1]!.bottom - port : 0)
  // Going back pays for itself with a line of the warning. Where not one would show, a match is worth more.
  const whole = (from: number) => rows.filter(row => row.top >= from + back - 1 && row.bottom <= from + port + 1).length
  return warning.bottom - top - back < WARNING_LINE && whole(at) > whole(top) ? at : top
}
