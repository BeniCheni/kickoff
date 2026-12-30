import type { StorageAccess } from './momentsSaved'

/**
 * Browse to Apply (Living Editions, step 3): what the open Sunday book's editions are, and every
 * rule for moving between them. The title "The Tower Counts" has four. First Bell is the one it
 * starts with, and the other three can be browsed, tried as a draft, applied, or used for this
 * visit only. Nothing here draws: src/components/Editions.tsx does, and only where the feature is
 * on (src/App.tsx).
 */
export type EditionId = 'first-bell' | 'mistfall' | 'blood-moon' | 'matchbill'
export interface Edition { id: EditionId; name: string; family?: string; preset: string }

export const FIRST_BELL: EditionId = 'first-bell'
export const EDITIONS: Readonly<Record<EditionId, Edition>> = {
  'first-bell': { id: 'first-bell', name: 'First Bell', preset: 'Omen' },
  mistfall: { id: 'mistfall', name: 'Mistfall', family: 'Weather', preset: 'Nocturne' },
  'blood-moon': { id: 'blood-moon', name: 'Blood Moon', family: 'Light', preset: 'Nocturne' },
  matchbill: { id: 'matchbill', name: 'Matchbill', family: 'Print', preset: 'Newsprint' },
}
/** What Browse offers, in the order it offers them. */
export const CHOICES: readonly EditionId[] = ['mistfall', 'blood-moon', 'matchbill']

/** The one key, with its own version. Its value is the edition's id and nothing else. */
export const EDITION_KEY = 'kickoff-edition-v1'
const browserStorage: StorageAccess = () => (globalThis as { localStorage?: ReturnType<StorageAccess> }).localStorage

/** Total: whatever is stored, or nothing at all, is an edition, and anything unexpected is First Bell. */
export function parseEdition(raw: unknown): EditionId {
  return typeof raw === 'string' && Object.hasOwn(EDITIONS, raw) ? raw as EditionId : FIRST_BELL
}
export function readEdition(access: StorageAccess = browserStorage): EditionId {
  try { return parseEdition(access()?.getItem(EDITION_KEY)) } catch { return FIRST_BELL }
}
/** True only once the edition has been written and read back: a browser can refuse a write by
 *  throwing, or drop it and say nothing. */
export function saveEdition(id: EditionId, access: StorageAccess = browserStorage): boolean {
  try {
    const storage = access()
    storage?.setItem(EDITION_KEY, id)
    return storage?.getItem(EDITION_KEY) === id
  } catch { return false }
}

/** What the book wears: the edition storage holds, and the one used over it for this visit, if any. */
export interface Worn { saved: EditionId; visit: EditionId | null }
/** Where the reader is: the strip alone, the panel, a draft's card, or the card of a draft that could not be saved. */
export type EditionView = 'closed' | 'browse' | 'draft' | 'blocked'
/** Where focus goes after a step, and what a screen reader is told. `count` tells one cue from the next. */
export interface Cue { count: number; focus: 'panel' | 'card' | 'browse' | 'undo'; say: string }
export interface EditionsState extends Worn {
  /** What Undo goes back to, the latest last. It lasts for this visit and is never stored. */
  past: readonly Worn[]
  view: EditionView
  draft: EditionId | null
  /** The edition in use was applied a moment ago, and the reader has done nothing since. */
  applied: boolean
  cue: Cue | null
}
export type EditionsStep = 'browse' | 'close' | 'cancel' | 'apply' | 'visit' | 'undo' | 'reset' | 'leave' | EditionId

export const editionInUse = ({ saved, visit }: Worn): EditionId => visit ?? saved
/** Reset has something to do: another edition is in use, or First Bell is but could not be saved. */
export const canReset = (state: Worn): boolean => state.saved !== FIRST_BELL || state.visit !== null
export const startEditions = (saved: EditionId): EditionsState =>
  ({ saved, visit: null, past: [], view: 'closed', draft: null, applied: false, cue: null })

