import { describe, expect, it } from 'vitest'
import {
  canReset, CHOICES, createEditions, EDITION_KEY, EDITIONS, editionInUse, escapeStep, FIRST_BELL, onlyThisVisit, parseEdition, readEdition, saveEdition,
  type EditionsStep,
} from '../src/lib/editions'

/** A browser's storage, and the ways it can fail: a read that throws, a write that throws, and one that is
 *  dropped or garbled without a word. `wrote` is called after each write, and can fail what comes next. */
function storage(held?: string, { reads = true, writes = 'kept' as 'kept' | 'refused' | 'dropped' | 'garbled', wrote = undefined as undefined | ((how: { reads: boolean; writes: string }) => void) } = {}) {
  const map = new Map<string, string>(held === undefined ? [] : [[EDITION_KEY, held]])
  const how = { reads, writes }
  return {
    map, how, written: [] as string[],
    access() {
      return {
        getItem: (key: string) => { if (!how.reads) throw new Error('read refused'); return map.get(key) ?? null },
        setItem: (key: string, value: string) => {
          if (how.writes === 'refused') throw new Error('write refused')
          this.written.push(value)
          if (how.writes === 'kept') map.set(key, value)
          if (how.writes === 'garbled') { map.set(key, value + '?'); how.writes = 'kept' }
          wrote?.(how)
        },
        removeItem: (key: string) => {
          if (how.writes === 'refused') throw new Error('write refused')
          if (how.writes === 'kept') map.delete(key)
          wrote?.(how)
        },
      }
    },
  }
}
type Shelf = ReturnType<typeof storage>
const visit = (shelf: Shelf, ...steps: EditionsStep[]) => {
  const editions = createEditions(() => shelf.access())
  for (const step of steps) editions.step(step)
  return editions
}
const seen = (editions: ReturnType<typeof createEditions>) => {
  const { saved, visit, view, draft, applied, past, cue } = editions.get()
  return { saved, visit, view, draft, applied, undo: past.length, focus: cue?.focus }
}

describe('the editions of The Tower Counts', () => {
  it('names each with its family and its preset, and starts at First Bell', () => {
    expect(Object.values(EDITIONS).map(({ name, family, preset }) => [name, family, preset])).toEqual([
      ['First Bell', undefined, 'Omen'], ['Mistfall', 'Weather', 'Nocturne'], ['Blood Moon', 'Light', 'Nocturne'], ['Matchbill', 'Print', 'Newsprint'],
    ])
    expect(CHOICES).toEqual(['mistfall', 'blood-moon', 'matchbill'])
    expect(seen(visit(storage()))).toEqual({ saved: FIRST_BELL, visit: null, view: 'closed', draft: null, applied: false, undo: 0, focus: undefined })
  })
})

describe('what is stored', () => {
  it('reads anything unexpected as First Bell', () => {
    for (const raw of [null, undefined, '', 'Matchbill', 'matchbill ', '"matchbill"', '{"edition":"matchbill"}', 'constructor', '__proto__', 'toString', 7, {}, []]) {
      expect(parseEdition(raw), String(raw)).toBe(FIRST_BELL)
    }
    for (const id of Object.keys(EDITIONS)) expect(parseEdition(id)).toBe(id)
  })
  it('survives storage that is missing or throws, on the property as well as the call', () => {
    expect(readEdition(() => undefined)).toBe(FIRST_BELL)
    expect(readEdition(() => { throw new Error('denied') })).toBe(FIRST_BELL)
    expect(readEdition(() => storage('matchbill', { reads: false }).access())).toBe(FIRST_BELL)
    expect(saveEdition('matchbill', () => undefined)).toBe(false)
    expect(saveEdition('matchbill', () => { throw new Error('denied') })).toBe(false)
  })
  it('counts a write only once it reads back', () => {
    expect(saveEdition('matchbill', () => storage().access())).toBe(true)
    for (const writes of ['refused', 'dropped'] as const) expect(saveEdition('matchbill', () => storage('mistfall', { writes }).access()), writes).toBe(false)
    expect(saveEdition('matchbill', () => storage(undefined, { reads: false }).access())).toBe(false)
  })
})

