import { LENSES, type Lens } from '../lib/lens'
import { ChoiceGroup } from './ChoiceGroup'

/** Poster, then Ledger. */
export const LAYOUTS: ReadonlyArray<{ value: Lens; label: string }> = LENSES.map(lens => ({ value: lens, label: { poster: 'Poster', ledger: 'Ledger' }[lens] }))

/**
 * The band's Layout switch, from 1280 px. Each segment is its own 44 px target, and the chosen
 * one is filled. Shown on the Table and on Moments too, holding the last lens.
 */
export function LensSwitcher({ lens, onSelect }: { lens: Lens; onSelect: (l: Lens) => void }) {
  return <ChoiceGroup label="Layout" className="lens-switch" options={LAYOUTS} value={lens} onChoose={onSelect} />
}
