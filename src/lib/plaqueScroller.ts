/** The least of a long day's list the plaque keeps under a held heading (src/shell.css): two
 *  rows of 68 to 73 px. A European night's rows run to 98 px, so a day can ask for more. */
export const LIST_FLOOR = 160

/** The attribute the stylesheet reads: on the plaque, `plaque`, and on the phone's leaf, `leaf`,
 *  while the leaf scrolls with the plaque laid out whole inside it. Absent, the list scrolls. */
export const SCROLLER = 'data-scroller'

/** On a phone's leaf that scrolls because the window is short, not because the type is large, in a book
 *  with editions: it opens on its picture and its strip (src/lib/usePlaqueScroller.ts). */
export const PICTURE_FIRST = 'data-picture-first'

/** What the plaque is sent, as it happens, when a resize hands the scroll to another box and the reader's
 *  place has been put in it (src/lib/usePlaqueScroller.ts), for a wheel or a finger that is moving the matches. */
export const HANDOVER = 'bookhandover'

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
 * How many matches the sheet showed whole when it opened under the header this one replaced. Focus brought
 * the day's heading into view there: not at all where it was in view at the sheet's top, as far as its
 * foot where part of it was, and to the middle of the sheet where none of it was. The heading and the
 * rows are where that header's page had them, `port` is the height it left the sheet, and `room` the
 * height it left as focus took place, where that was less.
 */
export function matchesBefore({ port, room = port, heading, rows }: { port: number; room?: number; heading: Span; rows: readonly Span[] }): number {
  const at = heading.top < room ? Math.max(0, heading.bottom - room) : (heading.top + heading.bottom - room) / 2
  // Whole pixels, as a sheet scrolls, and one more: a match cut by less still counts.
  return rows.filter(row => row.bottom <= Math.round(at) + port + 1).length
}

/**
 * Where the sheet stands once it has opened. Focus has left it `at`, with the day's heading and the
 * first two matches in view. A warning is above them, and a short sheet that opens there has gone
 * past it. So the sheet goes back until the warning stands under its Back line, where it can be read
 * on entry, wherever that leaves in view as many whole matches as the sheet showed `before` this
 * header (design ruling, 23 Dec 2026). That holds where it showed none, and where a match more would
 * fit without the warning. Where the two do not both fit, the sheet goes back only as far as leaves
 * those matches whole.
 *
 * With no warning the sheet stays where focus left it, unless no match is whole there, as at larger
 * type: then it goes on to the foot of the first.
 *
 * `port` is the height the sheet shows and `back` the Back line that holds over it.
 */
export function sheetOpening({ at, port, back, before, warning, rows }: {
  at: number; port: number; back: number; before: number; warning?: Span; rows: readonly Span[]
}): number {
  const first = rows[0]
  if (!first) return at
  if (!warning) return first.bottom > at + port && first.bottom - first.top <= port - back ? first.bottom - port : at
  const whole = (from: number) => rows.filter(row => row.top >= from + back - 1 && row.bottom <= from + port + 1).length
  const under = Math.max(0, Math.min(at, warning.top - back))
  if (whole(under) >= before) return under
  const top = Math.max(under, rows[before - 1]!.bottom - port)
  // Going back pays for itself with a line of the warning. Where not one would show, a match is worth more.
  return warning.bottom - top - back < WARNING_LINE && whole(at) > whole(top) ? at : top
}