describe('Browse, a draft and Apply', () => {
  it('opens a tile as a draft without touching what is in use, and another tile replaces it', () => {
    const shelf = storage(), editions = visit(shelf, 'browse')
    expect(seen(editions)).toMatchObject({ view: 'browse', draft: null, focus: 'panel' })
    editions.step('matchbill')
    expect(seen(editions)).toMatchObject({ view: 'draft', draft: 'matchbill', saved: FIRST_BELL, visit: null, undo: 0, focus: 'card' })
    editions.step('browse')
    expect(seen(editions)).toMatchObject({ view: 'browse', draft: 'matchbill', focus: 'panel' })
    editions.step('mistfall')
    expect(seen(editions)).toMatchObject({ view: 'draft', draft: 'mistfall' })
    expect(shelf.written).toEqual([])
  })
  it('returns from Browse to the draft it was opened over, and otherwise to the strip', () => {
    expect(seen(visit(storage(), 'browse', 'close'))).toMatchObject({ view: 'closed', focus: 'browse' })
    expect(seen(visit(storage(), 'browse', 'matchbill', 'browse', 'close'))).toMatchObject({ view: 'draft', draft: 'matchbill', focus: 'card' })
    expect(seen(visit(storage(), 'browse', 'matchbill', 'cancel'))).toMatchObject({ view: 'closed', draft: null, undo: 0, focus: 'browse' })
  })
  it('stores what it applies, says so, and offers Undo', () => {
    const shelf = storage(), editions = visit(shelf, 'browse', 'matchbill', 'apply')
    expect(seen(editions)).toEqual({ saved: 'matchbill', visit: null, view: 'closed', draft: null, applied: true, undo: 1, focus: 'undo' })
    expect(editions.get().cue?.say).toBe('Matchbill is applied.')
    expect([...shelf.map]).toEqual([[EDITION_KEY, 'matchbill']])
    expect(seen(visit(shelf))).toMatchObject({ saved: 'matchbill', applied: false, undo: 0 })
    editions.step('browse')
    expect(editions.get().applied).toBe(false)
  })
  it('applies the edition already in use without a step to undo', () => {
    expect(seen(visit(storage('matchbill'), 'browse', 'matchbill', 'apply'))).toMatchObject({ saved: 'matchbill', applied: true, undo: 0 })
  })
  it('ignores a step that makes no sense from where the reader is', () => {
    for (const step of ['close', 'cancel', 'apply', 'visit', 'undo', 'reset', 'matchbill'] as const) {
      const editions = createEditions(() => storage().access()), was = editions.get()
      editions.step(step)
      expect(editions.get(), step).toBe(was)
    }
    const drafted = visit(storage(), 'browse', 'matchbill'), was = drafted.get()
    for (const step of ['visit', 'undo', 'reset', 'mistfall', 'close'] as const) { drafted.step(step); expect(drafted.get(), step).toBe(was) }
  })
})

describe('a save that fails', () => {
  for (const writes of ['refused', 'dropped'] as const) {
    it(`keeps the draft and the edition in use when the write is ${writes}`, () => {
      const shelf = storage('matchbill', { writes }), editions = visit(shelf, 'browse', 'blood-moon', 'apply')
      expect(seen(editions)).toEqual({ saved: 'matchbill', visit: null, view: 'blocked', draft: 'blood-moon', applied: false, undo: 0, focus: 'card' })
      editions.step('apply')
      expect(seen(editions)).toMatchObject({ view: 'blocked', focus: 'card' })
      shelf.how.writes = 'kept'
      editions.step('apply')
      expect(seen(editions)).toMatchObject({ saved: 'blood-moon', view: 'closed', applied: true, undo: 1 })
    })
    it(`uses it for this visit only, and never writes it, when the write is ${writes}`, () => {
      const shelf = storage('matchbill', { writes }), editions = visit(shelf, 'browse', 'blood-moon', 'apply')
      const tries = shelf.written.length
      editions.step('visit')
      expect(seen(editions)).toEqual({ saved: 'matchbill', visit: 'blood-moon', view: 'closed', draft: null, applied: false, undo: 1, focus: 'undo' })
      expect(shelf.written).toHaveLength(tries)
      expect(seen(visit(shelf))).toMatchObject({ saved: 'matchbill', visit: null })
    })
  }
  it('keeps the draft when storage throws on read', () => {
    expect(seen(visit(storage(undefined, { reads: false }), 'browse', 'mistfall', 'apply'))).toMatchObject({ saved: FIRST_BELL, view: 'blocked', draft: 'mistfall' })
  })
})

