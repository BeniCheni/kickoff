/** The Drift (G8): how fast the wall's smoke moves. Three settings, slow to fast. */
export const DRIFTS = ['creep', 'roll', 'rush'] as const
export type Drift = (typeof DRIFTS)[number]

/**
 * fog-drift.glsl's u_speed for each setting (G8-4). Roll is 7, and Creep and Rush are 4/7
 * and 12/7 of it.
 */
export const DRIFT_SPEED: Record<Drift, number> = { creep: 4, roll: 7, rush: 12 }

/** The smoke layer is the lower 52% of the wall: 412 px on the 1440 × 900 wall. */
export const SMOKE_SHARE = .52

/**
 * The smoke's pace in px a second. The shader moves 0.03 × u_speed a second in units where
 * the layer is 2.2 high, so Roll crosses one layer height in 2.2 / 0.21 = 10.5 s at every
 * width: about 39 px a second on the 1440 wall, 48 at 1920 and 66 at 2560.
 */
export function driftPace(drift: Drift, wallHeight: number): number {
  return .03 * DRIFT_SPEED[drift] * SMOKE_SHARE * wallHeight / 2.2
}

/** Anything other than the three stored values reads as "no stored choice". */
export function parseDrift(raw: string | null | undefined): Drift | null {
  return raw === 'creep' || raw === 'roll' || raw === 'rush' ? raw : null
}

/** Its own key, beside the theme's and the motion preference's. */
export function driftStorageKey(): 'kickoff-drift' {
  return 'kickoff-drift'
}

type DriftKey = ReturnType<typeof driftStorageKey>
// Imported by the node test suite (no DOM lib): browser globals are typed structurally.
type DriftEnvironment = { localStorage?: { getItem(k: string): string | null; setItem(k: string, v: string): void } }
const env = globalThis as DriftEnvironment

/** A read can throw (a private window, a blocked embed). That is "no stored choice". */
export function readStoredDrift(key: DriftKey): Drift | null {
  try {
    return parseDrift(env.localStorage?.getItem(key) ?? null)
  } catch {
    return null
  }
}

/** A write can throw. The pace has already changed on the page. */
export function writeStoredDrift(key: DriftKey, drift: Drift): void {
  try {
    env.localStorage?.setItem(key, drift)
  } catch {
    // a private window may keep nothing
  }
}

/** The pre-paint script and the control read this. No saved value means Roll. */
export function readBootDrift(): Drift {
  return readStoredDrift(driftStorageKey()) ?? 'roll'
}

/**
 * Why the smoke is still, or null when it moves. Stop motion and reduced motion always win:
 * a saved pace never restarts stilled smoke. Reduced motion is named first, because the
 * wall's layer stays off under it even after Start motion (src/lib/posterScene.ts).
 */
export function driftStill(motion: 'on' | 'off', reduced: boolean): string | null {
  if (reduced) return 'Still: reduced motion is on'
  return motion === 'off' ? 'Still: motion is stopped' : null
}
