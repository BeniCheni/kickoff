import { safeArtHeight, safeFraction } from './photographicMotion'
import { crossingArt } from './crossingArt'
import { firstSecond, type StrongEffect } from './decorativeTime'
import { benchCandidates, frames, inBench, strong } from './decorationFrames'
import { createPipeline, createWallPipeline } from './decorativeCanvas'
import { DRIFT_SPEED, markSmokeLive, markSmokeOff, parseDrift } from './drift'
import { HOLD } from './rackRotation'

const regionSelector = '.rack-faces, .gallery-wall, .part-plate, .quiet-art, .book-shelf'
const sweptCovers = new WeakSet<HTMLElement>()
const visitStills = new Set<string>()
type Ticket = ReturnType<typeof strong.request>
type Hold = { picture?: HTMLElement; elapsed: number }
type Kind = 'rack' | 'wall' | 'part' | 'quiet' | 'shelf'

function kindOf(el: Element): Kind {
  if (el.matches('.rack-faces')) return 'rack'
  if (el.matches('.gallery-wall')) return 'wall'
  if (el.matches('.part-plate')) return 'part'
  if (el.matches('.quiet-art')) return 'quiet'
  return 'shelf'
}

/** Own the overlay only. Removing it restores the original DOM and CSS cascade. */
function paintRegion(region: HTMLElement, kind: Exclude<Kind, 'wall'>, canvas: HTMLCanvasElement, pipeline: NonNullable<ReturnType<typeof createPipeline>>, candidates: boolean, hold: Hold) {
  let previous: number | undefined
  let sky = 0, nextGlitch = 0, spine = 0
  let picture: HTMLElement | null = null
  let title: HTMLElement | null = null
  let event: Ticket | undefined
  let effect: StrongEffect | undefined
  let foilDue = 1400
  let burstDue = kind === 'part'
  let warmed: Element | null = null
  const art = candidates && kind === 'rack' ? crossingArt(region) : null
  function clearInk() {
    title?.style.removeProperty('--foil-at')
    title?.removeAttribute('data-foil')
    title?.removeAttribute('data-glitch')
    picture?.style.removeProperty('--push')
  }
  function end(at: number) {
    event?.cancel(at)
    event = undefined
    effect = undefined
    clearInk()
    art?.clear()
  }
  function ask(name: StrongEffect, ms: number) {
    effect = name
    event = strong.request(name,ms)
  }
  return {
    end,
    pause() {
      previous = undefined
      hold.elapsed = 0
    },
    draw(ms: number, at: number) {
      let delta = ms - (previous ?? ms)
      previous = ms
      strong.advance(at)
      if (event?.done()) end(at)
      if (!strong.busy()) sky += delta
      let target: HTMLElement | null = region
      if (kind === 'rack') target = region.querySelector('.rack-slide[data-position="center"] .book-cover')
      const photo = target?.querySelector<HTMLElement>('.photograph-picture') ?? null
      if (photo !== picture) {
        end(at)
        picture = photo
        title = target?.querySelector('.book-title') ?? null
        if (photo !== hold.picture) {
          hold.picture = photo ?? undefined
          hold.elapsed = 0
          delta = 0
        }
        foilDue = ms + 1400
      }
      if (!target || (kind !== 'shelf' && (!photo || photo.dataset.photograph === 'fri'))) {
        canvas.remove()
        return
      }
      if (canvas.parentElement !== target) {
        canvas.className = 'poster-ornament'
        canvas.dataset.surface = kind
        target.insertBefore(canvas,photo ? photo.nextSibling : target.firstChild)
      }
      const auto = region.hasAttribute('data-crossing')
      const progress = Number(region.style.getPropertyValue('--cross-progress'))
      if (kind === 'rack') {
        // The second neighbour is normally lazy and invisible. Warm only this crop
        // once the governor has sampled a second; its first decode must not land
        // inside the next crossing's last 240 ms.
        if (!auto && ms >= 1000 && warmed !== target) {
          warmed = target
          const slides = [...region.querySelectorAll('.rack-slide')]
          const centre = slides.indexOf(target.parentElement!)
          const next = slides[(centre+2)%slides.length]?.querySelector('img')
          if (next && (!next.complete || !next.naturalWidth)) next.loading = 'eager'
        }
        if (auto) hold.elapsed = 0
        else if (!region.hasAttribute('data-dragging')) hold.elapsed += delta
        if (!event) {
          if (region.closest('.poster-rack')?.parentElement?.querySelector('.book-growth')) ask('opening',220)
          else if (region.hasAttribute('data-dragging')) ask('swipe',180)
          else if (photo && !sweptCovers.has(photo) && ms >= foilDue && !auto) { foilDue = Infinity; ask('foil',1400) }
        }
        if (!auto && photo && safeFraction(photo.dataset.photograph) === 1) {
          photo.style.setProperty('--push', String(1 + .05*Math.min(1,hold.elapsed/HOLD)))
        }
      } else if (kind === 'part' && burstDue) {
        burstDue = false
        ask('burst',1100)
      } else if (kind === 'shelf' && !event && ms >= nextGlitch) {
        const titles = region.querySelectorAll<HTMLElement>('.spine-title')
        title = titles[spine++ % titles.length] ?? null
        nextGlitch = ms + 12625
        if (title) ask('glitch',625)
      }
      strong.advance(at)
      const phase = event?.progress(at)
      if (effect === 'foil' && phase !== undefined && title && photo) {
        sweptCovers.add(photo)
        title.dataset.foil = ''
        title.style.setProperty('--foil-at',(phase*200-50)+'%')
      }
      if (effect === 'glitch' && phase !== undefined && title) title.dataset.glitch = phase < .5 ? 'left' : 'right'
      // Stop above the scrim. Caption and all data remain in their original paint order.
      let height = target.clientHeight, skyHeight = height, bleedTop = height
      if (kind === 'rack') {
        const block = target.querySelector<HTMLElement>('.book-title-block')
        if (block) {
          skyHeight = Math.max(1,block.offsetTop-20)
          if (title) bleedTop = block.offsetTop+title.offsetHeight
        }
      } else if (kind === 'shelf') height = 8
      const image = photo?.querySelector('img')
      if (image) {
        const protectedHeight = height - safeArtHeight(image,target.clientWidth,height)
        canvas.style.clipPath = protectedHeight > 0 ? 'inset(0 0 ' + protectedHeight + 'px)' : ''
      }
      if (auto) art?.paint(target,skyHeight,progress)
      else if (region.hasAttribute('data-art-crossing')) art?.clear()
      canvas.style.height = height+'px'
      pipeline.draw(target.clientWidth,height,{ rack:0, part:1, quiet:2, shelf:3 }[kind], ms,sky,
        effect === 'burst' ? phase ?? -1 : -1, auto ? progress : effect === 'swipe' || effect === 'opening' ? phase ?? -1 : -1,skyHeight,bleedTop)
    },
  }
}