describe('a save that cannot be checked', () => {
  const tries = ['browse', 'blood-moon', 'apply'] as const
  for (const held of [undefined, 'matchbill'] as const) {
    const was = held ? [[EDITION_KEY, held]] : [], name = held ?? 'nothing'
    it(`writes nothing where storage cannot be read first, over ${name}`, () => {
      const shelf = storage(held), editions = visit(shelf, 'browse', 'blood-moon')
      shelf.how.reads = false
      editions.step('apply')
      expect(seen(editions)).toMatchObject({ view: 'blocked', draft: 'blood-moon', saved: held ?? FIRST_BELL })
      expect([...shelf.map]).toEqual(was)
      expect(shelf.written).toEqual([])
      editions.step('visit')
      expect(onlyThisVisit(editions.get())).toBe(true)
      expect(editions.get().cue?.say).toBe('Blood Moon is in use for this visit.')
      // And that is so: the next visit, with storage that works, has what was there before.
      shelf.how.reads = true
      expect(seen(visit(shelf))).toMatchObject({ saved: held ?? FIRST_BELL, visit: null })
    })
    it(`takes back a write that only then cannot be read, over ${name}`, () => {
      const shelf = storage(held, { wrote: how => { how.reads = false } }), editions = visit(shelf, ...tries)
      expect(seen(editions)).toMatchObject({ view: 'blocked', draft: 'blood-moon', saved: held ?? FIRST_BELL })
      expect([...shelf.map]).toEqual(was)
    })
    it(`takes back a write that reads as something else, and may then speak of this visit, over ${name}`, () => {
      const shelf = storage(held, { writes: 'garbled' }), editions = visit(shelf, ...tries)
      expect([...shelf.map]).toEqual(was)
      expect(editions.get()).toMatchObject({ view: 'blocked', unsure: false })
    })
    it(`promises nothing about the next visit where the write cannot be taken back, over ${name}`, () => {
      const shelf = storage(held, { wrote: how => { how.reads = false; how.writes = 'refused' } }), editions = visit(shelf, ...tries)
      expect([...shelf.map]).toEqual([[EDITION_KEY, 'blood-moon']])
      expect(editions.get()).toMatchObject({ view: 'blocked', unsure: true })
      editions.step('visit')
      expect(seen(editions)).toMatchObject({ saved: held ?? FIRST_BELL, visit: 'blood-moon', view: 'closed', undo: 1 })
      expect(onlyThisVisit(editions.get())).toBe(false)
      expect(editions.get().cue?.say).toBe('Blood Moon is in use.')
      // Once storage can be read again there is no doubt left, and what it holds is the saved edition.
      shelf.how.reads = true
      editions.hear()
      expect(editions.get()).toMatchObject({ saved: 'blood-moon', visit: null, unsure: false })
    })
  }
  it('says the same of an Undo, whose edition may or may not be there next time', () => {
    const shelf = storage('matchbill'), editions = visit(shelf, ...tries), real = shelf.access.bind(shelf)
    shelf.access = () => { const store = real(); return { ...store, setItem: (key, value) => { store.setItem(key, value); shelf.how.reads = false; shelf.how.writes = 'refused' } } }
    editions.step('undo')
    expect(shelf.map.get(EDITION_KEY)).toBe('matchbill')
    expect(editions.get()).toMatchObject({ saved: 'blood-moon', visit: 'matchbill', unsure: true })
    expect(editions.get().cue?.say).toBe('Matchbill is in use.')
  })
  it('is not in doubt where the edition was there already', () => {
    expect(saveEdition('matchbill', () => storage('matchbill', { writes: 'refused' }).access())).toBe(true)
  })
})

