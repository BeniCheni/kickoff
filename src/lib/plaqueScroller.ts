/** The least of a long day's list the plaque keeps under a held heading (src/shell.css): two
 *  rows of 68 to 73 px. A European night's rows run to 98 px, so a day can ask for more. */
export const LIST_FLOOR = 160

/** The attribute the stylesheet reads on the plaque. Absent, the list scrolls. */
export const SCROLLER = 'data-scroller'

/**
 * Which box scrolls in the open book where B3 draws it: the register on the spread, the whole
 * leaf on the phone and the page. `room` is the height the box has, `rest` is everything in it
 * but the list (the picture, the heading, the counterfoil),
 * `list` is the list laid out whole, and `pair` is as far as the foot of its second row.
 * While the heading and the first two rows fit, and never less than the floor, or all of a
 * shorter list, the heading is held and the list scrolls. When they do not, the
 * list would be left a strip inside a plaque that scrolls as well, and a wheel or a finger
 * that starts on the strip moves the strip and nothing else. So the list is laid out whole
 * there and the box is the one that scrolls, as the sheet does where B3 draws no book.
 */
export function plaqueScroller(room: number, rest: number, list: number, pair = 0): 'list' | 'plaque' {
  return room >= rest + Math.min(Math.max(LIST_FLOOR, pair), list) ? 'list' : 'plaque'
}