const px = (value: string) => Number.parseFloat(value) || 0

/**
 * The gallery wall's layer and the two properties the stylesheet reads from it: the
 * photograph's push-in and the title's throb. They share this playhead, so the governor that
 * stills the canvas stills them too, and a wall whose WebGL is refused is the photograph and
 * the scrim. The canvas sits under the books: fire and smoke are never over type.
 *
 * A phone wall (G7-3) keeps the smoke, the rift and the crossing's dissolve, and has no rim
 * fire, no push-in and no throb: the cover there is 304 px wide, and the fire's tongues and a
 * moving photograph would crowd it.
 */
function paintWall(region: HTMLElement, canvas: HTMLCanvasElement, pipeline: NonNullable<ReturnType<typeof createWallPipeline>>) {
  let previous: number | undefined
  let drift = 0
  // 1 on every wall but Friday's. Its photograph holds lightning, and nothing moves over it
  // or with it, on the wall as on the Rack (ruling 2 of 10 Dec).
  let calm = 1
  function clear() {
    region.style.removeProperty('--wall-push')
    region.style.removeProperty('--wall-throb')
  }
  return {
    end: clear,
    pause() { previous = undefined },
    draw(ms: number) {
      const delta = ms - (previous ?? ms)
      previous = ms
      // The Drift's choice, read each frame: a change of pace never jumps the smoke.
      drift += delta/1000 * DRIFT_SPEED[parseDrift(document.documentElement.dataset.drift) ?? 'roll']
      const book = region.querySelector<HTMLElement>('.wall-book[data-position="center"]')
      if (!book) { canvas.remove(); clear(); return }
      if (canvas.parentElement !== region) {
        canvas.className = 'wall-layer'
        region.insertBefore(canvas,region.querySelector('.wall-book'))
      }
      const friday = !!region.querySelector('.wall-photograph[data-showing] picture[data-photograph="wall-fri"]')
      const crossing = region.hasAttribute('data-crossing') ? Number(region.style.getPropertyValue('--cross-progress')) : -1
      // A wall at rest on Friday is still from its first frame, however it got there. Only a
      // dissolve into Friday fades the layer out, over 600 ms; leaving it fades the layer in.
      calm = friday && crossing < 0 ? 0 : Math.min(1,Math.max(0,calm + (friday ? -1 : 1)*delta/600))
      const t = ms/1000
      const phone = region.dataset.size === 'phone'
      if (phone) clear()
      else {
        // wall-run.glsl's push: out and back over 48 s, from the rest frame.
        region.style.setProperty('--wall-push',(1 + .05*.5*(1-Math.cos(2*Math.PI*t/48))).toFixed(5))
        // rift.glsl's pulse, which the title's glow keeps time with.
        region.style.setProperty('--wall-throb',(calm*(.35+.65*(.5+.5*Math.sin(t*.9))**3)).toFixed(3))
      }
      // The hang is the geometry's own inline box, so no layout is read in a frame. A phone
      // wall's height is the stylesheet's (75 svh, held between 486 and 498 px), so there it is
      // read from the wall, as the Rack's painter reads its own.
      pipeline.draw(px(region.style.width) || region.clientWidth,px(region.style.height) || region.clientHeight,{
        time: t, drift, lit: calm*Math.min(1,Math.max(0,(ms-220)/900)), flare: crossing < 0 ? 0 : Math.sin(Math.PI*crossing), fire: phone ? 0 : 1,
        centre: { left: px(book.style.left), top: px(book.style.top), width: px(book.style.width), height: px(book.style.height) },
      })
    },
  }
}

