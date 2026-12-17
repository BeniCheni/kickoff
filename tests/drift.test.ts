import { afterEach, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { DRIFTS, DRIFT_SPEED, driftPace, driftStill, driftStorageKey, isSmokeOff, markSmokeLive, markSmokeOff, parseDrift, smokeState, readBootDrift, readStoredDrift, writeStoredDrift } from '../src/lib/drift'

const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
afterEach(() => {
  if (real) Object.defineProperty(globalThis, 'localStorage', real)
  else delete (globalThis as { localStorage?: unknown }).localStorage
})
function store(initial: Record<string, string> = {}) {
  const kept = new Map(Object.entries(initial))
  Object.defineProperty(globalThis, 'localStorage', { configurable: true,
    value: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value) } } })
  return kept
}

it('Creep, Roll and Rush are 4, 7 and 12 on the board\'s scale (G8-4)', () => {
  expect(DRIFTS).toEqual(['creep', 'roll', 'rush'])
  expect(DRIFT_SPEED).toEqual({ creep: 4, roll: 7, rush: 12 })
})

it('Roll crosses one smoke-layer height in about 10.5 s at every width', () => {
  // The wall is the window less the 108 px controls row; the layer is its lower 52%.
  for (const [wall, layer, creep, roll, rush] of [[792, 412, 22, 39, 67], [972, 505, 27, 48, 82], [1332, 693, 38, 66, 113]] as const) {
    expect(Math.round(.52 * wall)).toBe(layer)
    expect(.52 * wall / driftPace('roll', wall)).toBeCloseTo(10.476, 3)
    // The board's table rounds Roll, then computes Creep and Rush from the rounded figure
    // (48 × 12/7 = 82 at 1920, where the exact pace is 82.7), so each is within 1 px a second.
    expect(Math.abs(driftPace('creep', wall) - creep)).toBeLessThan(1)
    expect(Math.abs(driftPace('roll', wall) - roll)).toBeLessThan(.5)
    expect(Math.abs(driftPace('rush', wall) - rush)).toBeLessThan(1)
    expect(driftPace('creep', wall) / driftPace('roll', wall)).toBeCloseTo(4 / 7, 10)
    expect(driftPace('rush', wall) / driftPace('roll', wall)).toBeCloseTo(12 / 7, 10)
  }
})

it('reads only its three values, under its own key', () => {
  expect(driftStorageKey()).toBe('kickoff-drift')
  for (const value of DRIFTS) expect(parseDrift(value)).toBe(value)
  for (const junk of [null, undefined, '', 'Roll', 'fast', '7', 'on', 'dark']) expect(parseDrift(junk)).toBeNull()
})

it('no saved value means Roll, and a saved one is read back', () => {
  store()
  expect(readBootDrift()).toBe('roll')
  const kept = store({ 'kickoff-drift': 'rush', 'kickoff-theme': 'dark', 'kickoff-motion': 'off' })
  expect(readBootDrift()).toBe('rush')
  writeStoredDrift(driftStorageKey(), 'creep')
  expect(kept.get('kickoff-drift')).toBe('creep')
  // The other two preferences are not its business.
  expect([kept.get('kickoff-theme'), kept.get('kickoff-motion')]).toEqual(['dark', 'off'])
  store({ 'kickoff-drift': 'gale' })
  expect(readBootDrift()).toBe('roll')
})

it('survives a localStorage that throws on access, on read and on write', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('storage access blocked') } })
  expect(readStoredDrift(driftStorageKey())).toBeNull()
  expect(readBootDrift()).toBe('roll')
  expect(() => writeStoredDrift(driftStorageKey(), 'rush')).not.toThrow()
  const deny = (): never => { throw new Error('The operation is insecure.') }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: deny, setItem: deny } })
  expect(readBootDrift()).toBe('roll')
  expect(() => writeStoredDrift(driftStorageKey(), 'rush')).not.toThrow()
})

it('stop motion and reduced motion always win, and each says why', () => {
  expect(driftStill('on', false)).toBeNull()
  expect(driftStill('off', false)).toBe('Still: motion is stopped')
  expect(driftStill('off', true)).toBe('Still: reduced motion is on')
  // Start motion under reduced motion turns the Rack, but the wall's layer stays off.
  expect(driftStill('on', true)).toBe('Still: reduced motion is on')
})

it('says when the smoke is off on this screen, after the reader\'s own settings', () => {
  // WebGL refused or lost, or the frame governor stilled the layer (ruling 4 of 10 Dec 2026).
  expect(driftStill('on', false, true)).toBe('Still: the smoke is off on this screen')
  expect(driftStill('on', false, false)).toBeNull()
  // Each line starts with "Still:" and says why.
  for (const line of [driftStill('on', false, true), driftStill('off', false), driftStill('on', true)]) expect(line).toMatch(/^Still: \S/)
  // A setting the reader can change is named first; the smoke stays off either way.
  expect(driftStill('off', false, true)).toBe('Still: motion is stopped')
  expect(driftStill('on', true, true)).toBe('Still: reduced motion is on')
})

it('marks the root once the smoke is off, and only reads "still" as off', () => {
  const root = { dataset: {} as Record<string, string | undefined> }
  expect(isSmokeOff(root)).toBe(false)
  markSmokeOff(root)
  expect(root.dataset.smoke).toBe('still')
  expect(isSmokeOff(root)).toBe(true)
  markSmokeOff(root)
  expect(root.dataset).toEqual({ smoke: 'still' })
  expect(isSmokeOff({ dataset: { smoke: '' } })).toBe(false)
})

it('reads the scene\'s word on the smoke: unknown until it says, then live, and "still" is final', () => {
  const root = { dataset: {} as Record<string, string | undefined> }
  expect(smokeState(root)).toBe('unknown')
  expect(smokeState({ dataset: { smoke: 'maybe' } })).toBe('unknown')
  markSmokeLive(root)
  expect(smokeState(root)).toBe('live')
  expect(isSmokeOff(root)).toBe(false)
  markSmokeOff(root)
  markSmokeLive(root)
  expect(smokeState(root)).toBe('still')
  expect(root.dataset).toEqual({ smoke: 'still' })
})

// Finding 9 of the cold read: in the light theme the ring took the paper green, #2C7A4B, on the
// black plate. The plate is black in both themes, so The Drift takes the black stock's tokens.
it('rings The Drift\'s focus in the black stock\'s green in both themes', () => {
  const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
  const block = css.match(/\[data-stock='black'\],\s*:root\[data-theme='dark'\]([^{]*)\{([^}]+)\}/)!
  expect(block[1]).toMatch(/,\s*\.the-drift\s*$/)
  expect(block[2]).toMatch(/--fb-pitch:\s*#56C083;/)
  expect(css).toMatch(/\.drift-settings button:focus-visible span \{[^}]*outline: 2px solid var\(--fb-pitch\);/)
})
