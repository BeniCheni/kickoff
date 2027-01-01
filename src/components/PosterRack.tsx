import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { HOLD, stockLane } from '../lib/rackRotation'
import { prepareCrossing, stillCrossing } from '../lib/stillCrossing'
import { benchSpan, inBench, posterDecoration } from '../lib/decorationFrames'
import { useRackRotation } from '../lib/useRackRotation'
import { useUrlState } from '../lib/useUrlState'
import { COMPETITIONS, type CompetitionKey } from '../lib/competitions'
import { encodeLeague, parseLeague } from '../lib/urlCodecs'
import { COVER_LIBRARY, type MatchdayBook } from '../lib/lensSelectors'
import type { Motion } from '../lib/motion'
import { bookCalendar } from '../lib/time'
import { markerLabel } from '../lib/rackMarkers'
import { holdRack, releaseRack, useRackHeld } from '../lib/rackPause'
import { BookCover } from './BookCover'
import { Glyph } from './glyphs'
import { Photograph } from './Photograph'
import { DriftRoom, DriftSeat, handDriftFocus, RACK_HEIRS } from './TheDrift'
import { WallPlacard } from './WallPlacard'
import { getPhotograph, getWallBook, getWallPhotograph, photographUrl, type PhotographFiles } from '../lib/photographs'
import { deskWindow, useServed, useWallWindow, WALL_BOOT } from '../lib/useWallWindow'
import { PHONE_WALL_MAX, WALL_MIN_WIDTH, WALL_SLIDES } from '../lib/wallGeometry'

function lane(slide: number, center: number, count: number) {
  const offset = (slide - center + count) % count
  if (offset <= 1) return offset
  return offset === count - 1 ? -1 : 2
}
const positions = ['left', 'center', 'right', 'outside'] as const
/** The gallery wall hangs five: the centre and two neighbours on each side, in the Rack's
 * order and wrapping round the week. It hangs only a week of WALL_SLIDES or more, so every
 * hook has its own book. */
type Lane = 'far-left' | 'left' | 'center' | 'right' | 'far-right' | 'outside'
const WALL_LANES: Record<number, Lane> = { [-2]: 'far-left', [-1]: 'left', 0: 'center', 1: 'right', 2: 'far-right' }
function wallLane(slide: number, center: number, count: number, phone: boolean): Lane {
  const offset = (slide - center + count) % count
  const lane = WALL_LANES[offset > count / 2 ? offset - count : offset] ?? 'outside'
  // A phone hangs three: the cover and a sliver of each neighbour (G5a).
  return phone && (lane === 'far-left' || lane === 'far-right') ? 'outside' : lane
}
const PHONE_DRIFT = '.rack-controls .the-drift [role="radio"][tabindex="0"]'
const leftDesk = () => !deskWindow()
/** The desk wall's Drift sets the smoke, not the Rack: focus there does not hold the Rack still. */
const onWallDrift = (target: EventTarget) => !!(target as Element).closest('.wall-drift')
/** Trackpad travel, in CSS pixels, that steps one book, and the quiet that ends a gesture. */
const WHEEL_THRESHOLD = 40
const WHEEL_SETTLE = 180

type RackProps = {
  books: MatchdayBook[]
  resting: string
  now: string
  motion?: Motion
  toggleMotion?: (() => void) | null
  locked?: boolean
  opening?: boolean
  onOpen?: (book: MatchdayBook, source: HTMLButtonElement) => void
  onRegister?: () => void
  /** The Drift: on the desk wall at its top right, and beside Pause under a phone's (G8 at 390
   *  and 360). The ProvenanceLine is the phone wall's too, under the markers (G5-3); the desk
   *  wall's is in the band. */
  drift?: ReactNode
  provenance?: ReactNode
}

/**
 * A phone cover with no photograph keeps its first fixtures at 13 px, two lines a row, and the
 * tagline gives way first (G5-1): where the title block would be taller than the cover, the
 * tagline is left out. The title's box is watched, so a face that loads late measures again. While
 * the cover has a photograph the block is drawn in none of its own room (no words on a photograph,
 * Beni, 20 Dec 2026) and is never taller than the cover, so the photograph's leaving is watched too:
 * one that fails to load after the cover is drawn hands the cover to its words, measured there and
 * then (the cold read of PR 505, finding 8).
 */
