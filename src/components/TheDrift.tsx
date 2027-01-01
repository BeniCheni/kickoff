import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { posterDecoration } from '../lib/decorationFrames'
import { DRIFTS, driftStill, driftStorageKey, parseDrift, readBootDrift, smokeState, writeStoredDrift, type Drift } from '../lib/drift'
import type { Motion } from '../lib/motion'
import { Tick } from './glyphs'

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
 * The Drift's place on the page: `within` is the selector of the copy seated here, the desk
 * wall's or the phone controls'. As it leaves, it notes in `tookFocus` whether the reader's focus was on
 * one of its settings at that moment. React runs this cleanup before it takes the settings out
 * of the page, so the focused element is still the reader's own. Nothing later can tell: focus
 * is on the page by then, and Chrome reports a focused control's removal with the same
 * `focusout` as an explicit `blur()`, while another browser may report nothing.
 *
 * The stylesheet can be first. The desk wall's Drift is drawn only from 1280 px, by a media query,
 * so a window that narrows hides a focused setting before React has rendered again, and the
 * browser takes focus off a control it no longer draws (measured: one resize in six from 1280
 * to 1279 with motion on). That blur goes to no other control, and it finds the setting
 * undrawn in a window `left` says the layout has gone from: it counts as the seat's own.
 */
export function DriftSeat({ tookFocus, within, left, children }: {
  tookFocus: RefObject<boolean>; within: string; left?: () => boolean; children: ReactNode
}) {
  useLayoutEffect(() => {
    const undrawn = (event: FocusEvent) => {
      const setting = event.target
      if (!left || event.relatedTarget || !(setting instanceof HTMLElement) || !setting.closest(within)) return
      if (typeof setting.checkVisibility === 'function' && !setting.checkVisibility() && left()) tookFocus.current = true
    }
    document.addEventListener('focusout', undrawn)
    return () => {
      document.removeEventListener('focusout', undrawn)
      tookFocus.current ||= !!document.activeElement?.closest(within)
    }
  }, [tookFocus, within, left])
  return children
}

/**
 * The room The Drift takes under a phone's wall, in the HTML a server sends. A server cannot know
 * the saved pace, whether motion is stopped or whether the reader asks for less of it, so it
 * sends the parts that set the room's size, unseen and out of reach, and the stylesheet keeps
 * the ones this reader's Drift will have (web/app/globals.css): its title in the row, or the
 * reason line under it. The Drift itself comes with the wall, in the same place.
 */
export function DriftRoom() {
  const reason = (why: 'motion' | 'reduced') => <span className="drift-reason" data-why={why}>
    <span className="drift-reason-title">The Drift</span> · {driftStill('off', why === 'reduced')!.replace(/^Still/, 'still')}</span>
  return <div className="the-drift" data-size="compact" data-served="" aria-hidden="true">
    <span className="drift-label">The Drift</span>
    <span className="drift-settings">{DRIFTS.map(name => <button type="button" disabled key={name}><span>{WORD[name]}</span></button>)}</span>
    {reason('motion')}{reason('reduced')}
  </div>
}

/** Where focus goes when The Drift leaves and none takes its place: Pause, or, where Pause
 *  cannot be pressed, the resting marker. The nearest live control, in the Rack's controls. */
export const RACK_HEIRS = ['.rack-stop', '.rack-marker[aria-current]', '.rack-marker'].map(control => `.rack-controls ${control}:not(:disabled)`)

/**
 * Focus for a reader whose Drift setting has just left the page: the first of `controls` that
 * is there to take it, without moving the page unless that control would be wholly hidden.
 */
export function handDriftFocus(controls: readonly string[], root: ParentNode = document) {
  const control = controls.map(selector => root.querySelector<HTMLButtonElement>(selector)).find(Boolean)
  if (!control) return
  control.focus({ preventScroll: true })
  const box = control.getBoundingClientRect()
  if (box.height && (box.bottom <= 0 || box.top >= window.innerHeight)) control.scrollIntoView({ block: 'nearest' })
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
            {chosen && <Tick />}
            {WORD[name]}
          </span>
        </button>
      })}
    </span>
    {still && <span className="drift-reason" id={reason}>{compact
      ? <><span className="drift-reason-title">The Drift</span> · {still.replace(/^Still/, 'still')}</> : still}</span>}
  </div>
}
