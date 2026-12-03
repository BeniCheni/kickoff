import { safeArtHeight } from './photographicMotion'
import { benchSpan, inBench } from './decorationFrames'

const positions = [[-1, 'left'], [0, 'center'], [1, 'right']] as const
type Position = typeof positions[number][1]
type Stock = { position: Position; a: HTMLImageElement; b: HTMLImageElement; source: string; target: string }
type Built = Stock & { layer: HTMLDivElement; outgoing: HTMLImageElement; frame: HTMLElement; size: [number, number]; place: Place }
/** A frame's box relative to the Rack: where its layer sits, and at what scale. */
type Place = [left: number, top: number, width: number, height: number]
type Prepared = { from: number; to: number; width: number; stocks: Built[]; valid: boolean }

/** Stocks built during the hold, keyed by Rack. A crossing takes them once. */
const prepared = new WeakMap<HTMLElement, Prepared>()

// Bench build only: inside a crossing's mount, record each step since the last
// lap as a layout read or an image insertion, with its own start and end.
const benchLap = { at: 0, mounting: false }
// Bench build only: number each hold's preparation and each mount, so the bench
// ties every decode to the batch and the mount it belongs to.
const benchSerial = { batch: 0, mount: 0 }
const benchBatch = new WeakMap<Prepared, number>()
function lap(step: 'layout' | 'insert') {
  const now = performance.now()
  if (benchLap.mounting) benchSpan('mount-' + step, benchLap.at, now)
  benchLap.at = now
}
function benchDecode(image: HTMLImageElement, mount: number) {
  // After the first paint that carries the plate, so the bench does not change that paint.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const asked = performance.now()
    image.decode().then(() => true, () => false).then(ok => benchSpan({ step: 'decode', mount, ok }, asked))
  }))
}

/** The stocks a crossing from `from` to `to` mounts, read without layout. */
function eligibleStocks(rack: HTMLElement, from: number, to: number) {
  const slides = [...rack.querySelectorAll<HTMLElement>('.rack-slide')]
  const stocks: Stock[] = []
  for (const [offset, position] of positions) {
    const stock = (center: number) => slides[(center + offset + slides.length) % slides.length]?.querySelector('picture img')
    const a = stock(from)
    const b = stock(to)
    const frame = rack.querySelector<HTMLElement>('.rack-slide[data-position="' + position + '"]')
    if (!(a instanceof HTMLImageElement) || !(b instanceof HTMLImageElement) || !frame) continue
    if (!a.naturalWidth || !b.naturalWidth) continue
    stocks.push({ position, a, b, source: a.currentSrc, target: b.currentSrc })
  }
  return { slides, stocks }
}

// Keep both stocks independent of PR 6's sequential ink fade. The existing
// Rack clock supplies opacity. No extra clock, animation or texture is needed.
// Reads every box, so it runs during the hold, or at a crossing's start only
// when the hold could not prepare the same stocks.
function buildStocks(rack: HTMLElement, stocks: Stock[]): Built[] {
  const bounds = rack.getBoundingClientRect()
  if (inBench) lap('layout')
  return stocks.map(stock => {
    const { a, b, position } = stock
    if (inBench) lap('insert')
    const frame = rack.querySelector<HTMLElement>('.rack-slide[data-position="' + position + '"]')!
    const layer = document.createElement('div')
    layer.className = 'rack-still-stock'
    layer.setAttribute('aria-hidden', 'true')
    const rect = frame.getBoundingClientRect()
    const width = frame.offsetWidth
    const height = frame.offsetHeight
    const place = placeOf(rect, bounds)
    if (inBench) lap('layout')
    Object.assign(layer.style, {
      left: rect.left - bounds.left + 'px', top: rect.top - bounds.top + 'px',
      width: width + 'px', height: height + 'px',
      transform: 'scale(' + rect.width / width + ',' + rect.height / height + ')',
    })
    function plate(source: HTMLImageElement) {
      const image = document.createElement('img')
      image.alt = ''
      image.src = source.currentSrc
      layer.append(image)
      return image
    }
    const outgoing = plate(a)
    const safe = Math.min(safeArtHeight(a,width,height), safeArtHeight(b,width,height))
    if (safe > 0) {
      const blend = plate(b)
      blend.style.opacity = 'var(--cross-progress)'
      if (safe < height) blend.style.clipPath = 'inset(0 0 ' + (height - safe) + 'px)'
    }
    if (safe < height) {
      const cut = plate(b)
      cut.style.opacity = 'var(--stock-cut)'
      if (safe > 0) cut.style.clipPath = 'inset(' + safe + 'px 0 0)'
    }
    return { ...stock, layer, outgoing, frame, size: [width, height] as [number, number], place }
  })
}