function useTaglineGivesWay(root: RefObject<HTMLDivElement | null>, centre: string | undefined) {
  useLayoutEffect(() => {
    const cover = root.current?.querySelector<HTMLElement>('.gallery-wall[data-size="phone"] .wall-book[data-position="center"] .book-cover')
    const block = cover?.querySelector<HTMLElement>('.book-scrim')
    if (!cover || !block) return
    const fit = () => {
      cover.removeAttribute('data-tagline')
      if (block.offsetHeight > cover.clientHeight) cover.setAttribute('data-tagline', 'gives-way')
    }
    fit()
    const title = cover.querySelector('.book-title')
    const watch = typeof ResizeObserver === 'undefined' || !title ? null : new ResizeObserver(fit)
    if (title) watch?.observe(title)
    const leaves = new MutationObserver(fit)
    leaves.observe(cover, { childList: true })
    return () => { watch?.disconnect(); leaves.disconnect() }
  }, [root, centre])
}

type Files = PhotographFiles | undefined
/** What a reader sees of the page: the window below the foot of the pinned band. */
function field() {
  const top = Math.max(0, document.querySelector('.imprint-band')?.getBoundingClientRect().bottom ?? 0)
  return { top, foot: window.innerHeight }
}
/** Where a focused face stood in the window, and whether any of it showed below the band. */
type Seen = { top: number; shown: boolean }
function seen(face: Element): Seen | null {
  const box = face.getBoundingClientRect()
  if (!box.height) return null
  const { top, foot } = field()
  return { top: box.top, shown: box.bottom > top && box.top < foot }
}
/**
 * How much of a hidden face comes into view when it has no place to go back to: a strip along
 * its nearest edge. The focus ring is drawn 4 to 6 px inside the face, so 32 px shows the ring's
 * edge and both its sides.
 */
const FOCUS_STRIP = 32
/**
 * Brings back a focused face the swap left wholly hidden, and leaves a face that shows at all
 * where it is. What a reader sees starts at the foot of the pinned band, not at the top of the
 * window: a face under the settled band is as hidden as one above the window.
 *
 * A face the reader could see before the swap goes back to where it stood in the window. What
 * hid it is the browser's scroll anchoring, which holds the page under the Rack in place as the
 * taller wall replaces it (342 px further down at 1440 x 900). A face that was already out of
 * view, or that the wall's taller band would still cover where it stood, comes in by the least
 * scroll that shows `FOCUS_STRIP` of it: its nearest edge that far below the band's foot, or that
 * far above the window's foot. Either way the page never brings the face in whole: that is a
 * scroll of 500 to 850 px, and in the light theme it brings most of the dark wall into the window
 * in one frame, over the flash cap (#20, #24). The page never scrolls sideways.
 */
function reveal(face: HTMLElement, before: Seen | null) {
  const box = face.getBoundingClientRect()
  if (!box.height) return
  const { top, foot } = field()
  if (box.bottom > top && box.top < foot) return
  if (before?.shown) {
    const by = box.top - before.top
    if (box.bottom - by > top && box.top - by < foot) return window.scrollBy(0, by)
  }
  const strip = Math.min(FOCUS_STRIP, box.height)
  window.scrollBy(0, box.bottom <= top ? box.bottom - (top + strip) : box.top - (foot - strip))
}

/** Two elements: `base` is the one shown, the other is under it or over it. `ready` names the
 *  photograph each element has decoded. */
type WallLayers = { base: 0 | 1; files: [Files, Files]; ready: [string?, string?] }

function hang(kept: WallLayers, base: 0 | 1, first: Files, second: Files): WallLayers {
  const files: [Files, Files] = base === 0 ? [first, second] : [second, first]
  const ready = files.map((file, i) => file && kept.files[i]?.name === file.name ? kept.ready[i] : undefined) as WallLayers['ready']
  const same = base === kept.base && files.every((file, i) => file?.name === kept.files[i]?.name)
    && ready.every((name, i) => name === kept.ready[i])
  return same ? kept : { base, files, ready }
}

