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
type EditionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type StorageAccess = () => EditionStorage | undefined
const browserStorage: StorageAccess = () => (globalThis as { localStorage?: EditionStorage }).localStorage

/** Total: whatever is stored, or nothing at all, is an edition, and anything unexpected is First Bell. */
export function parseEdition(raw: unknown): EditionId {
  return typeof raw === 'string' && Object.hasOwn(EDITIONS, raw) ? raw as EditionId : FIRST_BELL
}
/** The edition storage holds, or undefined where it cannot be read, which says nothing about what it holds. */
export function storedEdition(access: StorageAccess = browserStorage): EditionId | undefined {
  try {
    const storage = access()
    return storage && parseEdition(storage.getItem(EDITION_KEY))
  } catch { return undefined }
}
export const readEdition = (access?: StorageAccess): EditionId => storedEdition(access) ?? FIRST_BELL
/**
 * True once storage holds the edition and has been read to make sure: a browser can refuse a write by throwing,
 * or drop it and say nothing. False where it does not, and holds what it held before. Storage is read first, so
 * one that cannot be read is never written to, and a write that cannot be read back is taken back. Undefined
 * where that could not be checked either: the edition may be there on the next visit, and nobody can say.
 */
export function saveEdition(id: EditionId, access: StorageAccess = browserStorage): boolean | undefined {
  let storage: EditionStorage, before: string | null
  try {
    const found = access()
    if (!found) return false
    storage = found
    before = storage.getItem(EDITION_KEY)
  } catch { return false }
  const attempt = (write: () => void) => { try { write() } catch { /* What storage then holds is what counts. */ } }
  const holds = (value: string | null) => { try { return storage.getItem(EDITION_KEY) === value } catch { return false } }
  attempt(() => storage.setItem(EDITION_KEY, id))
  if (holds(id)) return true
  attempt(() => before === null ? storage.removeItem(EDITION_KEY) : storage.setItem(EDITION_KEY, before))
  return holds(before) ? false : undefined
}

/** What the book wears: the edition storage holds, and the one used over it for this visit, if any. */
export interface Worn { saved: EditionId; visit: EditionId | null }
/** Where the reader is: the strip alone, the panel, a draft's card, or the card of a draft that could not be saved. */
export type EditionView = 'closed' | 'browse' | 'draft' | 'blocked'
/** Where focus goes after a step, and what a screen reader is told. `count` tells one cue from the next. No
 *  `focus` is a change the reader did not make, from another tab, which leaves theirs alone. */
export interface Cue { count: number; focus: 'panel' | 'card' | 'browse' | 'undo' | null; say: string }
export interface EditionsState extends Worn {
  /** What Undo goes back to, the latest last. It lasts for this visit and is never stored. */
  past: readonly Worn[]
  view: EditionView
  draft: EditionId | null
  /** The edition in use was applied a moment ago, and the reader has done nothing since. */
  applied: boolean
  /** The last write could be neither read back nor seen to be taken back, so what the next visit opens with is
   *  not known, and nothing may call the edition in use this visit's only. */
  unsure: boolean
  cue: Cue | null
}
export type EditionsStep = 'browse' | 'close' | 'cancel' | 'apply' | 'visit' | 'undo' | 'reset' | 'leave' | EditionId

export const editionInUse = ({ saved, visit }: Worn): EditionId => visit ?? saved
/** An edition worn over the saved one. The saved one itself needs no such thing, and will still be there after the visit. */
const wornOver = (saved: EditionId, id: EditionId): Worn => ({ saved, visit: id === saved ? null : id })
/** The edition in use will be gone on the next visit, and that is certain. */
export const onlyThisVisit = ({ visit, unsure }: Pick<EditionsState, 'visit' | 'unsure'>): boolean => visit !== null && !unsure
const inUse = (worn: Worn, unsure: boolean) => `${EDITIONS[editionInUse(worn)].name} is in use${onlyThisVisit({ ...worn, unsure }) ? ' for this visit' : ''}.`
/** Reset has something to do: another edition is in use, or First Bell is but could not be saved. */
export const canReset = (state: Worn): boolean => state.saved !== FIRST_BELL || state.visit !== null
export const startEditions = (saved: EditionId): EditionsState =>
  ({ saved, visit: null, past: [], view: 'closed', draft: null, applied: false, unsure: false, cue: null })

/**
 * One step. `save` stores an edition and says whether it is really there (saveEdition), and is asked only
 * where the step changes what storage should hold. A step that makes no sense from here (a press that
 * arrives twice) changes nothing.
 */
