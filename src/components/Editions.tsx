import { useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import firstBellAvif from '../editions/first-bell.avif'
import firstBellWebp from '../editions/first-bell.webp'
import mistfallAvif from '../editions/mistfall.avif'
import mistfallWebp from '../editions/mistfall.webp'
import mistfallThumbAvif from '../editions/mistfall-thumb.avif'
import mistfallThumbWebp from '../editions/mistfall-thumb.webp'
import bloodMoonAvif from '../editions/blood-moon.avif'
import bloodMoonWebp from '../editions/blood-moon.webp'
import bloodMoonThumbAvif from '../editions/blood-moon-thumb.avif'
import bloodMoonThumbWebp from '../editions/blood-moon-thumb.webp'
import matchbillAvif from '../editions/matchbill.avif'
import matchbillWebp from '../editions/matchbill.webp'
import matchbillThumbAvif from '../editions/matchbill-thumb.avif'
import matchbillThumbWebp from '../editions/matchbill-thumb.webp'
import {
  canReset, CHOICES, createEditions, EDITION_KEY, EDITIONS, editionInUse, escapeStep, onlyThisVisit, type Edition, type EditionId, type EditionsState,
} from '../lib/editions'
import type { BookEditions } from './OpenedBook'

/**
 * Browse to Apply (Living Editions, step 3): the left leaf of the open Sunday book while the
 * feature is on. Only the dynamic import in src/App.tsx reaches this file, so a build with the
 * switch off holds none of it, nor its pictures.
 *
 * The leaf holds the picture, the title and its disclosure on paper, and a red cloth strip that
 * names the edition in use. Browse opens a panel of three editions on that paper, a tile opens a
 * draft's card, and the picture gives way to either: the leaf keeps one height in every state, so
 * the matches never move. It does that by laying every state out at once and showing one. Those
 * not shown are hidden from sight, from focus and from a screen reader.
 */
const PICTURES: Readonly<Record<EditionId, readonly [avif: string, webp: string]>> = {
  'first-bell': [firstBellAvif, firstBellWebp],
  mistfall: [mistfallAvif, mistfallWebp],
  'blood-moon': [bloodMoonAvif, bloodMoonWebp],
  matchbill: [matchbillAvif, matchbillWebp],
}
const THUMBS: Partial<Record<EditionId, readonly [avif: string, webp: string]>> = {
  mistfall: [mistfallThumbAvif, mistfallThumbWebp],
  'blood-moon': [bloodMoonThumbAvif, bloodMoonThumbWebp],
  matchbill: [matchbillThumbAvif, matchbillThumbWebp],
}

const store = createEditions()
const useEditions = () => useSyncExternalStore(store.subscribe, store.get)
/** Follows what other tabs store while the book is open, and first takes in what they stored while it was not.
 *  A browser says so for the one key, or for no key where a tab has cleared them all. */
function follow(): () => void {
  const onStorage = ({ key }: StorageEvent) => { if (key === EDITION_KEY || key === null) store.hear() }
  store.hear()
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

/**
 * The edition's picture. Another edition's is laid over it unseen until it has loaded and decoded,
 * so the leaf is never blank between the two. One that fails to load leaves, as the book's own
 * photograph does, and the sentence about it goes with it (src/shell.css).
 */
function EditionPicture({ id }: { id: EditionId }) {
  const [shown, setShown] = useState(id), [lost, setLost] = useState<readonly EditionId[]>([])
  const wanted = useRef(id)
  useLayoutEffect(() => { wanted.current = id }, [id])
  const ready = (layer: EditionId, image: HTMLImageElement) => {
    const show = () => { if (wanted.current === layer) setShown(layer) }
    if (typeof image.decode === 'function') image.decode().then(show, show)
    else show()
  }
  const lose = (layer: EditionId) => { setLost(was => [...was, layer]); if (wanted.current === layer) setShown(layer) }
  // An edition that failed is asked for again the next time it is worn.
  useEffect(() => setLost(was => was.filter(layer => layer !== id)), [id])
  const layers = shown === id ? [id] : [shown, id]
  return <div className="edition-room"><div className="edition-size"><div className="edition-frame">
    {layers.filter(layer => !lost.includes(layer)).map(layer => <picture key={layer} className="edition-picture"
      data-photograph={'edition-' + layer} data-waiting={layer === shown ? undefined : ''}>
      <source type="image/avif" srcSet={PICTURES[layer][0]} />
      <img src={PICTURES[layer][1]} alt="" draggable={false} fetchPriority="high" loading="eager"
        onLoad={event => ready(layer, event.currentTarget)} onError={() => lose(layer)} />
    </picture>)}
  </div></div></div>
}

function Thumb({ id }: { id: EditionId }) {
  const [failed, setFailed] = useState(false), files = THUMBS[id]
  if (!files || failed) return null
  return <picture className="edition-thumb"><source type="image/avif" srcSet={files[0]} />
    <img src={files[1]} alt="" draggable={false} onError={() => setFailed(true)} /></picture>
}

const ICONS = {
  arrow: 'M2.5 8h11M9 3.5 13.5 8 9 12.5',
  check: 'M2.5 8.5 6.2 12.2 13.5 4',
  book: 'M8 3.8C6.6 2.8 4.3 2.5 1.8 2.6v9.6c2.5-.1 4.8.2 6.2 1.2 1.4-1 3.7-1.3 6.2-1.2V2.6C11.7 2.5 9.4 2.8 8 3.8zm0 0v9.6',
  drive: 'M4 3h8l2.4 5.4V13H1.6V8.4zM1.6 8.6h12.8M4.4 10.9h.1M7 10.9h.1',
  again: 'M2.6 8a5.6 5.6 0 1 0 1.8-4.1L2.4 5.8M2.4 2.4v3.4h3.4',
} as const
function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className="edition-icon" viewBox="0 0 16 16" aria-hidden="true"><path d={ICONS[name]} /></svg>
}

/** The imprint's die on the strip: a black sun with one ray for each match of the day. It is decoration. */
function Seal({ rays }: { rays: number }) {
  const count = Math.max(6, Math.min(30, rays))
  const { edge, lathe, sun } = useMemo(() => {
    const at = (turn: number, reach: number) => `${(50 + 49 * reach * Math.sin(turn)).toFixed(1)} ${(50 - 49 * reach * Math.cos(turn)).toFixed(1)}`
    const ring = (reach: (wave: number) => number) => 'M' + Array.from({ length: count * 12 }, (_, step) => {
      const turn = step * Math.PI / (count * 6)
      return at(turn, reach(Math.cos(count * turn)))
    }).join('L') + 'Z'
    return {
      edge: ring(wave => .961 + .034 * wave),
      lathe: ring(wave => .786 + .081 * wave) + ring(wave => .786 - .081 * wave),
      sun: Array.from({ length: count }, (_, ray) => {
        const turn = ray * 2 * Math.PI / count
        return `M${at(turn, .582)}L${at(turn - .076, .344)}L${at(turn + .076, .344)}Z`
      }).join(''),
    }
  }, [count])
  const alloy = useId()
  return <svg className="edition-seal" viewBox="0 0 100 100" aria-hidden="true">
    <linearGradient id={alloy} x1="0" y1="0" x2="1" y2="1">
      {['#875226', '#E4B468', '#FFF4C1', '#B87A38', '#5B3116', '#EAC281', '#FFF1AD'].map((stop, at) => <stop key={at} offset={at / 6} stopColor={stop} />)}
    </linearGradient>
    <path d={edge} fill={`url(#${alloy})`} stroke="#452610" /><circle cx="50" cy="50" r="43.7" fill="#0D2223" />
    <path d={lathe} fill="none" stroke="#F2CB87" /><circle cx="50" cy="50" r="33.2" fill={`url(#${alloy})`} />
    <circle cx="50" cy="50" r="30.1" fill="#101817" /><path d={sun} fill={`url(#${alloy})`} />
    <circle cx="50" cy="50" r="18.4" fill="#FFF2B2" /><circle cx="50" cy="48.3" r="16.4" fill="#0A1515" />
  </svg>
}

/** The phone's strip has no room for the catalogue number beside the panel or a card, and prints a tide instead. */
const TIDE = Array.from({ length: 11 }, (_, line) => 'M' + Array.from({ length: 31 }, (_, step) =>
  `${step * 5} ${(4 + line * 4 + 2.6 * Math.sin(step / 3.4 + line / 5) + 2.2 * Math.sin(step / 6.1 - line / 3.2)).toFixed(1)}`).join('L')).join('')

/** One state of the paper under the picture, always laid out and shown only while it is `on`. */
function Block({ on, className, children }: { on: boolean; className: string; children: ReactNode }) {
  return <div className={'edition-block ' + className} data-on={on ? '' : undefined} inert={!on} aria-hidden={on ? undefined : true}>{children}</div>
}

/**
 * What is made up, said beside it and never on the picture. As in the book's own disclosure all three
 * sentences are here, and the stylesheet shows only those true of what the leaf prints at that
 * moment: the photograph's while there is one, and the title's, or the title's and the tagline's.
 * The panel has the tiles' photographs beside the leaf's, so its sentence is of every one of them,
 * and stands while any does: true of all four, and of one tile alone where the others failed to load.
 */
function Disclosure({ tiles = false }: { tiles?: boolean }) {
  return <p className="edition-credit">
    <span className="credit-photo">{tiles ? 'Every' : 'The'} photograph is generated. </span>
    <span className="credit-title">The title is ILLUSTRATIVE.</span>
    <span className="credit-both">The title and tagline are ILLUSTRATIVE.</span>
  </p>
}
/** With the panel or a card the title is smaller and has no tagline, and the phone leaves it out. */
function Under({ title, tiles }: { title: string; tiles?: boolean }) {
  return <div className="edition-under"><p className="edition-small">{title}</p><Disclosure tiles={tiles} /></div>
}

function Panel({ on, title }: { on: boolean; title: string }) {
  const heading = useId()
  return <Block on={on} className="edition-browse">
    <section className="edition-card" aria-labelledby={heading}>
      <h3 id={heading} className="card-heading" data-cue={on ? 'panel' : undefined} tabIndex={-1}>Browse editions</h3>
      <p className="card-kicker">Preview an edition</p>
      <button type="button" className="card-button" onClick={() => store.step('close')}>Close</button>
      <div className="edition-tiles">
        {CHOICES.map(id => <button key={id} type="button" className="edition-tile" onClick={() => store.step(id)}>
          <Thumb id={id} />
          <span className="tile-words"><span className="tile-family">{EDITIONS[id].family}</span>{' '}<span className="tile-name">{EDITIONS[id].name}</span></span>
        </button>)}
      </div>
    </section>
    <Under title={title} tiles />
  </Block>
}

function DraftCard({ on, edition, title }: { on: boolean; edition: Edition; title: string }) {
  const heading = useId()
  return <Block on={on} className="edition-draft">
    <section className="edition-card" aria-labelledby={heading}>
      <h3 id={heading} className="card-heading" data-cue={on ? 'card' : undefined} tabIndex={-1}><span className="edition-unseen">Draft: </span>{edition.name}</h3>
      <p className="card-kicker"><span className="card-stamp" aria-hidden="true">Draft</span> <span>{edition.family} / {edition.preset} preset</span></p>
      <button type="button" className="card-button" onClick={() => store.step('cancel')}>Cancel draft</button>
      <span className="card-tear" aria-hidden="true" />
      <div className="card-acts">
        <button type="button" className="card-button" onClick={() => store.step('browse')}><Icon name="book" />Browse</button>
        <button type="button" className="card-button" data-strong="" onClick={() => store.step('apply')}><Icon name="check" />Apply</button>
      </div>
    </section>
    <Under title={title} />
  </Block>
}

/** A draft that could not be stored. It is `unsure` where the write could not be read back: the draft may be there on the
 *  next visit all the same, and the card says so. Where storage has not said what it holds, `known` is false, and the card
 *  offers no use that would end with this visit. None of those words may take more lines than the usual ones, which are
 *  what the leaf keeps room for. */
function BlockedCard({ on, edition, inUse, title, known = true, unsure = false }: { on: boolean; edition: Edition; inUse: Edition; title: string; known?: boolean; unsure?: boolean }) {
  const heading = useId()
  return <Block on={on} className="edition-blocked">
    <section className="edition-card" aria-labelledby={heading}>
      <h3 id={heading} className="card-heading" data-cue={on ? 'card' : undefined} tabIndex={-1}>Couldn’t apply edition</h3>
      <p className="card-kicker"><Icon name="drive" />{edition.name} · {edition.preset}</p>
      <button type="button" className="card-button" onClick={() => store.step('cancel')}>Cancel draft</button>
      <p className="card-words">{unsure ? 'Storage failed. The draft may be saved.' : 'Storage is blocked. Your draft is still open.'} {inUse.name} is still in use.</p>
      <div className="card-acts">
        <button type="button" className="card-button" onClick={() => store.step('visit')}>{known ? 'Use for this visit' : 'Use it anyway'}</button>
        <button type="button" className="card-button" data-strong="" onClick={() => store.step('apply')}><Icon name="again" />Try again</button>
      </div>
    </section>
    <Under title={title} />
  </Block>
}

/** What the strip and the phone's stub call the edition in use. */
function standing(state: EditionsState): 'In use' | 'Applied' | 'For this visit' {
  return onlyThisVisit(state) ? 'For this visit' : state.applied ? 'Applied' : 'In use'
}

/** The red cloth strip. Its two halves are as wide as the most they ever say, so neither its height nor
 *  its line breaks change with the state. */
function Strip({ catalogue, rays }: { catalogue: string; rays: number }) {
  const state = useEditions(), edition = EDITIONS[editionInUse(state)], says = standing(state)
  const words = (status: string, { name, preset }: Edition) => <>
    <span className="strip-status">{status === 'Applied' && <Icon name="check" />}{status}
      {status !== 'For this visit' && <span className="strip-preset"> / Preset: {preset}</span>}</span>
    <span className="strip-name">{name}</span>
  </>
  const browse = (label: string) => <button type="button" className="strip-button" data-cue="browse" onClick={() => store.step('browse')}
    aria-label={label === 'Browse' ? 'Browse editions' : undefined}>{label}{label !== 'Browse' && <Icon name="arrow" />}</button>
  const undo = state.past.length > 0, reset = canReset(state)
  return <section className="edition-strip" aria-label="Edition in use">
    <Seal rays={rays} />
    <div className="strip-words">
      <p>{words(says, edition)}</p>
      <p className="strip-widest" aria-hidden="true">{words('Applied', EDITIONS.matchbill)}</p>
      <p className="strip-widest" aria-hidden="true">{words('For this visit', EDITIONS['blood-moon'])}</p>
    </div>
    <div className="strip-acts">
      {state.view === 'browse' || state.view === 'draft' ? <><p className="strip-mark">{catalogue}</p>
        <svg className="strip-tide" viewBox="0 0 150 48" aria-hidden="true"><path d={TIDE} /></svg></>
        : <div>{state.view === 'closed' && (undo || reset) ? <>
          {undo && <button type="button" className="strip-button" data-cue="undo" onClick={() => store.step('undo')}>Undo</button>}
          {reset && <button type="button" className="strip-button" aria-label="Reset to First Bell" onClick={() => store.step('reset')}>Reset</button>}
          {browse('Browse')}
        </> : browse('Browse editions')}</div>}
      <div className="strip-widest" aria-hidden="true">{['Undo', 'Reset', 'Browse'].map(label => <span key={label} className="strip-button">{label}</span>)}</div>
      <div className="strip-widest" aria-hidden="true"><span className="strip-button">Browse editions<Icon name="arrow" /></span></div>
    </div>
  </section>
}

/** On paper taller than its room (a very short window, or large type), which then scrolls by itself. */
const SCROLLS = 'data-scrolls'
/** What enlarged type may cut the title to, largest first, as the book's own titles are (src/lib/useTicketRoom.ts). */
const CUTS = [1, .9, .8, .7, .6, .5]
/**
 * Fits the leaf to its type, which nothing in the stylesheet can read. The title prints as large as it can
 * with every word inside its column, and without its paper being taller than the tallest card, or than the
 * leaf has where only the state that shows is laid out, and the tagline goes if half is still too large. Then
 * whatever is still taller than its room is marked.
 */
function fit(front: HTMLElement) {
  const leaf = front.querySelector<HTMLElement>('.edition-leaf')!, blocks = front.querySelectorAll<HTMLElement>('.edition-block')
  const [title, tagline, credit] = blocks[0]!.children as unknown as [HTMLElement, HTMLElement, HTMLElement]
  const most = Math.max(...[...front.querySelectorAll<HTMLElement>('.edition-card')].map(card => card.offsetHeight))
  const fits = () => title.scrollWidth <= title.clientWidth && (most ? title.offsetHeight + tagline.offsetHeight + (credit.offsetLeft > title.offsetLeft ? 0 : credit.offsetHeight) <= most
    : [leaf, blocks[0]!].every(part => part.scrollHeight <= part.clientHeight + 1))
  if (title.offsetHeight) for (const alone of [false, true]) {
    front.toggleAttribute('data-alone', alone)
    if (CUTS.some(cut => { front.style.setProperty('--edition-cut', String(cut)); return fits() })) break
  }
  for (const part of [leaf, ...blocks]) part.toggleAttribute(SCROLLS, part.clientHeight > 0 && part.scrollHeight > part.clientHeight + 1)
}

/** Brings a card into view in whatever scrolls round it, by the least it takes, its head first and clear of the ticket where that hangs over it.
 *  The phone's leaf rests only where its parts do (src/shell.css), which can be past the card's head. That is so only where the picture, the
 *  card and the strip all fit in the view together, and the leaf's top, the resting place before, shows them. */
function reveal(target: HTMLElement) {
  const part = target.closest('.edition-card') ?? target.closest('.edition-strip') ?? target, ticket = target.closest('.opened-book')?.querySelector('.book-ticket')?.getBoundingClientRect()
  for (const box of [target.closest('.edition-block'), target.closest('.edition-leaf'), target.closest("[data-scroller='leaf']")]) {
    if (!box) continue
    const { top, bottom, left, right } = part.getBoundingClientRect(), edge = box.getBoundingClientRect().top + box.clientTop, foot = edge + box.clientHeight
    const head = ticket && ticket.left < right && ticket.right > left && ticket.bottom < foot ? Math.max(edge, ticket.bottom) : edge
    if (top < head) {
      box.scrollTop += top - head
      if (part.getBoundingClientRect().top < head - 1) box.scrollTop = 0
    } else if (bottom > foot) box.scrollTop += Math.min(top - head, bottom - foot)
  }
}

const Front: BookEditions['Front'] = ({ titleId, title, tagline, catalogue, matches }) => {
  const state = useEditions(), root = useRef<HTMLDivElement>(null), { view, draft, cue } = state
  const inUse = EDITIONS[editionInUse(state)]
  // Escape closes Browse, then the draft. The page closes the book on an Escape nobody has handled
  // (src/components/FixturesPage.tsx, on the document), and the Display menu takes its own first, so
  // this listens on the body, between the two, wherever focus is.
  const escape = useEffectEvent((event: KeyboardEvent) => {
    const step = event.key === 'Escape' && !event.defaultPrevented ? escapeStep(view) : null
    if (!step) return
    event.preventDefault()
    store.step(step)
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => escape(event)
    document.body.addEventListener('keydown', onKey)
    return () => document.body.removeEventListener('keydown', onKey)
  }, [])
  // A step says where focus goes. A leaf that is drawn again (a window that came back to a width the
  // book is drawn at) finds the last cue already taken. A change from another tab leaves focus where it is,
  // unless it took away the button that had it: React keeps that from the blur below, so it is still `held`.
  // Leaving for another tab blurs the button too, but it is still the page's active element, and is still held.
  const taken = useRef(cue?.count ?? 0), held = useRef<Element | null>(null)
  useLayoutEffect(() => {
    if (!cue || cue.count === taken.current) return
    taken.current = cue.count
    if (!cue.focus && (!held.current || held.current.isConnected)) return
    const target = root.current!.querySelector<HTMLElement>(`[data-cue='${cue.focus}']`) ?? root.current!.querySelector<HTMLElement>("[data-cue='browse']")
    if (!target) return
    target.focus({ preventScroll: true })
    if (cue.focus) reveal(target)
  }, [cue])
  // A hand on the leaf moves the matches (src/lib/useBookGestures.ts, on the book), except on paper that
  // has more to show than its room: a wheel or a finger there is the browser's, so the book is not told.
  useEffect(() => {
    const leaf = root.current!.querySelector('.edition-leaf')!
    const keep = (event: Event) => { if (event.target instanceof Element && event.target.closest(`[${SCROLLS}]`)) event.stopPropagation() }
    for (const type of ['wheel', 'pointerdown']) leaf.addEventListener(type, keep, { passive: true })
    return () => { for (const type of ['wheel', 'pointerdown']) leaf.removeEventListener(type, keep) }
  }, [])
  useLayoutEffect(() => fit(root.current!))
  // Room for the day's first matches comes before the picture's (the brief's count for each layout, which
  // the stylesheet names). A name that wraps makes a taller row, so what they need is measured: the heading,
  // those rows and the counterfoil, never the old-data warning. No state of the leaf changes any of it.
  useLayoutEffect(() => {
    const front = root.current!, book = front.closest<HTMLElement>('.opened-book')
    const list = book?.querySelector<HTMLElement>('.plaque-scroll'), head = book?.querySelector<HTMLElement>('.plaque-head')
    if (!book || !list || !head) return
    const measure = () => {
      const rows = [...list.querySelectorAll('[data-fixture-id]')].slice(0, Number(getComputedStyle(front).getPropertyValue('--keep')) || 0)
      const last = rows.at(-1)?.getBoundingClientRect(), foot = book.querySelector<HTMLElement>('.book-counterfoil')
      if (last?.height) book.style.setProperty('--held', `${Math.ceil(head.getBoundingClientRect().height + last.bottom - rows[0]!.getBoundingClientRect().top + (foot?.offsetHeight ?? 0) + 1)}px`)
      else book.style.removeProperty('--held')
      fit(front)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    for (const part of [book, head, ...list.children]) observer.observe(part)
    return () => { observer.disconnect(); book.style.removeProperty('--held') }
  }, [])
  return <div ref={root} className="book-front" data-view={view} data-edition={draft ?? inUse.id}
    onFocus={event => { held.current = event.target }} onBlur={event => { if (document.activeElement !== event.target) held.current = null }}>
    <div className="edition-leaf">
      <EditionPicture id={draft ?? inUse.id} />
      <Block on={view === 'closed'} className="edition-words">
        <h3 id={titleId} className="edition-title">{title}</h3>
        <p className="edition-tagline">{tagline}</p>
        <Disclosure />
      </Block>
      <Panel on={view === 'browse'} title={title} />
      {CHOICES.map(id => <DraftCard key={id} on={view === 'draft' && draft === id} edition={EDITIONS[id]} title={title} />)}
      <BlockedCard on={view === 'blocked'} edition={EDITIONS[draft ?? 'blood-moon']} inUse={inUse} title={title} known={state.known} unsure={state.unsure} />
      <BlockedCard on={false} edition={EDITIONS['blood-moon']} inUse={EDITIONS['blood-moon']} title={title} />
    </div>
    <Strip catalogue={catalogue} rays={matches} />
    <p className="edition-unseen" role="status">{cue?.say}</p>
  </div>
}

/** The red half of the phone's ticket bar. */
const Stub: BookEditions['Stub'] = () => {
  const state = useEditions(), { name, preset } = EDITIONS[editionInUse(state)], brief = onlyThisVisit(state)
  return <p className="pass-stub">{brief ? name : 'In use: ' + name}<span>{brief ? 'For this visit' : 'Preset: ' + preset}</span></p>
}

export const editions: BookEditions = {
  opened() {
    const stop = follow()
    return () => { stop(); store.step('leave') }
  },
  Front, Stub,
}
