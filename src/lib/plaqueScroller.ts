/** The least of a long day's list the plaque keeps under a held heading: two rows (src/shell.css). */
export const LIST_FLOOR = 160

/** The attribute the stylesheet reads on the plaque. Absent, the list scrolls. */
export const SCROLLER = 'data-scroller'

/**
 * Which box scrolls in the open book's plaque, from 840 px. `room` is the height the plaque
 * has, `rest` is everything in it but the list (the back line, the heading, the imprint),
 * and `list` is the list laid out whole. While the heading and two rows of the list fit, or
 * all of a shorter list, the heading is held and the list scrolls. When they do not, the
 * list would be left a strip inside a plaque that scrolls as well, and a wheel or a finger
 * that starts on the strip moves the strip and nothing else. So the list is laid out whole
 * there and the plaque is the one box that scrolls, as the sheet is under 840 px.
 */
export function plaqueScroller(room: number, rest: number, list: number): 'list' | 'plaque' {
  return room >= rest + Math.min(LIST_FLOOR, list) ? 'list' : 'plaque'
}