/** Where the two landscapes stand for the book at rest (`first`) and the next (`second`). */
function layers(kept: WallLayers, first: Files, second: Files): WallLayers {
  const other = (1 - kept.base) as 0 | 1
  // The book at rest is the one shown: the other element takes the next book, unseen.
  if (kept.files[kept.base]?.name === first?.name) return hang(kept, kept.base, first, second)
  if (kept.files[other]?.name === first?.name) {
    // The book at rest is already in the other element, brought up by a crossing or a step.
    // It is the one shown once it has decoded, and not before: until then the landscape that
    // has decoded stays, through the end of a crossing as through a step.
    return kept.ready[other] === first?.name ? hang(kept, other, first, second) : kept
  }
  // A step to any other book: its photograph loads in the other element, unseen, and the one
  // shown stays until it has decoded. If it never does, the last landscape stays.
  const files = [...kept.files] as WallLayers['files']
  const ready = [...kept.ready] as WallLayers['ready']
  files[other] = first
  ready[other] = undefined
  return { base: kept.base, files, ready }
}

/**
 * The wall's two landscapes (G7-2). `first` is the book at rest; `second` is the next book's,
 * already decoded and unseen. Across the 1.8 s of a crossing the page mixes them as
 * wall-run.glsl does, `mix(photoA, photoB, smoothstep(cross))`, by the upper one's opacity
 * alone, so the dissolve needs no WebGL. The two elements never swap places or remount: when
 * the crossing ends, the photograph that came up is the one at rest, and the other element
 * takes the book after it. A step to any other book loads its photograph in the element that
 * is not shown, and the wall changes only once it has decoded, so the wall never blinks: not
 * on a slow load, not on a failed one, and not when the reader steps again before it arrives.
 * A crossing mixes only a photograph that has decoded: if the next book's has not, the wall
 * holds the one it shows through the crossing and after it, and takes the next once it can.
 */
export function WallPhotographs({ first, second, mix }: { first?: PhotographFiles; second?: PhotographFiles; mix?: number }) {
  const [kept, setKept] = useState<WallLayers>(() => hang({ base: 0, files: [undefined, undefined], ready: [] }, 0, first, second))
  const now = layers(kept, first, second)
  if (now !== kept) setKept(now)
  // The element that is not shown mixes in only when it holds the next book, decoded.
  const under = (1 - now.base) as 0 | 1
  const mixing = mix !== undefined && !!second && now.files[under]?.name === second.name && now.ready[under] === second.name
  const share = mixing ? mix : 0
  const decoded = (i: 0 | 1, name: string) => () => setKept(at => at.files[i]?.name !== name || at.ready[i] === name ? at
    : { ...at, ready: (i === 0 ? [name, at.ready[1]] : [at.ready[0], name]) as WallLayers['ready'] })
  return <div className="wall-photographs" style={mix === undefined ? undefined : { '--wall-mix': share } as CSSProperties}>
    {now.files.map((files, i) => files && <div key={i} className="wall-photograph"
      data-showing={i === now.base || (mixing && i === under) ? '' : undefined}
      style={i === 0 ? undefined : { opacity: now.base === 1 ? 1 - share : share }}>
      <Photograph files={files} className="wall-picture" priority={i === now.base || files.name === first?.name}
        onReady={decoded(i as 0 | 1, files.name)} />
    </div>)}
  </div>
}

/**
 * The resting cover's picture, asked for as the server's HTML is read, at the widths that keep
 * the Rack and at no other. The cover cannot ask for itself there: a picture a page asks for at
 * once is asked for whether or not it is drawn, and where the wall will hang it is not the
 * wall's. So in the server's HTML that cover waits until it is laid out, as its neighbours do,
 * which under the wall's dark stage it never is.
 */
function RackPreload({ files }: { files: PhotographFiles }) {
  return files.sources.map((source, i) => <link key={i} rel="preload" as="image" type="image/avif" fetchPriority="high"
    media={[`(min-width: ${PHONE_WALL_MAX}px) and (max-width: ${WALL_MIN_WIDTH - .02}px)`, source.media,
      ...files.sources.slice(0, i).map(earlier => `(not ${earlier.media})`)].filter(Boolean).join(' and ')}
    imageSrcSet={source.widths.map(width => photographUrl(files, width, 'avif') + ' ' + width + 'w').join(', ')} imageSizes={source.sizes} />)
}

