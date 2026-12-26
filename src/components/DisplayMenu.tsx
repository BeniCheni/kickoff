import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Lens } from '../lib/lens'
import { deskWindow } from '../lib/useWallWindow'
import { ChoiceGroup } from './ChoiceGroup'
import { Glyph, Tick } from './glyphs'
import { LAYOUTS } from './LensSwitcher'
import { ProvenanceLine } from './ProvenanceLine'

const MOTIONS = [{ value: 'on', label: 'Moving' }, { value: 'off', label: 'Stopped' }] as const
const THEMES = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] as const

/**
 * Display: Motion, Theme and Layout under 1280 px, where the band has no room for the last two.
 * The rows are in the document only while the menu is open, so there are never two sets of the
 * same controls. They call the band's own toggles, and what is chosen is read from <html>, where
 * the pre-paint scripts and those toggles write it, so the menu keeps no state of its own.
 *
 * Escape, a second press, a press outside or focus leaving closes it, and Escape puts focus back
 * on Display. Its Escape goes no further, so a book or a player under the menu stays open.
 */
export function DisplayMenu({ version, lens, onSelectLens, onToggleTheme, onToggleMotion }: {
  version: string
  lens: Lens
  onSelectLens: (lens: Lens) => void
  onToggleTheme: () => void
  onToggleMotion: (() => void) | null
}) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    button.current?.focus({ preventScroll: true })
    setOpen(false)
  })
  const onOutside = useEffectEvent((event: Event) => {
    // The dim closes on its click, not here: gone by then, it would let the tap through to a cover.
    if (![button, menu, dim].some(part => part.current?.contains(event.target as Node))) setOpen(false)
  })
  useEffect(() => {
    if (!open) return
    const onResize = () => { if (deskWindow()) setOpen(false) }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  // Crossing 1280 px puts Display where Theme and Layout were, or back. A control the window has
  // stopped drawing hands its focus to the one that took its place.
  useEffect(() => {
    const controls = button.current?.parentElement
    if (!controls) return
    const undrawn = (event: FocusEvent) => {
      const from = event.target
      if (event.relatedTarget || !(from instanceof HTMLElement) || from.checkVisibility?.() !== false) return
      const heir = [button.current, controls.querySelector<HTMLElement>('.theme-toggle')].find(control => control?.checkVisibility())
      heir?.focus({ preventScroll: true })
    }
    controls.addEventListener('focusout', undrawn)
    return () => controls.removeEventListener('focusout', undrawn)
  }, [])

  return <>
    <button ref={button} type="button" className="display-button" aria-expanded={open}
      aria-controls={open ? 'display-menu' : undefined} onClick={() => setOpen(!open)}>
      <span className="display-disc" aria-hidden="true"><Glyph name="filters" /></span>
      {/* On a phone the open button is an X, and says what it does. */}
      <span className="imprint-name">{open && <span className="display-closes">Close </span>}Display</span>
      <Glyph name="chevron" />
    </button>
    {open && <>
      <div ref={dim} className="display-dim" onClick={() => setOpen(false)} />
      <div ref={menu} id="display-menu" className="display-menu" role="group" aria-label="Display">
        <Row label="Motion" options={MOTIONS} value={onToggleMotion && document.documentElement.dataset.motion !== 'off' ? 'on' : 'off'}
          disabled={!onToggleMotion} onChoose={() => onToggleMotion?.()} />
        <Row label="Theme" options={THEMES} value={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'} onChoose={onToggleTheme} />
        <Row label="Layout" options={LAYOUTS} value={lens} onChoose={onSelectLens} />
        <div className="display-foot">
          <p>Motion and theme stay on this device. Layout is part of the page link.</p>
          <ProvenanceLine version={version} />
        </div>
      </div>
    </>}
  </>
}

function Row<Value extends string>({ label, ...group }: {
  label: string
  options: ReadonlyArray<{ value: Value; label: string }>
  value: Value
  disabled?: boolean
  onChoose: (value: Value) => void
}) {
  return <div className="display-row">
    <span className="display-label" aria-hidden="true">{label}</span>
    <ChoiceGroup label={label} className="display-choice" tick={<Tick />} {...group} />
  </div>
}
