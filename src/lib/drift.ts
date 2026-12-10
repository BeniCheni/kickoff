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
 * wall's layer stays off under it even after Start motion (src/lib/posterScene.ts). The
 * screen's own reason comes last: a browser that refused WebGL or lost it, or a frame
 * governor that stilled the layer, keeps the smoke off for the rest of the visit, so the
 * control must not look live (ruling 4 of 10 Dec 2026). While the reader's own setting
 * also stills it, that setting is named, because it is the one they can change.
 */
export function driftStill(motion: 'on' | 'off', reduced: boolean, smokeOff = false): string | null {
  if (reduced) return 'Still: reduced motion is on'
  if (motion === 'off') return 'Still: motion is stopped'
  return smokeOff ? 'Still: the smoke is off on this screen' : null
}

// Imported by the node test suite (no DOM lib): the root is typed structurally.
type Root = { dataset: Record<string, string | undefined> }

/**
 * The root's `data-smoke` is "still" once the wall's smoke cannot run again this visit. The
 * scene sets it when its visit stills say so (src/lib/posterScene.ts), and The Drift reads
 * it. Nothing clears it but a new page, as nothing clears the visit's stills.
 */
export function markSmokeOff(root: Root): void {
  if (root.dataset.smoke !== 'still') root.dataset.smoke = 'still'
}

export function isSmokeOff(root: Root): boolean {
  return root.dataset.smoke === 'still'
}
