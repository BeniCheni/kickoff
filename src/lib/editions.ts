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
type EditionStorage = Pick<Storage, 'getItem' | 'setItem'>
export type StorageAccess = () => EditionStorage | undefined
const browserStorage: StorageAccess = () => (globalThis as { localStorage?: EditionStorage }).localStorage

/** Total: whatever is stored, or nothing at all, is an edition, and anything unexpected is First Bell. */
export function parseEdition(raw: unknown): EditionId {
  return typeof raw === 'string' && Object.hasOwn(EDITIONS, raw) ? raw as EditionId : FIRST_BELL
}
/** One read of the key: what it holds, just as it is stored. Or `none`, where the browser gives the page no storage at
 *  all, so that nothing done here can outlast it. Or `unreadable`, where there is some and nobody can say what it holds. */
export type Look = { storage: EditionStorage; raw: string | null } | 'none' | 'unreadable'
export function lookUp(access: StorageAccess = browserStorage): Look {
  let storage: EditionStorage | undefined
  try { storage = access() } catch { /* Reaching for it throws where a reader blocks storage. */ }
  if (!storage) return 'none'
  try { return { storage, raw: storage.getItem(EDITION_KEY) } } catch { return 'unreadable' }
}
/** The edition that a look found, and First Bell where it found nothing out. */
export const readEdition = (access?: StorageAccess, look = lookUp(access)): EditionId => typeof look === 'string' ? FIRST_BELL : parseEdition(look.raw)
/**
 * Stores the edition over what `was` there: one write, then one read to make sure, because a browser can refuse a
 * write by throwing, or drop it and say nothing. True where the edition is there. False where it is not and nothing
 * has changed, and where `was` found no storage that can be read, which is never written to. Another edition is one
 * that another tab stored after this write. Undefined where the second read throws: nobody can say what is there.
 * Nothing is ever put back, because that could only write over a later choice in another tab. Between the look and
 * the write another tab can still store one, which this then writes over: a browser has no way to do both in one step.
 */
export function saveEdition(id: EditionId, access: StorageAccess = browserStorage, was = lookUp(access)): boolean | undefined | EditionId {
  if (typeof was === 'string') return false
  try { was.storage.setItem(EDITION_KEY, id) } catch { /* What storage then holds is what counts. */ }
  try {
    const raw = was.storage.getItem(EDITION_KEY)
    return raw === id || (raw === was.raw ? false : parseEdition(raw))
  } catch { return undefined }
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
  /** Storage has said what it holds, and `saved` is that. Until it has, the next visit may open with any edition,
   *  so nothing may call the one in use this visit's only. */
  known: boolean
  /** The last write could not be read back, so the draft it was for may be stored. */
  unsure: boolean
  cue: Cue | null
}
export type EditionsStep = 'browse' | 'close' | 'cancel' | 'apply' | 'visit' | 'undo' | 'reset' | 'leave' | EditionId

export const editionInUse = ({ saved, visit }: Worn): EditionId => visit ?? saved
/** An edition worn over the saved one. The saved one itself needs no such thing, and will still be there after the visit. */
const wornOver = (saved: EditionId, id: EditionId): Worn => ({ saved, visit: id === saved ? null : id })
/** The edition in use will be gone on the next visit, and that is certain. */
export const onlyThisVisit = ({ visit, known }: Pick<EditionsState, 'visit' | 'known'>): boolean => visit !== null && known
const inUse = (worn: Worn, known: boolean) => `${EDITIONS[editionInUse(worn)].name} is in use${onlyThisVisit({ ...worn, known }) ? ' for this visit' : ''}.`
/** Reset has something to do: another edition is in use, or First Bell is but could not be saved. */
export const canReset = (state: Worn): boolean => state.saved !== FIRST_BELL || state.visit !== null
export const startEditions = (saved: EditionId, known: boolean): EditionsState =>
  ({ saved, visit: null, past: [], view: 'closed', draft: null, applied: false, known, unsure: false, cue: null })

/**
 * One step. `save` stores an edition and says what came of it (saveEdition), and is asked once at the most, and
 * only where the step changes what storage should hold. A step that makes no sense from here (a press that
 * arrives twice) changes nothing.
 */