// Lifetimes follow DOM regions, including a newly opened book or a changed week.
// The scheduler drops queued work when its owner leaves the viewport.
export function startPoster(root: HTMLElement, makePipeline = createPipeline, stills = visitStills, candidates = benchCandidates, makeWall = createWallPipeline) {
  if (!window.IntersectionObserver) return () => {}
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const regions = new Map<HTMLElement,{ visible: boolean; kind: Kind; stop?: () => void; redraw?: () => void; elapsed: number; hold: Hold }>()
  let disposed = false
  let tested = false
  let torch: HTMLElement | null = null
  function clearTorch() {
    torch?.style.removeProperty('--torch-x')
    torch?.style.removeProperty('--torch-y')
    torch?.removeAttribute('data-torch')
    torch = null
  }
  function pointer(event: PointerEvent) {
    clearTorch()
    if (event.pointerType !== 'mouse' || document.documentElement.dataset.theme !== 'dark') return
    const row = event.target instanceof Element ? event.target.closest<HTMLElement>('.fixture-poster') : null
    if (!row || !root.hasAttribute('data-torch-ready') || document.hidden || media.matches) return
    const box = row.getBoundingClientRect()
    torch = row
    row.dataset.torch = ''
    row.style.setProperty('--torch-x',event.clientX-box.left+'px')
    row.style.setProperty('--torch-y',event.clientY-box.top+'px')
  }
  function staticCrossing(rack: HTMLElement) {
    if (!rack.hasAttribute('data-crossing')) return false
    if (!candidates) return true
    const slides = rack.querySelectorAll('.rack-slide')
    const photo = (key: string) => {
      const index = Number(rack.style.getPropertyValue(key))
      return slides[index]?.querySelector<HTMLElement>('picture')?.dataset.photograph
    }
    const from = photo('--cross-from'), to = photo('--cross-to')
    // Keep rich crossings on the private bench only for qualified pairs. The
    // Sun-to-Mon candidate exceeded the half-face mark during development.
    return !((from === 'closed' && to === 'closed') || (from === 'sat' && to === 'sun'))
  }
  function reconcile() {
    if (disposed) return
    // Every still is added just before a reconcile. A refused or lost WebGL, or the wall's
    // own governor, keeps the smoke off for the visit, and The Drift says so.
    if (stills.has('all') || stills.has('wall')) markSmokeOff(document.documentElement)
    const enabled = !document.hidden && !media.matches && document.documentElement.dataset.motion === 'on'
    for (const [node,state] of regions) {
      if (state.kind === 'rack') node.toggleAttribute('data-art-capable',
        enabled && state.visible && tested && !stills.has('all') && !stills.has('rack'))
      const friday = state.kind === 'rack' && !!node.querySelector('.rack-slide[data-position="center"] picture[data-photograph="fri"]')
      if (friday || !enabled || !state.visible || stills.has(state.kind) || stills.has('all')) state.stop?.()
    }
    root.toggleAttribute('data-torch-ready',enabled && tested && !stills.has('all') && !stills.has('part'))
    if (!enabled) { clearTorch(); return }
    let live = [...regions.values()].filter(state => state.stop).length
    for (const [region,state] of regions) {
      if (state.kind !== 'wall' && staticCrossing(region)) continue
      if (!candidates && (state.kind === 'part' || state.kind === 'shelf')) continue
      if (!state.visible || state.stop || live >= 4 || stills.has('all') || stills.has(state.kind)) continue
      // No layout box or eligible photograph, no context. Friday includes its midweek reuse.
      if (state.kind === 'rack' && !region.querySelector('.rack-slide[data-position="center"] picture:not([data-photograph="fri"])')) continue
      if (state.kind === 'wall' && !region.querySelector('.wall-photograph picture')) continue
      if ((state.kind === 'part' || state.kind === 'quiet') && !region.querySelector('picture')) continue
      if (state.kind === 'shelf' && !region.querySelector('.spine-title')) continue
      const canvas = document.createElement('canvas')
      canvas.setAttribute('aria-hidden','true')
      const wall = state.kind === 'wall' ? makeWall(canvas) : null
      const pipeline = state.kind === 'wall' ? wall : makePipeline(canvas)
      if (!pipeline) { stills.add('all'); reconcile(); return }
      // The wall's layer exists: the smoke can move, and The Drift may be used.
      if (state.kind === 'wall') markSmokeLive(document.documentElement)
      live++
      const measure = firstSecond()
      // Bench build only: one name per governor, so the bench can say what lifted a still.
      const governor = inBench ? state.kind + '-' + performance.now() : ''
      let decided = false
      const painter = state.kind === 'wall' ? paintWall(region,canvas,wall!)
        : paintRegion(region,state.kind,canvas,pipeline as NonNullable<ReturnType<typeof createPipeline>>,candidates,state.hold)
      const offset = state.elapsed
      const failed = () => {
        stills.add('all')
        reconcile()
      }
      canvas.addEventListener('webglcontextlost',failed)
      function draw(at: number) {
        const start = inBench ? performance.now() : 0
        // Retain the last Rack texture during a flat-stock crossing. The CSS
        // fades it with the outgoing stock; its playhead resumes on the next hold.
        if (state.kind === 'rack' && staticCrossing(region)) painter.pause()
        else painter.draw(state.elapsed,at)
        // Inline, not benchSpan: this lazy chunk's import would keep the helper in the main one.
        if (inBench && state.kind === 'rack') performance.measure('kickoff-bench-span', { start, detail: 'rack-draw' })
      }
      state.redraw = () => draw(performance.now())
      const unsubscribe = frames.subscribe((elapsed,at) => {
        // The governor's samples through its first second, as the bench reads them back.
        if (inBench && !decided) {
          performance.mark('kickoff-bench-governor', { startTime: at, detail: governor })
          decided = elapsed >= 1000
        }
        if (measure(at) === 'still') { stills.add(state.kind); reconcile(); return }
        if (!tested && elapsed >= 1000) {
          tested = true
          if (state.kind === 'rack') region.setAttribute('data-art-capable','')
          root.toggleAttribute('data-torch-ready',!stills.has('part'))
        }
        state.elapsed = offset + elapsed
        draw(at)
      })
      state.stop = () => {
        state.stop = undefined
        state.redraw = undefined
        unsubscribe()
        painter.end(performance.now())
        canvas.removeEventListener('webglcontextlost',failed)
        canvas.remove()
        pipeline.release()
        clearTorch()
      }
    }
  }
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = regions.get(entry.target as HTMLElement)
      if (state) state.visible = entry.isIntersecting
    }
    reconcile()
  })
  function discover() {
    for (const [el,state] of regions) if (!root.contains(el)) {
      state.stop?.(); io.unobserve(el); regions.delete(el)
    }
    for (const el of root.querySelectorAll<HTMLElement>(regionSelector)) {
      if (regions.has(el)) continue
      regions.set(el,{visible:false,kind:kindOf(el),elapsed:0,hold:{elapsed:0}})
      io.observe(el)
    }
    reconcile()
  }
  const observer = new MutationObserver(records => {
    const start = inBench ? performance.now() : 0
    // React swaps the marker and live title together. Move the photographic
    // plates in the same paint, even when the shared frame sampled first.
    for (const record of records) if (record.type === 'attributes') {
      const rack = (record.target as HTMLElement).closest<HTMLElement>('.rack-faces, .gallery-wall')
      if (rack) regions.get(rack)?.redraw?.()
    }
    if (records.some(record => record.type === 'attributes' || [...record.addedNodes,...record.removedNodes]
      .some(node => node instanceof Element && (node.matches(regionSelector+', picture') || node.querySelector(regionSelector+', picture'))))) discover()
    if (inBench) performance.measure('kickoff-bench-span', { start, detail: 'scene-observer' })
  })
  discover()
  observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-position','data-crossing']})
  document.addEventListener('visibilitychange',reconcile)
  media.addEventListener('change',reconcile)
  root.addEventListener('pointermove',pointer)
  root.addEventListener('pointerleave',clearTorch)
  return () => {
    disposed = true
    root.removeAttribute('data-torch-ready')
    clearTorch()
    observer.disconnect(); io.disconnect()
    for (const [region,state] of regions) { region.removeAttribute('data-art-capable'); state.stop?.() }
    root.removeEventListener('pointermove',pointer)
    root.removeEventListener('pointerleave',clearTorch)
    document.removeEventListener('visibilitychange',reconcile)
    media.removeEventListener('change',reconcile)
  }
}