export function stepEditions(state: EditionsState, step: EditionsStep, save: (id: EditionId) => boolean | undefined): EditionsState {
  const { view, draft } = state
  let { unsure } = state
  /** A write that is seen to be there, or seen to have changed nothing, leaves no doubt of its own. */
  const store = (id: EditionId): boolean => {
    const kept = save(id)
    if (kept !== false) unsure = kept === undefined
    return kept === true
  }
  const go = (next: Partial<EditionsState>, focus: Cue['focus'], say = ''): EditionsState =>
    ({ ...state, applied: false, unsure, ...next, cue: { count: (state.cue?.count ?? 0) + 1, focus, say } })
  /** Changes what is worn, and drops any draft. Undo can go back to what it replaces: another picture, or the
   *  same one that is now stored, or no longer is. */
  const wear = (worn: Worn, next: Partial<EditionsState>, focus: Cue['focus'], say = inUse(worn, unsure)) => go({ ...worn, view: 'closed', draft: null,
    past: worn.saved === state.saved && worn.visit === state.visit ? state.past : [...state.past, { saved: state.saved, visit: state.visit }], ...next }, focus, say)
  /** Goes back to `worn`, by Undo or by Reset. Where that cannot be stored it holds for this visit. */
  const back = (worn: Worn, next: Partial<EditionsState>) =>
    wear(worn.saved === state.saved || store(worn.saved) ? worn : wornOver(state.saved, editionInUse(worn)), next, 'browse')
  switch (step) {
    case 'browse': return view === 'browse' ? state : go({ view: 'browse' }, 'panel')
    // Browse opened over a draft keeps it, and closing Browse returns to it.
    case 'close': return view !== 'browse' ? state : draft ? go({ view: 'draft' }, 'card') : go({ view: 'closed' }, 'browse')
    case 'cancel': return view !== 'draft' && view !== 'blocked' ? state : go({ view: 'closed', draft: null }, 'browse')
    case 'apply':
      if (!draft || view === 'browse') return state
      return store(draft) ? wear({ saved: draft, visit: null }, { applied: true }, 'undo', `${EDITIONS[draft].name} is applied.`)
        : go({ view: 'blocked' }, 'card')
    case 'visit':
      return draft && view === 'blocked' ? wear(wornOver(state.saved, draft), {}, 'undo') : state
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

/**
 * Storage has been read, and it may be another tab that wrote what is there. If so that is the saved edition
 * now, and this tab's Undo goes, because it would put back what was saved before it. A draft stays open, and an
 * edition used for this visit stays in use.
 */
export function hearEditions(state: EditionsState, stored: EditionId, focus: Cue['focus']): EditionsState {
  if (stored === state.saved) return state.unsure ? { ...state, unsure: false } : state
  const worn = wornOver(stored, state.visit ?? stored)
  return { ...state, ...worn, past: [], applied: false, unsure: false, cue: { count: (state.cue?.count ?? 0) + 1, focus, say: inUse(worn, false) } }
}

/** The step Escape takes from here: Browse first, then the draft. Null where only the book is left to close. */
export const escapeStep = (view: EditionView): EditionsStep | null => view === 'browse' ? 'close' : view === 'closed' ? null : 'cancel'

/** The visit's editions. It lives as long as the page does, so closing the book keeps them and a reload does not. */
export function createEditions(access?: StorageAccess) {
  let state = startEditions(readEdition(access))
  const heard = new Set<() => void>()
  const set = (next: EditionsState) => {
    if (next === state) return
    state = next
    for (const change of [...heard]) change()
  }
  /** Takes in what storage holds. One that cannot be read has said nothing, and least of all First Bell. */
  const hear = (focus: Cue['focus'] = null) => {
    const stored = storedEdition(access)
    if (stored) set(hearEditions(state, stored, focus))
  }
  return {
    get: () => state,
    subscribe(change: () => void) { heard.add(change); return () => { heard.delete(change) } },
    step(step: EditionsStep) {
      const { saved } = state
      if (step === 'undo' || step === 'reset') {
        // Either would write over an edition stored in another tab, so that press only shows the reader what it is.
        hear('browse')
        if (state.saved !== saved) return
      } else if (step === 'apply') hear()
      set(stepEditions(state, step, id => saveEdition(id, access)))
    },
    /** To be told when another tab may have stored an edition (src/components/Editions.tsx). */
    hear() { hear() },
  }
}