describe('another tab', () => {
  /** Two tabs of one browser: the first applies Mistfall, then the second Matchbill. */
  function tabs() {
    const shelf = storage(), first = visit(shelf, 'browse', 'mistfall', 'apply'), second = visit(shelf, 'browse', 'matchbill', 'apply')
    return { shelf, first, second, written: shelf.written.length }
  }
  for (const step of ['undo', 'reset'] as const) {
    it(`keeps what it applied when this one, which has not heard, presses ${step}`, () => {
      const { shelf, first, written } = tabs()
      first.step(step)
      expect(shelf.map.get(EDITION_KEY)).toBe('matchbill')
      expect(shelf.written).toHaveLength(written)
      expect(seen(first)).toEqual({ saved: 'matchbill', visit: null, view: 'closed', draft: null, applied: false, undo: 0, focus: 'browse' })
      expect(first.get().cue?.say).toBe('Matchbill is in use.')
      // The reader now sees what is there, and a second press is about that.
      first.step('reset')
      expect(seen(first)).toMatchObject({ saved: FIRST_BELL, undo: 1 })
      expect(shelf.map.get(EDITION_KEY)).toBe(FIRST_BELL)
    })
  }
  it('is heard without moving focus, and drops this tab’s Undo', () => {
    const { first } = tabs()
    first.hear()
    expect(seen(first)).toEqual({ saved: 'matchbill', visit: null, view: 'closed', draft: null, applied: false, undo: 0, focus: null })
    const was = first.get()
    first.hear()
    expect(first.get()).toBe(was)
  })
  it('leaves a draft open, and an edition used for this visit in use', () => {
    const shelf = storage(undefined, { writes: 'refused' }), first = visit(shelf, 'browse', 'mistfall', 'apply', 'visit', 'browse', 'blood-moon')
    shelf.how.writes = 'kept'
    visit(shelf, 'browse', 'matchbill', 'apply')
    first.hear()
    expect(seen(first)).toMatchObject({ saved: 'matchbill', visit: 'mistfall', view: 'draft', draft: 'blood-moon', undo: 0 })
    // Unless it is that very edition the other tab stored: it is still in use, and no longer for this visit only.
    visit(shelf, 'browse', 'mistfall', 'apply')
    first.hear()
    expect(seen(first)).toMatchObject({ saved: 'mistfall', visit: null, draft: 'blood-moon' })
  })
  it('is what Undo goes back to after this tab applies over it', () => {
    const { shelf, first } = tabs()
    for (const step of ['browse', 'blood-moon', 'apply', 'undo'] as const) first.step(step)
    expect(seen(first)).toMatchObject({ saved: 'matchbill', visit: null, undo: 0 })
    expect(shelf.map.get(EDITION_KEY)).toBe('matchbill')
  })
  it('that clears storage leaves First Bell, and storage that cannot be read says nothing', () => {
    const { shelf, first } = tabs(), was = first.get()
    shelf.how.reads = false
    first.hear()
    expect(first.get()).toBe(was)
    first.step('undo')
    expect(seen(first)).toMatchObject({ saved: 'mistfall', visit: FIRST_BELL })
    expect(shelf.map.get(EDITION_KEY)).toBe('matchbill')
    shelf.how.reads = true
    shelf.map.clear()
    first.hear()
    expect(seen(first)).toMatchObject({ saved: FIRST_BELL, visit: null, undo: 0 })
  })
})

