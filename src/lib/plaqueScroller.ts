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