function placeOf(rect: DOMRect, bounds: DOMRect): Place {
  return [rect.left - bounds.left, rect.top - bounds.top, rect.width, rect.height]
}

/** The hold's stocks still describe this crossing: same pair, boxes and sources. */
function takePrepared(rack: HTMLElement, from: number, to: number, stocks: Stock[]) {
  const ready = prepared.get(rack)
  prepared.delete(rack)
  if (!ready?.valid || ready.from !== from || ready.to !== to || ready.stocks.length !== stocks.length) return
  const same = stocks.every((stock, i) => {
    const built = ready.stocks[i]!
    return built.position === stock.position && built.a === stock.a && built.b === stock.b
      && built.source === stock.source && built.target === stock.target
  })
  return same ? ready : undefined
}

/** Mounts the hold's stocks when given them, and otherwise measures the Rack now. */
function mountStocks(rack: HTMLElement, from: number, to: number, usable?: Prepared, remeasure = false) {
  const start = inBench ? performance.now() : 0
  if (inBench) Object.assign(benchLap, { at: start, mounting: true })
  const { slides, stocks } = eligibleStocks(rack, from, to)
  const built = usable ? usable.stocks : buildStocks(rack, stocks)
  const layers: HTMLDivElement[] = []
  for (const { a, layer, outgoing } of built) {
    // The push-in keeps moving through the hold, so its scale is read now.
    const scale = a.parentElement?.style.getPropertyValue('--push')
    if (scale) outgoing.style.transform = 'scale(' + scale + ')'
    else outgoing.style.removeProperty('transform')
    rack.insertBefore(layer, slides[0]!)
    layers.push(layer)
  }
  rack.toggleAttribute('data-still-crossing', layers.length > 0)
  if (inBench) {
    lap('insert')
    benchLap.mounting = false
    const mount = ++benchSerial.mount
    const plates = layers.flatMap(layer => [...layer.querySelectorAll('img')])
    benchSpan({ step: remeasure ? 'remeasure' : 'mount', mount, batch: usable ? benchBatch.get(usable) ?? 0 : 0, from, to, images: plates.length }, start, start)
    plates.forEach(image => benchDecode(image, mount))
  }
  return () => {
    for (const layer of layers) layer.remove()
    delete rack.dataset.stillCrossing
  }
}

/**
 * During the hold before an automatic crossing, measure and build its stocks and
 * decode their images, so that the crossing's first frame only inserts them.
 * Nothing is drawn here. Any resize or slide move discards the work, and the
 * crossing then measures as it always did.
 */
export function prepareCrossing(rack: HTMLElement, from: number, to: number, delay = 1000) {
  let ready: Prepared | undefined
  let timer = 0
  const waiting = new Set<HTMLImageElement>()
  const seen = new Set<Element>()
  function discard() {
    if (ready) ready.valid = false
    if (prepared.get(rack) === ready) prepared.delete(rack)
    ready = undefined
  }
  function retry() {
    discard()
    window.clearTimeout(timer)
    timer = window.setTimeout(prepare, 0)
  }
  function prepare() {
    if (!rack.isConnected || !rack.hasAttribute('data-art-capable')) return
    const started = inBench ? performance.now() : 0
    for (const image of waiting) image.removeEventListener('load', retry)
    waiting.clear()
    // Wait for any stock still loading, as the crossing would skip it today.
    for (const image of rack.querySelectorAll<HTMLImageElement>('.rack-slide picture img')) {
      if (!image.complete) { waiting.add(image); image.addEventListener('load', retry, { once: true }) }
    }
    const { stocks } = eligibleStocks(rack, from, to)
    const width = rack.clientWidth
    ready = { from, to, width, stocks: buildStocks(rack, stocks), valid: true }
    prepared.set(rack, ready)
    const plates = ready.stocks.flatMap(stock => [...stock.layer.querySelectorAll('img')])
    const decoding = plates.map(image => image.decode())
    // A plate that fails to decode still mounts, as an undecoded one did before.
    for (const decode of decoding) decode.catch(() => {})
    if (inBench) {
      const batch = ++benchSerial.batch
      benchBatch.set(ready, batch)
      benchSpan({ step: 'prepare', batch, from, to }, started)
      void Promise.allSettled(decoding).then(results => benchSpan({ step: 'prepare-decode', batch,
        images: results.length, failed: results.filter(result => result.status === 'rejected').length }, started))
    }
  }
  // A resize or a slide that changes place moves the boxes. Every observed
  // element reports once on observe; only a later report means a change.
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    let changed = false
    for (const entry of entries) {
      if (seen.has(entry.target)) changed = true
      seen.add(entry.target)
    }
    if (changed) retry()
  })
  size?.observe(rack)
  for (const slide of rack.querySelectorAll('.rack-slide')) size?.observe(slide)
  const moves = new MutationObserver(retry)
  moves.observe(rack, { subtree: true, attributes: true, attributeFilter: ['data-position', 'data-art-capable', 'src', 'srcset'] })
  window.addEventListener('resize', retry)
  timer = window.setTimeout(prepare, delay)
  return () => {
    window.clearTimeout(timer)
    size?.disconnect()
    moves.disconnect()
    window.removeEventListener('resize', retry)
    for (const image of waiting) image.removeEventListener('load', retry)
    discard()
  }
}

