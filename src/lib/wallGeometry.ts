/**
 * The gallery wall's geometry: board G2b's growth table as a pure function of the window.
 * Every figure the table prints comes out of these rules; `tests/wallGeometry.test.ts`
 * checks its three columns, the 780 px floor and Beni's 1280 rule. The phone wall's
 * geometry (boards G5a to G5e) is at the foot of the file.
 */
export const WALL_MIN_WIDTH = 1280
/**
 * The wall hangs five, so it hangs only a week of five slides or more: four books and the
 * Register. A shorter week, filtered or not, keeps the shipped Rack at every width until a
 * short wall is drawn (Beni's ruling of Thu 10 Dec 2026, "Both"; a later PR).
 */
export const WALL_SLIDES = 5
/**
 * The room the centre book leaves in the window. The books keep the sizes board G2b gave them,
 * when the wall began behind a 154 px band. The wall now begins at the foot of a 64 px one and
 * is shorter by the sky that band covered: the centre hangs 12 px down until a cap holds.
 */
const AROUND_BOOK = 300
const COVER_TOP = 12
const FOOT = 44
/** Under this window height the wall holds its size and the page scrolls to the controls. */
export const WALL_FLOOR = 780
const MIN_GAP = 12
const MAX_GAP = 96

export type Hang = { left: number; top: number; width: number; height: number }
export const WALL_POSITIONS = ['far-left', 'left', 'center', 'right', 'far-right'] as const
export type WallPosition = typeof WALL_POSITIONS[number]
export type WallGeometry = {
  /** `phone` under 600 px (boards G5a to G5e), `desk` from 1280 px (G1 to G2c). */
  size: 'phone' | 'desk'
  width: number
  /** The wall's height, from the band's foot. On a phone it is 400 px (388 under 375 px), and
   *  the stylesheet sets it. */
  wall: number
  hangs: Record<WallPosition, Hang>
  gap: number
  margin: number
  /** The cover title: 64 px, and 96 px once the centre book is at its cap (G2-2); 36 px on a phone. */
  title: 36 | 64 | 96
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
  // The centre's height, kept a whole 4:5 and capped at 720 × 900.
  const room = Math.max(height, WALL_FLOOR) - AROUND_BOOK
  let k = Math.min(180, Math.floor(room / 5))
  // Beni's 1280 rule: the centre is also capped so five books and six minimum gaps fit.
  while (k > 96 && five(k) + 6 * MIN_GAP > width) k--
  const { centre, near, far } = widths(k)
  const books = five(k)
  const gap = Math.max(MIN_GAP, Math.min(MAX_GAP, Math.floor((width - books) / 6)))
  const margin = (width - books - 4 * gap) / 2
  // The centre's foot hangs 44 px above the wall's foot: top 12 until a cap holds, and
  // after that the extra height is sky above the books.
  const wall = COVER_TOP + room + FOOT
  const top = wall - FOOT - 5 * k
  const height5 = (w: number) => w * 5 / 4
  const hang = (left: number, w: number, drop: number): Hang =>
    ({ left, top: top + Math.round(5 * k * drop), width: w, height: height5(w) })
  const farLeft = Math.floor(margin)
  const left = farLeft + far + gap
  const center = left + near + gap
  const right = center + centre + gap
  const farRight = right + near + gap
  return {
    size: 'desk', width, wall, gap, margin,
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

/**
 * Under this width the Poster hangs the phone wall (boards G5a to G5e). The shell already
 * treats 600 px as the phone's edge: the motion control prints its name from 600, and The
 * Drift is compact under it. From 600 to 1279 px the Rack stays (no tablet board is drawn,
 * G8-5), so a phone held sideways, 600 px or wider, shows the Rack.
 */
export const PHONE_WALL_MAX = 600
/** The centre cover on a phone, at every phone width (G5a, G5d, G5e): 304 × 380, 4:5. */
export const PHONE_COVER = { width: 304, height: 380 } as const
/** Its neighbours, as slivers at the window's edges: 274 × 342, 4:5. */
export const PHONE_SLIVER = { width: 274, height: 342 } as const
/** The cover hangs 8 px under the wall's top, which is the band's foot. */
export const PHONE_COVER_TOP = 8
/** The slivers hang 20 px lower than the cover, 10 px from its edges. */
const PHONE_SLIVER_DROP = 20
const PHONE_GAP = 10
/**
 * The wall's height: the cover's foot plus 12 px. At 360 × 800 the template is the tight one:
 * the wall ends at the cover's foot, and the controls under it close up.
 */
export const PHONE_WALL = 400
export const PHONE_WALL_TIGHT = 388
/** Under this width the phone wall is the tight one (as the band's own type is). */
export const PHONE_TIGHT_BELOW = 375

/**
 * The phone wall's geometry: the centre cover in the middle of the window, a sliver of each
 * neighbour at each edge, and nothing further out (the far books are not hung on a phone).
 * Every width and height is the templates' (`G-Phone-390`, `G-Phone-360`, `G-Phone-402`), so it
 * is a function of the width alone. The wall's height is the stylesheet's, which knows the
 * window's.
 */
export function phoneWallGeometry(width: number): WallGeometry {
  const centre = Math.floor((width - PHONE_COVER.width) / 2)
  const sliver = (left: number): Hang => ({ left, top: PHONE_COVER_TOP + PHONE_SLIVER_DROP, ...PHONE_SLIVER })
  const left = sliver(centre - PHONE_GAP - PHONE_SLIVER.width)
  const right = sliver(centre + PHONE_COVER.width + PHONE_GAP)
  return {
    size: 'phone', width, wall: width < PHONE_TIGHT_BELOW ? PHONE_WALL_TIGHT : PHONE_WALL,
    gap: PHONE_GAP, margin: centre,
    hangs: {
      'far-left': { ...left, left: left.left - PHONE_GAP - PHONE_SLIVER.width },
      left,
      center: { left: centre, top: PHONE_COVER_TOP, ...PHONE_COVER },
      right,
      'far-right': { ...right, left: right.left + PHONE_SLIVER.width + PHONE_GAP },
    },
    title: 36,
    taglines: false,
  }
}
