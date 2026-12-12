import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { posterDecoration } from '../lib/decorationFrames'
import { DRIFTS, driftStill, driftStorageKey, parseDrift, readBootDrift, smokeState, writeStoredDrift, type Drift } from '../lib/drift'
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
// The scene marks the root once it knows whether the smoke can move, and again if it is
// stilled mid-visit.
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
 * lost, the frame governor stilled the layer, or there is no scene), the settings are dashed,
 * unfilled and aria-disabled, and the reason is beside them. Until the scene has said whether
 * the smoke can move, they show the saved pace and take no choice, so nothing is saved for
 * smoke that may never run. The saved pace is kept and shown again when the smoke moves.
 *
 * `compact` is its phone form, beside Pause under the phone wall (G8 at 390 and 360): each
 * setting a 44 px target. When it is still there, the title moves into the reason line under
 * the row, "The Drift · still: …", so the row fits 360 px beside Start motion.
 */
export function TheDrift({ motion, compact = false }: { motion: Motion; compact?: boolean }) {
  const [drift, setDrift] = useState<Drift>(() => parseDrift(document.documentElement.dataset.drift) ?? readBootDrift())
  // The root attribute is the one the layer reads. Keep it, whoever set it first.
  useEffect(() => { document.documentElement.dataset.drift = drift }, [drift])
  const reduced = useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false)
  const smoke = useSyncExternalStore(watchSmoke, () => smokeState(document.documentElement), () => 'unknown' as const)
  const still = driftStill(motion, reduced, !posterDecoration || smoke === 'still')
  const waiting = !still && smoke !== 'live'
  const settings = useRef<Array<HTMLButtonElement | null>>([])
  const reason = useId()

  function choose(next: Drift | undefined) {
    if (!next || still || waiting) return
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

  return <div className="the-drift" data-size={compact ? 'compact' : undefined} data-still={still ? '' : undefined} data-waiting={waiting ? '' : undefined}>
    {!(compact && still) && <span className="drift-label">The Drift</span>}
    <span className="drift-settings" role="radiogroup" aria-label="The Drift: how fast the smoke moves" onKeyDown={onKeyDown}
      aria-busy={waiting ? true : undefined}>
      {DRIFTS.map((name, i) => {
        const chosen = !still && name === drift
        return <button type="button" role="radio" key={name} ref={el => { settings.current[i] = el }}
          aria-label={NAME[name]} aria-checked={chosen} aria-disabled={still || waiting ? true : undefined}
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
    {still && <span className="drift-reason" id={reason}>{compact
      ? <><span className="drift-reason-title">The Drift</span> · {still.replace(/^Still/, 'still')}</> : still}</span>}
  </div>
}
