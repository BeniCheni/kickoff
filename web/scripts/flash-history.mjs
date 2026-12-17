// The last second of frames before a boundary, for a flash gate that starts at one.
//
// flash-gate.mjs counts flashes in any one second and holds any two frames a third of a second
// apart to the pair cap. A gate that starts at a boundary (wall-flash.mjs starts one at every
// crossing) sees neither across it unless it is first shown the frames that led up to it. This
// keeps those frames: every frame of the last second, in order, with none skipped.

/** One second at the 60 frames a second the wall's clock is stepped at. */
export const SECOND = 60

/**
 * The frames of the last `limit` steps, oldest first, as long as every step was captured.
 *   · `push(rgb)` adds the frame of the step just taken;
 *   · `gap()` says a step went by without a capture, so nothing kept so far leads up to the
 *     next frame, and drops it;
 *   · `whole` is true once a full `limit` of frames in a row is held;
 *   · `seed(gate)` pushes the kept frames through a gate, oldest first, and returns the gate.
 */
export function lastSecond(limit = SECOND) {
  const frames = []
  return {
    push(rgb) {
      frames.push(rgb)
      if (frames.length > limit) frames.shift()
    },
    gap() { frames.length = 0 },
    get length() { return frames.length },
    get whole() { return frames.length >= limit },
    seed(gate) {
      for (const rgb of frames) gate.push(rgb)
      return gate
    },
  }
}
