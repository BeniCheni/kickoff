import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { DRIFTS, driftStill, driftStorageKey, isSmokeOff, parseDrift, readBootDrift, writeStoredDrift, type Drift } from '../lib/drift'
import type { Motion } from '../lib/motion'

const WORD: Record<Drift, string> = { creep: 'Creep', roll: 'Roll', rush: 'Rush' }
// Each name starts with its visible word (WCAG 2.5.3).
const NAME: Record<Drift, string> = { creep: 'Creep: slow', roll: 'Roll: normal', rush: 'Rush: fast' }
const REDUCED = '(prefers-reduced-motion: reduce)'
function watchReduced(notify: () => void) {
  const media = window.matchMedia(REDUCED)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}
// The scene marks the root when the smoke is off for the visit; it can do so mid-visit.
function watchSmoke(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-smoke'] })
  return () => observer.disconnect()
}

/**
 * The Drift (G8): Creep · Roll · Rush, how fast the wall's smoke moves. A radio group with
 * one Tab stop; arrow keys move and choose. The choice is the root's `data-drift`, which the
 * pre-paint script sets from its own localStorage key and the wall's layer reads each frame.
 * When motion is stopped or reduced, or the smoke is off on this screen (WebGL refused or
 * lost, or the frame governor stilled the layer), the settings are dashed, unfilled and
 * aria-disabled, and the reason is beside them. The saved pace is kept and shown again when
 * the smoke moves.
 */
export function TheDrift({ motion }: { motion: Motion }) {
  const [drift, setDrift] = useState<Drift>(() => parseDrift(document.documentElement.dataset.drift) ?? readBootDrift())
  // The root attribute is the one the layer reads. Keep it, whoever set it first.
  useEffect(() => { document.documentElement.dataset.drift = drift }, [drift])
  const reduced = useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false)
  const smokeOff = useSyncExternalStore(watchSmoke, () => isSmokeOff(document.documentElement), () => false)
  const still = driftStill(motion, reduced, smokeOff)
  const settings = useRef<Array<HTMLButtonElement | null>>([])
  const reason = useId()

  function choose(next: Drift | undefined) {
    if (!next || still) return
    settings.current[DRIFTS.indexOf(next)]?.focus()
    if (next === drift) return
    document.documentElement.dataset.drift = next
    writeStoredDrift(driftStorageKey(), next)
    setDrift(next)
  }
  function onKeyDown(event: KeyboardEvent) {
    const at = DRIFTS.indexOf(drift)
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? DRIFTS[(at + 1) % DRIFTS.length]
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? DRIFTS[(at + DRIFTS.length - 1) % DRIFTS.length]
        : event.key === 'Home' ? DRIFTS[0] : event.key === 'End' ? DRIFTS[DRIFTS.length - 1] : undefined
    if (!next) return
    event.preventDefault()
    choose(next)
  }

  return <div className="the-drift" data-still={still ? '' : undefined}>
    <span className="drift-label">The Drift</span>
    <span className="drift-settings" role="radiogroup" aria-label="The Drift: how fast the smoke moves" onKeyDown={onKeyDown}>
      {DRIFTS.map((name, i) => {
        const chosen = !still && name === drift
        return <button type="button" role="radio" key={name} ref={el => { settings.current[i] = el }}
          aria-label={NAME[name]} aria-checked={chosen} aria-disabled={still ? true : undefined}
          aria-describedby={still ? reason : undefined}
          // One Tab stop: the saved setting, whether or not it can be chosen now.
          tabIndex={name === drift ? 0 : -1} onClick={() => choose(name)}>
          <span>
            {/* Chosen by shape as well as by colour. */}
            {chosen && <svg className="glyph drift-tick" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 6.2l2.3 2.3 4.7-5" /></svg>}
            {WORD[name]}
          </span>
        </button>
      })}
    </span>
    {still && <span className="drift-reason" id={reason}>{still}</span>}
  </div>
}
