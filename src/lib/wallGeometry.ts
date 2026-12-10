/**
 * The gallery wall's geometry: board G2b's growth table as a pure function of the window.
 * Every figure the table prints comes out of these rules; `tests/wallGeometry.test.ts`
 * checks its three columns, the 780 px floor and Beni's 1280 rule.
 */
export const WALL_MIN_WIDTH = 1280
/**
 * The wall hangs five, so it hangs only a week of five slides or more: four books and the
 * Register. A shorter week, filtered or not, keeps the shipped Rack at every width until a
 * short wall is drawn (Beni's ruling of Thu 10 Dec 2026, "Both"; a later PR).
 */
export const WALL_SLIDES = 5
/** The controls row under the wall. The wall and this row end on the fold. */
export const CONTROLS_ROW = 108
/** Under this window height the wall holds its size and the page scrolls to the controls. */
export const WALL_FLOOR = 780
/** From this width the band's groups follow the hang margin and the next kickoff is centred on the window. */
export const BAND_FOLLOWS_HANG = 1512
const BAND_INSET = 24
const MIN_GAP = 12
const MAX_GAP = 96

export type Hang = { left: number; top: number; width: number; height: number }
export const WALL_POSITIONS = ['far-left', 'left', 'center', 'right', 'far-right'] as const
export type WallPosition = typeof WALL_POSITIONS[number]
export type WallGeometry = {
  width: number
  /** The wall's height: the window, never under the floor, less the controls row. */
  wall: number
  hangs: Record<WallPosition, Hang>
  gap: number
  margin: number
  /**
   * The band's groups, from each edge: the hang margin, never under 24 px, and 24 px under
   * 1512 px whatever the margin (G2b's table; G2c draws 24 at 1440 × 780, where the margin is 56).
   */
  inset: number
  /** The cover title: 64 px, and 96 px once the centre book is at its cap (G2-2). */
  title: 64 | 96
  /** Placards drop their taglines under 900 px of window height. */
  taglines: boolean
}

// The table's neighbour widths are the centre's share set on a 4 px grid, so every cover
// stays a whole-pixel 4:5: 248, 324 and 376 beside 480, 624 and 720.
const grid = (width: number) => Math.round(width / 4) * 4

/** The three widths for a centre book of 4k × 5k. */
function widths(k: number) {
  const centre = 4 * k
  return { centre, near: Math.min(376, grid(centre * .52)), far: Math.min(280, Math.max(164, grid(centre * .39))) }
}

function five(k: number) {
  const { centre, near, far } = widths(k)
  return centre + 2 * near + 2 * far
}

export function wallGeometry(width: number, height: number): WallGeometry {
  const wall = Math.max(height, WALL_FLOOR) - CONTROLS_ROW
  // Centre height = wall less 192, kept a whole 4:5, capped at 720 × 900.
  let k = Math.min(180, Math.floor((wall - 192) / 5))
  // Beni's 1280 rule: the centre is also capped so five books and six minimum gaps fit.
  while (k > 96 && five(k) + 6 * MIN_GAP > width) k--
  const { centre, near, far } = widths(k)
  const books = five(k)
  const gap = Math.max(MIN_GAP, Math.min(MAX_GAP, Math.floor((width - books) / 6)))
  const margin = (width - books - 4 * gap) / 2
  // The centre's foot hangs 44 px above the wall's foot: top 148 until a cap holds, and
  // after that the extra height is sky above the books.
  const top = wall - 44 - 5 * k
  const height5 = (w: number) => w * 5 / 4
  const hang = (left: number, w: number, drop: number): Hang =>
    ({ left, top: top + Math.round(5 * k * drop), width: w, height: height5(w) })
  const farLeft = Math.floor(margin)
  const left = farLeft + far + gap
  const center = left + near + gap
  const right = center + centre + gap
  const farRight = right + near + gap
  return {
    width, wall, gap, margin,
    inset: width < BAND_FOLLOWS_HANG ? BAND_INSET : Math.max(BAND_INSET, Math.floor(margin)),
    hangs: {
      'far-left': hang(farLeft, far, .247),
      left: hang(left, near, .14),
      center: hang(center, centre, 0),
      right: hang(right, near, .14),
      'far-right': hang(farRight, far, .247),
    },
    title: k === 180 ? 96 : 64,
    taglines: height >= 900,
  }
}