export function stillCrossing(rack: HTMLElement, from: number, to: number) {
  let clear: (() => void) | undefined
  const observable = typeof ResizeObserver !== 'undefined'
  // The hold's stocks, if they still describe this crossing. Taking them reads no layout.
  const taken = rack.hasAttribute('data-art-capable') ? takePrepared(rack, from, to, eligibleStocks(rack, from, to).stocks) : undefined
  // Only an observer can confirm them at the first layout; without one the
  // crossing measures at its start, as it always did.
  let usable = observable ? taken : undefined
  // The width a later resize is judged against. With the hold's stocks it is
  // settled at the crossing's first layout, which the Rack's ResizeObserver
  // reports before that frame paints, so the start forces no layout.
  let baseline: number | undefined
  if (!usable) {
    const read = inBench ? performance.now() : 0
    baseline = rack.clientWidth
    if (inBench) benchSpan('width', read)
  }
  let confirming: Prepared | undefined
  let resized = false
  const sync = () => {
    if (!resized && rack.hasAttribute('data-art-capable')) {
      if (!clear) {
        clear = mountStocks(rack, from, to, usable)
        confirming = usable
        usable = undefined
      }
    } else {
      clear?.()
      clear = undefined
      confirming = undefined
    }
  }
  /**
   * The hold measured these stocks at its width, frame sizes and places; the
   * first layout shows whether they still hold. A frame the entries do not
   * size (no borderBoxSize) is read here. Each frame's place relative to the
   * Rack is read here too: a neighbour can move, or land on another fraction
   * of a pixel, at the same size. In the observer these reads come after
   * layout and force none.
   */
  function stillFits(ready: Prepared, width: number, entries: readonly ResizeObserverEntry[]) {
    if (width !== ready.width) return false
    const fits = ready.stocks.every(({ frame, size }) => {
      const box = entries.find(entry => entry.target === frame)?.borderBoxSize?.[0]
      const [inline, block] = box ? [Math.round(box.inlineSize), Math.round(box.blockSize)] : [frame.offsetWidth, frame.offsetHeight]
      return inline === size[0] && block === size[1]
    })
    if (!fits) return false
    const read = inBench ? performance.now() : 0
    const bounds = rack.getBoundingClientRect()
    const placed = ready.stocks.every(({ frame, place }) =>
      placeOf(frame.getBoundingClientRect(), bounds).every((value, i) => Math.abs(value - place[i]!) < .01))
    if (inBench) benchSpan('place-check', read)
    return placed
  }
  function checkWidth(entries: readonly ResizeObserverEntry[] = []) {
    const width = rack.clientWidth
    if (baseline === undefined) {
      // A resize in the same task as the start, before any observer ran, left
      // the hold's stocks stale: measure them now, before the first paint, and
      // judge later resizes against this width, as a measured start would.
      baseline = width
      if (confirming && !stillFits(confirming, width, entries) && clear) {
        clear()
        clear = mountStocks(rack, from, to, undefined, true)
      }
      confirming = undefined
      return
    }
    if (width !== baseline) {
      resized = true
      sync()
    }
  }
  const size = observable ? new ResizeObserver(entries => checkWidth(entries)) : null
  size?.observe(rack)
  // A window resize can arrive before the first observer delivery, and layout
  // can still move a frame after it at the same Rack width. While the hold's
  // stocks await that delivery, it alone confirms them.
  const onResize = () => { if (!(confirming && size)) checkWidth() }
  window.addEventListener('resize', onResize)
  sync()
  // The frames the hold measured report their size with the Rack's first layout.
  if (confirming) for (const { frame } of confirming.stocks) size?.observe(frame)
  const eligibility = new MutationObserver(sync)
  eligibility.observe(rack, {attributes:true, attributeFilter:['data-art-capable']})
  return () => {
    eligibility.disconnect()
    size?.disconnect()
    window.removeEventListener('resize', onResize)
    clear?.()
  }
}