describe('Undo and Reset', () => {
  it('goes back one edition at a time, and stores each', () => {
    const shelf = storage(), editions = visit(shelf, 'browse', 'matchbill', 'apply', 'browse', 'blood-moon', 'apply', 'undo')
    expect(seen(editions)).toMatchObject({ saved: 'matchbill', visit: null, undo: 1, applied: false, focus: 'browse' })
    expect(shelf.map.get(EDITION_KEY)).toBe('matchbill')
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, undo: 0, focus: 'browse' })
    expect(shelf.map.get(EDITION_KEY)).toBe(FIRST_BELL)
  })
  it('resets to First Bell, which Undo can take back', () => {
    const shelf = storage('matchbill'), editions = visit(shelf, 'reset')
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, visit: null, undo: 1, focus: 'browse' })
    expect(canReset(editions.get())).toBe(false)
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: 'matchbill', undo: 0 })
  })
  it('offers Reset for any edition but a stored First Bell', () => {
    expect(canReset({ saved: FIRST_BELL, visit: null })).toBe(false)
    for (const worn of [{ saved: 'matchbill', visit: null }, { saved: FIRST_BELL, visit: 'mistfall' }, { saved: 'matchbill', visit: FIRST_BELL }] as const) expect(canReset(worn)).toBe(true)
  })
  for (const step of ['undo', 'reset'] as const) {
    it(`takes effect for this visit when ${step} cannot be saved`, () => {
      const shelf = storage(), editions = visit(shelf, 'browse', 'matchbill', 'apply')
      shelf.how.writes = 'refused'
      editions.step(step)
      expect(seen(editions)).toMatchObject({ saved: 'matchbill', visit: FIRST_BELL, view: 'closed', focus: 'browse' })
      expect(editionInUse(editions.get())).toBe(FIRST_BELL)
      expect(editions.get().cue?.say).toBe('First Bell is in use for this visit.')
      expect(seen(visit(shelf))).toMatchObject({ saved: 'matchbill', visit: null })
    })
  }
  it('can be undone when only what is stored changed, and not the picture', () => {
    const shelf = storage(), editions = visit(shelf, 'browse', 'mistfall', 'apply')
    shelf.how.writes = 'refused'
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: 'mistfall', visit: FIRST_BELL, undo: 0 })
    shelf.how.writes = 'kept'
    editions.step('reset')
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, visit: null, undo: 1 })
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: 'mistfall', visit: FIRST_BELL, undo: 0 })
    expect(shelf.map.get(EDITION_KEY)).toBe('mistfall')
  })
  it('can be undone when an edition used for this visit is then stored', () => {
    const shelf = storage(undefined, { writes: 'refused' }), editions = visit(shelf, 'browse', 'mistfall', 'apply', 'visit')
    shelf.how.writes = 'kept'
    for (const step of ['browse', 'mistfall', 'apply'] as const) editions.step(step)
    expect(seen(editions)).toMatchObject({ saved: 'mistfall', visit: null, applied: true, undo: 2 })
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, visit: 'mistfall', undo: 1 })
  })
  it('leaves a visit-only edition without a write, and goes back to one without storing it', () => {
    const shelf = storage(undefined, { writes: 'refused' }), editions = visit(shelf, 'browse', 'mistfall', 'apply', 'visit')
    editions.step('undo')
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, visit: null, undo: 0 })
    for (const step of ['browse', 'mistfall', 'apply', 'visit'] as const) editions.step(step)
    shelf.how.writes = 'kept'
    for (const step of ['browse', 'matchbill', 'apply', 'undo'] as const) editions.step(step)
    expect(seen(editions)).toMatchObject({ saved: FIRST_BELL, visit: 'mistfall', undo: 1 })
    expect(shelf.written).toEqual(['matchbill', FIRST_BELL])
  })
})

describe('leaving', () => {
  it('closes one layer at a time with Escape', () => {
    expect([escapeStep('browse'), escapeStep('draft'), escapeStep('blocked'), escapeStep('closed')]).toEqual(['close', 'cancel', 'cancel', null])
  })
  it('drops the draft with the book, and keeps what is in use and its Undo for the visit', () => {
    const editions = visit(storage(), 'browse', 'matchbill', 'apply', 'browse', 'mistfall', 'leave')
    expect(seen(editions)).toEqual({ saved: 'matchbill', visit: null, view: 'closed', draft: null, applied: false, undo: 1, focus: undefined })
  })
  it('tells whoever listens, and only when something changed', () => {
    const editions = createEditions(() => storage().access())
    let told = 0
    const stop = editions.subscribe(() => { told += 1 })
    editions.step('undo'); editions.step('browse'); editions.step('browse')
    expect(told).toBe(1)
    stop(); editions.step('close')
    expect(told).toBe(1)
  })
})