/**
 * One step. `save` stores an edition and says whether it is really there, and is asked only where
 * the step changes what storage should hold. A step that makes no sense from here (a press that
 * arrives twice) changes nothing.
 */
export function stepEditions(state: EditionsState, step: EditionsStep, save: (id: EditionId) => boolean): EditionsState {
  const { view, draft } = state, name = (id: EditionId) => EDITIONS[id].name
  const go = (next: Partial<EditionsState>, focus: Cue['focus'], say = ''): EditionsState =>
    ({ ...state, applied: false, ...next, cue: { count: (state.cue?.count ?? 0) + 1, focus, say } })
  /** Changes what is worn, and drops any draft. Undo can go back to what it replaces: another picture, or the
   *  same one that is now stored, or no longer is. */
  const wear = (worn: Worn, next: Partial<EditionsState>, focus: Cue['focus'], say: string) => go({ ...worn, view: 'closed', draft: null,
    past: worn.saved === state.saved && worn.visit === state.visit ? state.past : [...state.past, { saved: state.saved, visit: state.visit }], ...next }, focus, say)
  /** Goes back to `worn`, by Undo or by Reset. Where that cannot be stored it holds for this visit. */
  const back = (worn: Worn, next: Partial<EditionsState>) => {
    const kept = worn.saved === state.saved || save(worn.saved), id = editionInUse(worn)
    const now: Worn = kept ? worn : { saved: state.saved, visit: id }
    return wear(now, next, 'browse', `${name(id)} is in use${now.visit ? ' for this visit' : ''}.`)
  }
  switch (step) {
    case 'browse': return view === 'browse' ? state : go({ view: 'browse' }, 'panel')
    // Browse opened over a draft keeps it, and closing Browse returns to it.
    case 'close': return view !== 'browse' ? state : draft ? go({ view: 'draft' }, 'card') : go({ view: 'closed' }, 'browse')
    case 'cancel': return view !== 'draft' && view !== 'blocked' ? state : go({ view: 'closed', draft: null }, 'browse')
    case 'apply':
      if (!draft || view === 'browse') return state
      return save(draft) ? wear({ saved: draft, visit: null }, { applied: true }, 'undo', `${name(draft)} is applied.`)
        : go({ view: 'blocked' }, 'card')
    case 'visit':
      return draft && view === 'blocked' ? wear({ saved: state.saved, visit: draft }, {}, 'undo', `${name(draft)} is in use for this visit.`) : state
    case 'undo': {
      const was = state.past.at(-1)
      return was && view === 'closed' ? back(was, { past: state.past.slice(0, -1) }) : state
    }
    case 'reset': return canReset(state) && view === 'closed' ? back({ saved: FIRST_BELL, visit: null }, {}) : state
    // The book has closed: the draft goes with it. What is in use, and what Undo goes back to, stay for the visit.
    case 'leave': return { ...state, view: 'closed', draft: null, applied: false, cue: null }
    default: return view === 'browse' ? go({ view: 'draft', draft: step }, 'card') : state
  }
}

/** The step Escape takes from here: Browse first, then the draft. Null where only the book is left to close. */
export const escapeStep = (view: EditionView): EditionsStep | null => view === 'browse' ? 'close' : view === 'closed' ? null : 'cancel'

/** The visit's editions. It lives as long as the page does, so closing the book keeps them and a reload does not. */
export function createEditions(access?: StorageAccess) {
  let state = startEditions(readEdition(access))
  const heard = new Set<() => void>()
  return {
    get: () => state,
    subscribe(change: () => void) { heard.add(change); return () => { heard.delete(change) } },
    step(step: EditionsStep) {
      const next = stepEditions(state, step, id => saveEdition(id, access))
      if (next === state) return
      state = next
      for (const change of [...heard]) change()
    },
  }
}