export function stepEditions(state: EditionsState, step: EditionsStep, save: (id: EditionId) => boolean | undefined | EditionId): EditionsState {
  const { view, draft } = state
  let { known, unsure } = state
  /** A write that is seen to be there leaves no doubt, and one that changed nothing leaves what doubt there was. */
  const store = (id: EditionId) => {
    const kept = save(id)
    if (kept !== false) { known = kept !== undefined; unsure = !known }
    return kept
  }
  const go = (next: Partial<EditionsState>, focus: Cue['focus'], say = ''): EditionsState =>
    ({ ...state, applied: false, known, unsure, ...next, cue: { count: (state.cue?.count ?? 0) + 1, focus, say } })
  /** Changes what is worn, and drops any draft. Undo can go back to what it replaces: another picture, or the
   *  same one that is now stored, or no longer is. */
  const wear = (worn: Worn, next: Partial<EditionsState>, focus: Cue['focus'], say = inUse(worn, known)) => go({ ...worn, view: 'closed', draft: null,
    past: worn.saved === state.saved && worn.visit === state.visit ? state.past : [...state.past, { saved: state.saved, visit: state.visit }], ...next }, focus, say)
  /** Another tab stored an edition after this press did, and that is the one that counts. */
  const yieldTo = (stored: EditionId, next: Partial<EditionsState>, focus: Cue['focus']) => {
    const heard = hearEditions(state, stored, focus)
    return go({ ...heard, ...next }, focus, inUse(heard, true))
  }
  /** Goes back to `worn`, by Undo or by Reset. Where that cannot be stored it holds for this visit. */
  const back = (worn: Worn, next: Partial<EditionsState>) => {
    const kept = worn.saved === state.saved || store(worn.saved)
    return typeof kept === 'string' ? yieldTo(kept, {}, 'browse') : wear(kept ? worn : wornOver(state.saved, editionInUse(worn)), next, 'browse')
  }
  switch (step) {
    case 'browse': return view === 'browse' ? state : go({ view: 'browse' }, 'panel')
    // Browse opened over a draft keeps it, and closing Browse returns to it.
    case 'close': return view !== 'browse' ? state : draft ? go({ view: 'draft' }, 'card') : go({ view: 'closed' }, 'browse')
    case 'cancel': return view !== 'draft' && view !== 'blocked' ? state : go({ view: 'closed', draft: null }, 'browse')
    case 'apply': {
      if (!draft || view === 'browse') return state
      const kept = store(draft)
      return typeof kept === 'string' ? yieldTo(kept, { view: 'draft' }, 'card')
        : kept ? wear({ saved: draft, visit: null }, { applied: true }, 'undo', `${EDITIONS[draft].name} is applied.`) : go({ view: 'blocked' }, 'card')
    }
    case 'visit':
      return draft && view === 'blocked' ? wear(wornOver(state.saved, draft), {}, 'undo') : state
    case 'undo': {
      const was = state.past.at(-1)
      return was && view === 'closed' ? back(was, { past: state.past.slice(0, -1) }) : state
    }
    case 'reset': return canReset(state) && view === 'closed' ? back({ saved: FIRST_BELL, visit: null }, {}) : state
    // The book has closed: the draft goes with it. What is in use, and what Undo goes back to, stay for the visit.
    case 'leave': return { ...state, view: 'closed', draft: null, applied: false, cue: null }
    // A new draft has not been written, whatever became of the last one.
    default: return view === 'browse' ? go({ view: 'draft', draft: step, unsure: false }, 'card') : state
  }
}

/**
 * Storage has been read, and it may be another tab that wrote what is there. If so that is the saved edition
 * now, and this tab's Undo goes, because it would put back what was saved before it. A draft stays open, and an
 * edition used for this visit stays in use.
 */
export function hearEditions(state: EditionsState, stored: EditionId, focus: Cue['focus']): EditionsState {
  if (stored === state.saved) return state.known && !state.unsure ? state : { ...state, known: true, unsure: false }
  const worn = wornOver(stored, state.visit ?? stored)
  return { ...state, ...worn, past: [], applied: false, known: true, unsure: false, cue: { count: (state.cue?.count ?? 0) + 1, focus, say: inUse(worn, true) } }
}

/** The step Escape takes from here: Browse first, then the draft. Null where only the book is left to close. */
export const escapeStep = (view: EditionView): EditionsStep | null => view === 'browse' ? 'close' : view === 'closed' ? null : 'cancel'

/** The visit's editions. It lives as long as the page does, so closing the book keeps them and a reload does not. */
export function createEditions(access?: StorageAccess) {
  const first = lookUp(access)
  let state = startEditions(readEdition(access, first), first !== 'unreadable')
  const heard = new Set<() => void>()
  const set = (next: EditionsState) => {
    if (next === state) return
    state = next
    for (const change of [...heard]) change()
  }
  /** The state with what a look found. One that found nothing out says nothing, and least of all First Bell. */
  const after = (look: Look, focus: Cue['focus']) => typeof look === 'string' ? state : hearEditions(state, readEdition(access, look), focus)
  return {
    get: () => state,
    subscribe(change: () => void) { heard.add(change); return () => { heard.delete(change) } },
    /** A press that may write reads the key once, and that one look decides everything before the write. */
    step(step: EditionsStep) {
      if (step !== 'apply' && step !== 'undo' && step !== 'reset') return set(stepEditions(state, step, () => false))
      const was = lookUp(access), now = after(was, step === 'apply' ? null : 'browse')
      // Undo and Reset would write over an edition stored in another tab, so that press only shows the reader what it is.
      // Apply goes ahead, because the reader has just chosen, and its Undo goes back to the edition that was there.
      set(step !== 'apply' && now.saved !== state.saved ? now : stepEditions(now, step, id => saveEdition(id, access, was)))
    },
    /** To be told when another tab may have stored an edition (src/components/Editions.tsx). */
    hear() { set(after(lookUp(access), null)) },
  }
}
