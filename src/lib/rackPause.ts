import { useSyncExternalStore } from 'react'
import type { Motion } from './motion'

/**
 * The Rack's own Pause, kept for the visit in the document's memory rather than in a
 * component. A new week or a trip to the Table remounts the Rack, and a reader who paused
 * it still finds it paused when they come back. Nothing is written to storage, so a
 * reload turns it again. The pause records the motion it was taken under: the band's
 * preference rules, and any change to it releases the pause (`releaseRack`).
 */
let heldUnder: Motion | null = null
const listeners = new Set<() => void>()

function publish(next: Motion | null) {
  if (heldUnder === next) return
  heldUnder = next
  for (const listener of listeners) listener()
}

/** Pause the Rack under the motion now in force. */
export function holdRack(motion: Motion): void { publish(motion) }

/** Play, a change of the band's preference, or a fresh document. */
export function releaseRack(): void { publish(null) }

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Whether the Rack is paused under this motion. A server render never is. */
export function useRackHeld(motion: Motion): boolean {
  const under = useSyncExternalStore(subscribe, () => heldUnder, () => null)
  return under !== null && under === motion
}