export function PosterRack({
  books, resting, now, motion = 'off', toggleMotion, locked = false, opening = false, onOpen, onRegister, drift, provenance,
}: RackProps) {
  const [league] = useUrlState<CompetitionKey>('league', 'laliga', encodeLeague, parseLeague)
  const slides = [...books, null]
  const rest = slides.findIndex(book => (book?.date ?? 'register') === resting)
  const root = useRef<HTMLDivElement>(null)
  // A week of five slides or more hangs as the gallery wall from 1280 px, and as the phone's
  // wall under 600 px; a shorter week and a window from 600 to 1279 px keep the Rack as
  // shipped. A server render sends the Rack too, and where the wall will hang its faces are
  // the wall's dark stage until the app hangs it (`WALL_BOOT`).
  const geometry = useWallWindow()
  const wall = slides.length >= WALL_SLIDES ? geometry : null
  const hung = wall !== null
  const phone = wall?.size === 'phone'
  const served = useServed() && slides.length >= WALL_SLIDES
  // React did not write the attribute the server's script left, so it does not take it away in
  // a window that stopped hanging a wall as the app took over.
  useLayoutEffect(() => { if (!served && !wall) root.current?.removeAttribute('data-wall') }, [served, wall])
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touchHeld, setTouchHeld] = useState(false)
  const touchInput = useRef(false)
  const releaseTimer = useRef<number>(undefined)
  // A finger that rests on the Rack keeps it waiting one hold after it lifts. A finger that
  // swiped has chosen a book, and that choice's fresh hold is the only wait.
  const swiped = useRef(false)
  useEffect(() => () => window.clearTimeout(releaseTimer.current), [])
  function touchStart() {
    touchInput.current = true
    swiped.current = false
    window.clearTimeout(releaseTimer.current)
    setTouchHeld(true)
  }
  function touchEnd() {
    window.clearTimeout(releaseTimer.current)
    if (swiped.current) { swiped.current = false; setTouchHeld(false); return }
    releaseTimer.current = window.setTimeout(() => setTouchHeld(false), HOLD)
  }
  // The Rack's own pause, for this visit only. It lives above the Rack, so a new week or
  // the Table and back keeps it; nothing is stored, and a reload turns it again. The band's
  // motion preference still rules: with motion off the Rack never turns, and turning
  // motion on again starts it unpaused.
  const held = useRackHeld(motion)
  const paused = hovered || focused || touchHeld || held
  const rotation = useRackRotation(root, slides.length, rest, motion, paused || locked || opening)
  const index = locked ? rest : rotation.index
  const crossing = rotation.crossing
  useTaglineGivesWay(root, phone ? (slides[crossing?.text ?? index]?.date ?? 'register') : undefined)
  const from = crossing?.from, to = crossing?.to
  useLayoutEffect(() => {
    if (!posterDecoration || from === undefined || to === undefined) return
    if (inBench) {
      const sampled = performance.getEntriesByName('kickoff-bench-sampled', 'mark').at(-1)
      if (sampled) benchSpan('render', sampled.startTime)
    }
    const rack = root.current?.querySelector<HTMLElement>('.rack-faces')
    if (rack) return stillCrossing(rack, from, to)
  }, [from, to])
  // The next automatic crossing leaves this book. Its stocks are built during the hold.
  const upcoming = posterDecoration && rotation.hold && !crossing && slides.length > 1 ? index : undefined
  useEffect(() => {
    if (upcoming === undefined) return
    const rack = root.current?.querySelector<HTMLElement>('.rack-faces')
    if (rack) return prepareCrossing(rack, upcoming, (upcoming + 1) % slides.length)
  }, [upcoming, slides.length])
  const drag = useRef<{ id: number; x: number; y: number; start: number; horizontal: boolean } | null>(null)
  const suppressTap = useRef(false)
  const [travel, setTravel] = useState(0)
  function down(event: PointerEvent<HTMLDivElement>) {
    if (locked || opening || !event.isPrimary || event.button !== 0) return
    suppressTap.current = false
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp, horizontal: false }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const touch = drag.current
    if (!touch || touch.id !== event.pointerId || slides.length < 2) return
    const dx = event.clientX - touch.x
    const dy = event.clientY - touch.y
    if (!touch.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return
      if (Math.abs(dy) >= Math.abs(dx)) { drag.current = null; return }
      touch.horizontal = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      suppressTap.current = true
    }
    setTravel(dx)
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    const touch = drag.current
    if (!touch || touch.id !== event.pointerId) return
    drag.current = null
    setTravel(0)
    if (!touch.horizontal || event.type === 'pointercancel') return
    const dx = event.clientX - touch.x
    const distance = Math.abs(dx)
    const velocity = distance / Math.max(1, event.timeStamp - touch.start)
    if (distance >= 48 || (distance >= 12 && velocity >= .5)) {
      rotation.select((index - Math.sign(dx) + slides.length) % slides.length)
      if (event.pointerType === 'touch') {
        // The pointer's release can come before or after the touch's end; either way the
        // swipe's hold starts now.
        swiped.current = true
        window.clearTimeout(releaseTimer.current)
        setTouchHeld(false)
      }
    }
  }
  const count = slides.length
  const step = (by: number) => { if (!locked && count > 1) rotation.select((index + by + count) % count) }
  // A step taken from the centre opener moves focus to the new centre opener, so Enter
  // opens the book now shown, not the one that slid to the side.
  const focusCentre = useRef(false)
  useLayoutEffect(() => {
    if (!focusCentre.current) return
    focusCentre.current = false
    root.current?.querySelectorAll<HTMLButtonElement>('.rack-face-hit')[index]?.focus()
  }, [index])
  // A horizontal trackpad gesture steps one book: its travel accumulates to a threshold,
  // steps once, and the gesture must settle before it can step again. A vertical wheel
  // scrolls the page as ever and is never prevented. React's wheel listener is passive.
  const wheelStep = useRef(step)
  useLayoutEffect(() => { wheelStep.current = step })
  useEffect(() => {
    const faces = root.current?.querySelector<HTMLElement>('.rack-faces, .gallery-wall')
    if (!faces) return
    let travel = 0, stepped = false, settle = 0, live = false
    function quiet() {
      window.clearTimeout(settle)
      settle = window.setTimeout(() => { travel = 0; stepped = false; live = false }, WHEEL_SETTLE)
    }
    function wheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        // A mostly vertical event in the middle of a sideways gesture is the same gesture
        // drifting: it keeps the gesture from settling, and the page still scrolls.
        if (live) quiet()
        return
      }
      event.preventDefault()
      live = true
      quiet()
      if (stepped) return
      travel += event.deltaX
      if (Math.abs(travel) < WHEEL_THRESHOLD) return
      stepped = true
      wheelStep.current(Math.sign(travel))
    }
    faces.addEventListener('wheel', wheel, { passive: false })
    return () => { faces.removeEventListener('wheel', wheel); window.clearTimeout(settle) }
  }, [hung])
  // The Rack's faces and the wall's books are two trees, so crossing 1280 px, or hydration
  // hanging the wall over the server's Rack, takes a focused face away with its tree. The
  // reader keeps focus on the same book. Anyone who has moved on is left where they are: focus
  // anywhere else, or a press outside a face, forgets the face.
  const faceHeld = useRef<string | null>(null)
  // Where the held face stood in the window when the reader last focused it or scrolled, in
  // the tree that was showing then.
  const faceSeen = useRef<Seen | null>(null)
  useLayoutEffect(() => {
    const region = root.current
    if (!region) return
    const focused = () => document.activeElement
    if (faceHeld.current && (!focused() || focused() === document.body)) {
      const face = region.querySelector<HTMLElement>(`:is(.rack-slide, .wall-book)[data-date="${faceHeld.current}"] .rack-face-hit`)
      const before = faceSeen.current
      // The swap moves focus, not the page: the browser's own scroll on focus pushed a face
      // that was partly in the window up by 70 px under the stale-data notice. The page moves
      // only when the face would be wholly hidden (`reveal`). That is measured a frame on,
      // before it paints: the page's own effects run after this one, and the band takes its
      // wall form there, which moves the page up under it by 146 px; the browser's anchoring
      // lands then too. The swap runs before the browser reports any scroll of its own, so
      // `before` is still where the face stood in the tree it left.
      if (face) {
        face.focus({ preventScroll: true })
        requestAnimationFrame(() => { if (face.isConnected && document.activeElement === face) reveal(face, before) })
      }
    }
    const look = () => {
      const face = focused()?.closest('.rack-face-hit')
      faceSeen.current = faceHeld.current && face && region.contains(face) ? seen(face) : null
    }
    const note = () => {
      const face = focused()?.closest('.rack-face-hit')
      faceHeld.current = face && region.contains(face) ? face.closest('[data-date]')?.getAttribute('data-date') ?? null : null
      look()
    }
    const press = (event: globalThis.PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.rack-face-hit')) faceHeld.current = null
    }
    note()
    document.addEventListener('focusin', note)
    document.addEventListener('pointerdown', press, true)
    window.addEventListener('scroll', look, { passive: true })
    return () => {
      document.removeEventListener('focusin', note)
      document.removeEventListener('pointerdown', press, true)
      window.removeEventListener('scroll', look)
    }
  }, [hung])
  // The Drift is on the desk wall, beside Pause under a phone's (G8), and nowhere between, so a
  // window that changes size can take it away, and focus on one of its settings would fall to
  // the page. It goes to the same setting where The Drift has only moved, or to Pause, or, where
  // Pause cannot be pressed, to the resting marker: the nearest live control, in the Rack's own.
  // The page moves only if that control would be wholly hidden. `DriftSeat` says whether focus
  // was in The Drift as it left; a reader who had left it by then, by a press, a Tab or a blur,
  // is not moved.
  const driftTookFocus = useRef(false)
  useLayoutEffect(() => {
    const took = driftTookFocus.current
    driftTookFocus.current = false
    const lost = !document.activeElement || document.activeElement === document.body
    if (!took || !lost) return
    if (root.current) handDriftFocus([PHONE_DRIFT, ...RACK_HEIRS], root.current)
  }, [wall?.size])
  const names = slides.map((book, i) => book
    ? `${COVER_LIBRARY[book.closed ? 'closed' : book.slot][0]}, ${bookCalendar(book.date).longDate}, ${i + 1} of ${slides.length}`
    : `The Register, ${COMPETITIONS[league].name} table`)
  return <div ref={root} onPointerEnter={event => {
    if (event.pointerType !== 'touch') { touchInput.current = false; setHovered(true) }
  }} onPointerLeave={() => setHovered(false)}
    onPointerDownCapture={event => { touchInput.current = event.pointerType === 'touch' }}
    onTouchStart={touchStart} onTouchEnd={event => { if (!event.touches.length) touchEnd() }} onTouchCancel={touchEnd}
    onFocusCapture={event => setFocused(!onWallDrift(event.target) && (!touchInput.current || event.target.matches(':focus-visible')))}
    onKeyDownCapture={event => { touchInput.current = false; setFocused(!onWallDrift(event.target)) }}
    onKeyDown={event => {
      // ← and → step one book while focus is inside the Rack. Modified keys are the browser's.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      // An arrow a control inside the Rack has taken is that control's: on a phone The Drift
      // sits in these controls, and its radio group moves with the arrows whether or not the
      // smoke can take a choice just now.
      if (event.defaultPrevented || (event.target as Element).closest('[role="radiogroup"]')) return
      event.preventDefault()
      focusCentre.current = !locked && count > 1 &&
        (event.target as Element).matches('[data-position="center"] > .rack-face-hit')
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
    className="poster-rack" data-wall={wall?.size} suppressHydrationWarning role="region" aria-roledescription="carousel" aria-label="The Rack">
    {served && <script data-kickoff-wall="" dangerouslySetInnerHTML={{ __html: WALL_BOOT }} />}
    {/* First, so Tab reaches it straight after the band (G8). */}
    {wall?.size === 'desk' && <div className="wall-drift">
      <DriftSeat tookFocus={driftTookFocus} within=".wall-drift" left={leftDesk}>{drift}</DriftSeat>
    </div>}
    <div className="rack-controls" data-many={slides.length > 4 || undefined} data-markers={slides.length}>
      {/* With motion on, Pause and Play stop and restart this Rack. With motion off, the
          button is the band's own Start motion, so a reader at the Rack can start it. The
          name is the action the press will take; the attribute on <html> picks the state
          before paint, as the band's control does. */}
      <button type="button" className="rack-stop" disabled={motion === 'off' && !toggleMotion} onClick={() => {
        if (motion === 'off') { toggleMotion?.(); return }
        if (!held) { holdRack(motion); return }
        releaseRack()
        rotation.select(index)
      }}>
        <span className="rack-stop-label">
          <span className="motion-when-on"><Glyph name={held ? 'play' : 'pause'} />{held ? 'Play' : 'Pause'}</span>
          <span className="motion-when-off"><Glyph name="play" />Start motion</span>
        </span>
      </button>
      {phone && <DriftSeat tookFocus={driftTookFocus} within=".rack-controls .the-drift">{drift}</DriftSeat>}
      {served && drift && <DriftRoom />}
      {/* Previous and next, for a mouse: shown where a fine pointer can hover. */}
      {count > 1 && <button type="button" className="rack-step" data-step="previous" disabled={locked}
        aria-label={'Previous book, ' + names[(index - 1 + count) % count]} onClick={() => step(-1)}>
        <Glyph name="chevron" /></button>}
      <div className="rack-markers">{slides.map((book, i) =>
        <button type="button" className="rack-marker" aria-label={names[i]} disabled={locked && i !== rest}
          onClick={() => rotation.select(i)} aria-current={i === index || undefined}
          data-resting={i === index || undefined} key={book?.date ?? 'register'}>
          <span><b>{markerLabel(book)}</b>
            {i === index && rotation.hold && <i aria-hidden="true" className="rack-hold" key={rotation.hold.elapsed}
              style={{ animationDuration: rotation.hold.duration + 'ms', animationDelay: -rotation.hold.elapsed + 'ms',
                animationPlayState: rotation.hold.running ? 'running' : 'paused' }} />}
          </span>
        </button>)}</div>
      {count > 1 && <button type="button" className="rack-step" data-step="next" disabled={locked}
        aria-label={'Next book, ' + names[(index + 1) % count]} onClick={() => step(1)}>
        <Glyph name="chevron" /></button>}
      {/* The hint names the inputs this device has. A mouse resting on the Rack keeps it;
          a finger's pause and the Rack's own Pause put it away, as board B4 draws. */}
      {count > 1 && <em className="rack-hint" data-hidden={(!rotation.auto && !hovered) || held || undefined}>
        <span className="rack-hint-touch">Tap to open · swipe</span>
        <span className="rack-hint-fine">Click to open · drag or ← →</span>
      </em>}
      {phone && provenance}
      {served && <div data-served="">{provenance}</div>}
    </div>
    {wall ? <section className="gallery-wall" aria-label="The gallery wall"
      onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={release}
      onClickCapture={event => { if (suppressTap.current && event.detail) { event.stopPropagation(); suppressTap.current = false } }}
      style={{ width: wall.width, height: phone ? undefined : wall.wall, '--wall-title': wall.title + 'px',
        ...(crossing && { '--cross-progress': crossing.progress }) } as CSSProperties}
      data-reader={rotation.reader || undefined} data-dragging={travel !== 0 || undefined} data-size={phone ? 'phone' : undefined}
      aria-live={rotation.reader ? 'polite' : 'off'} data-crossing={crossing ? 'auto' : undefined}>
      {/* The resting book's landscape, full-bleed, fading into the void at its edges. */}
      {(() => {
        const at = crossing ? crossing.from : index
        const next = crossing ? crossing.to : (index + 1) % slides.length
        const landscape = (i: number) => { const book = slides[i]; return getWallPhotograph(book ? book.closed ? 'closed' : book.slot : 'register') }
        return <WallPhotographs first={landscape(at)} second={landscape(next)}
          mix={crossing ? crossing.progress * crossing.progress * (3 - 2 * crossing.progress) : undefined} />
      })()}
      <div className="wall-void" aria-hidden="true" />
      <span className="sr-only">{rotation.reader ? names[index] : ''}</span>
      {slides.map((book, i) => {
        const position = wallLane(i, crossing?.text ?? index, slides.length, phone)
        const slot = book ? book.closed ? 'closed' : book.slot : 'register'
        const hang = position === 'outside' ? undefined : wall.hangs[position]
        const far = position === 'far-left' || position === 'far-right'
        return <div className="wall-book" role="group" aria-roledescription="slide" aria-label={names[i]}
          data-position={position} data-date={book?.date ?? 'register'} key={book?.date ?? 'register'}
          style={hang && { left: hang.left, top: hang.top, width: hang.width, height: hang.height }}>
          <button type="button" className="rack-face-hit" tabIndex={position === 'center' ? 0 : -1}
            aria-label={(position === 'center' ? 'Open ' : 'Show ') + names[i]}
            disabled={locked && position !== 'center'}
            onClick={event => {
              rotation.select(i)
              if (position !== 'center') return
              if (book) onOpen?.(book, event.currentTarget)
              else if (onRegister) {
                const tabs = document.querySelectorAll<HTMLButtonElement>('.imprint-tabs button')
                Array.from(tabs).find(tab => tab.textContent === 'Table')?.focus()
                onRegister()
              }
            }} />
          {hang && (position === 'center'
            ? <BookCover book={book} now={now} league={COMPETITIONS[league].name} priority hung={getWallBook(slot, hang.width)} />
            : <>
              {/* On a phone a neighbour is a sliver at the window's edge: its frame, with no
                  placard, as G5a draws it. */}
              <div className="book-frame" data-slot={slot}>
                {(() => {
                  const files = getWallBook(slot, hang.width)
                  return files && <Photograph files={files} priority />
                })()}
              </div>
              {!phone && <WallPlacard book={book} league={COMPETITIONS[league].name} far={far} taglines={wall.taglines} />}
            </>)}
        </div>
      })}
    </section> : <div className="rack-faces" onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={release}
      onClickCapture={event => { if (suppressTap.current && event.detail) { event.stopPropagation(); suppressTap.current = false } }}
      style={{ '--drag': travel + 'px', ...(posterDecoration && crossing && { '--cross-progress': crossing.progress, '--cross-from': crossing.from, '--cross-to': crossing.to, '--ink-alpha': crossing.opacity, '--stock-cut': Number(crossing.text === crossing.to) }) } as CSSProperties} data-reader={rotation.reader || undefined} data-dragging={travel !== 0 || undefined}
      aria-live={rotation.reader ? 'polite' : 'off'} data-crossing={crossing ? 'auto' : undefined}>
      <span className="sr-only">{rotation.reader ? names[index] : ''}</span>
      {crossing && slides.map((book, i) => {
        const from = lane(i, crossing.from, slides.length)
        const to = lane(i, crossing.to, slides.length)
        const x = stockLane(from, to, crossing.progress, slides.length)
        if (x === null) return null
        return <div aria-hidden="true" className="rack-moving-stock" key={book?.date ?? 'register'}
          style={{ '--lane': x, '--depth': Math.min(1, Math.abs(x)) } as CSSProperties} />
      })}
      {slides.map((book, i) => {
        const position = positions[lane(i, crossing?.text ?? index, slides.length) + 1]
        const files = served && i === rest ? getPhotograph(book ? book.closed ? 'closed' : book.slot : 'register') : undefined
        return <div className="rack-slide" role="group" aria-roledescription="slide" aria-label={names[i]} style={crossing ? { opacity: position === 'center' ? crossing.opacity : 0 } : undefined}
          data-position={position} data-date={book?.date ?? 'register'} key={book?.date ?? 'register'}>
          <button type="button" className="rack-face-hit" tabIndex={position === 'center' ? 0 : -1}
            aria-label={(position === 'center' ? 'Open ' : 'Show ') + names[i]}
            disabled={locked && position !== 'center'}
            onClick={event => {
              rotation.select(i)
              if (position !== 'center') return
              if (book) onOpen?.(book, event.currentTarget)
              else if (onRegister) {
                // The primary band persists across navigation in all three shells.
                const tabs = document.querySelectorAll<HTMLButtonElement>('.imprint-tabs button')
                Array.from(tabs).find(tab => tab.textContent === 'Table')?.focus()
                onRegister()
              }
            }} />
          <BookCover book={book} now={now} league={COMPETITIONS[league].name} priority={i === rest && !served} />
          {files && <RackPreload files={files} />}
        </div>
      })}
    </div>}
  </div>
}
