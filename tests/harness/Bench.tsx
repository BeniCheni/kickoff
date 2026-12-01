import { useEffect, useRef, useState } from 'react'
import { startPoster } from '../../src/lib/posterScene'
import { edgeFixture } from '../fixtures/edgeFixtures'
import { PosterRack } from '../../src/components/PosterRack'
import type { MatchdayBook } from '../../src/lib/lensSelectors'
import { FixturesPage } from '../../src/components/FixturesPage'
import { FRAME_BUDGET_MS, frameStats } from '../../src/lib/decorativeTime'
import { inBench } from '../../src/lib/decorationFrames'
import { decorationResult } from './benchScene'
import { useMotionController } from '../../src/lib/useMotionController'
import { clockSnapshotAt } from '../../src/lib/clock'
import { ClockContext } from '../../src/lib/useNow'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { addDays, startOfWeek } from '../../src/lib/time'

const choices = ['Hold','Automatic','Swipes','Scroll','Shelf'] as const
const pathQuery = { 'layer-off': '&layerOff=1', shipping: '', candidates: '&candidates=1' }
type BenchPath = keyof typeof pathQuery
type Scenario = typeof choices[number]
const params = new URLSearchParams(location.search)
// Five occupied days guarantee at least five natural crossings before the PR 6 pass ends.
const day = [...BY_DATE.keys()].sort().find(date => {
  const start = startOfWeek(date)
  return Array.from({length:7},(_,i)=>BY_DATE.has(addDays(start,i))).filter(Boolean).length >= 5
}) ?? META.window.from
const snapshot = clockSnapshotAt(Date.parse(day+'T12:00:00Z'))
const clock = { subscribe: () => () => {}, getSnapshot: () => snapshot, getServerSnapshot: () => snapshot, subscriberCount: () => 0 }

export function BenchFrame() {
  const { motion, toggle } = useMotionController()
  return <div data-watch-frame="" data-measure="poster" data-ground="pulp"><ClockContext.Provider value={clock}>
    <FixturesPage today={day} lens="poster" motion={motion} toggleMotion={toggle} />
  </ClockContext.Provider></div>
}

function measure(frame: Window, scenario: Scenario, path: BenchPath, report: (value: object) => void) {
  const doc = frame.document
  const rack = doc.querySelector<HTMLElement>('.rack-faces')!
  const shelf = doc.querySelector<HTMLElement>('.book-shelf')!
  const plates = [...doc.querySelectorAll<HTMLElement>('.part-plate')]
  const surface = scenario === 'Shelf' ? shelf : rack
  surface.scrollIntoView({ block:'center' })
  if (scenario === 'Hold') doc.querySelector<HTMLButtonElement>('.rack-stop')!.focus({ preventScroll:true })
  const startScroll = frame.scrollY
  const endScroll = plates[1] ? startScroll+plates[1].getBoundingClientRect().top : startScroll
  if (scenario === 'Scroll' && endScroll <= startScroll) throw Error('Bench requires two part openers')
  let id = 0, previous = 0, start = 0, current: number[] = [], priorMarker = '', swiping = false
  let settling = 0, wasAuto = false, live = 0, seen = false
  let crossingStart = 0, framesBeforeLift = 0, crossingTicks: number[] = [], lastCrossingEnd = 0
  const crossingObserver = new MutationObserver(() => {
    if (rack.hasAttribute('data-crossing')) crossingStart = frame.performance.now()
  })
  if (scenario === 'Automatic') crossingObserver.observe(rack, { attributes: true, attributeFilter: ['data-crossing'] })
  let samplesWithCanvas = 0, samplesTaken = 0
  let coverDecoded = false
  let firstDecodedCover: number | undefined
  const firstImage = rack.querySelector<HTMLImageElement>('.rack-slide[data-position="center"] picture img')
  if (firstImage) void firstImage.decode().then(()=>{coverDecoded=true}).catch(()=>{})
  let interrupted = false
  function checkVisibility() { interrupted ||= doc.hidden }
  doc.addEventListener('visibilitychange',checkVisibility)
  const crossings: ReturnType<typeof crossingResult>[] = []
  const frames: number[] = [], dragFrames: number[] = []
  // Every pointer-down interval in the frame, for the governor's report.
  const pointers: [number, number][] = []
  function pressed(event: PointerEvent) { pointers.push([event.timeStamp, Infinity]) }
  function released(event: PointerEvent) { const open = pointers.filter(([, up]) => up === Infinity).at(-1); if (open) open[1] = event.timeStamp }
  const canvasSelector = 'canvas.poster-ornament'
  function marker() { return doc.querySelector('.rack-marker[aria-current]')?.getAttribute('aria-label') ?? '' }
  function down() { if (!swiping && !settling) { priorMarker = marker(); swiping = true; current = [] } }
  function up(event: PointerEvent) {
    if (!swiping) return
    swiping = false
    settling = 220
    crossingStart = event.timeStamp
    framesBeforeLift = current.length
  }
  // Frames over 33.4 ms, newest first, ending at `end`. Collecting a normal
  // frame costs exactly the same push as it did at the first sitting.
  function longOf(samples: number[], end: number, over33: number, fromLift: number) {
    const longFrames = []
    for (let i = samples.length - 1; i >= 0 && longFrames.length < over33; i--) {
      const durationMs = samples[i]!
      if (durationMs > 33.4 && frameStats([durationMs]).over33) {
        longFrames.push({ frameIndex: i + 1, fromStartMs: Number((end - crossingStart).toFixed(3)),
          durationMs: Number(durationMs.toFixed(3)),
          ...(scenario === 'Swipes' && { frameFromLift: i + 1 + fromLift }) })
      }
      end -= durationMs
    }
    return longFrames.reverse()
  }
  function crossingResult(end: number) {
    if (scenario !== 'Swipes') {
      const stats = frameStats(current)
      return { ...stats, longFrames: longOf(current, end, stats.over33, 0), ...(scenario === 'Automatic' && { firstFrame: firstFrame() }) }
    }
    // Beni's Scope ruling (29 Nov): a swipe is judged from lift until the Rack
    // settles, as the flash gate does. The reader's drag is reported, unjudged.
    const drag = current.slice(0, framesBeforeLift), released = current.slice(framesBeforeLift)
    const stats = frameStats(released), dragStats = frameStats(drag)
    const lifted = end - released.reduce((sum, ms) => sum + ms, 0)
    return { ...stats, longFrames: longOf(released, end, stats.over33, 0),
      beforeLift: { ...dragStats, longFrames: longOf(drag, lifted, dragStats.over33, -framesBeforeLift) } }
  }
  // Bench build only: what ran from the last resting frame to the end of the
  // frame that committed the crossing, from the spans the Rack and scene record
  // under /tests/harness/. The commit usually lands in frame 1; on a slow
  // machine it can land in frame 2's callbacks.
  // The hold before this crossing built and decoded its stocks: how long that
  // took on the main thread, and whether every image decoded before the start.
  function holdPreparation(rested: number) {
    const spans = frame.performance.getEntriesByName('kickoff-bench-span', 'measure')
      .filter(entry => entry.startTime >= lastCrossingEnd && entry.startTime < rested)
    const builds = spans.filter(entry => (entry as PerformanceMeasure).detail === 'prepare')
    const decoded = spans.filter(entry => (entry as PerformanceMeasure).detail === 'prepare-decode').at(-1)
    return { holdPrepareMs: Number(builds.reduce((sum, entry) => sum + entry.duration, 0).toFixed(3)),
      holdPrepares: builds.length,
      decodedBeforeStart: decoded ? decoded.startTime + decoded.duration <= crossingStart : null }
  }
  function firstFrame() {
    const ticks = crossingTicks
    let at = 0
    while (at + 2 < ticks.length && ticks[at + 1]! <= crossingStart) at++
    const firstFrameStart = ticks[at]!, firstFrameEnd = ticks[at + 1]!
    const spans = frame.performance.getEntriesByName('kickoff-bench-span', 'measure')
      .filter(entry => entry.startTime >= ticks[0]! && entry.startTime < firstFrameEnd)
    const total = (step: string) => Number(spans.filter(entry => (entry as PerformanceMeasure).detail === step)
      .reduce((sum, entry) => sum + entry.duration, 0).toFixed(3))
    // A plate's decode is asked two frames after it is inserted, so it starts after this frame.
    const decodes = frame.performance.getEntriesByName('kickoff-bench-span', 'measure')
      .filter(entry => (entry as PerformanceMeasure).detail === 'decode' && entry.startTime >= ticks[0]! && entry.startTime < ticks[0]! + 500)
      .map(entry => entry.duration)
    return { frameIndex: at + 1, frameMs: Number((firstFrameEnd - firstFrameStart).toFixed(3)),
      committedAtMs: Number((crossingStart - firstFrameStart).toFixed(3)),
      renderMs: total('render'), widthReadMs: total('width'), mountLayoutMs: total('mount-layout'),
      mountInsertMs: total('mount-insert'), ticketMs: total('ticket'), rackDrawMs: total('rack-draw'),
      sceneObserverMs: total('scene-observer'), preparedStocks: spans.some(entry => (entry as PerformanceMeasure).detail === 'prepared'),
      ...holdPreparation(ticks[0]!), stockImages: decodes.length,
      // From a decode() asked after the first paint that carried the plates: 0 means decoded by then.
      decodeWaitMs: decodes.length ? Number(Math.max(...decodes).toFixed(3)) : null }
  }
  function finish() {
    const stats = frameStats(frames)
    const meetsTiming = crossings.length ? crossings.every(row=>row.over33===0 && row.overBudget<=3) : stats.p95<=FRAME_BUDGET_MS
    const resources = frame.performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const transferred = (path: string) => resources.filter(entry => new URL(entry.name).pathname.includes(path))
      .reduce((sum,entry) => sum + entry.transferSize,0)
    report({ scenario, path, ...stats, ...(scenario === 'Swipes' && { beforeLift: frameStats(dragFrames) }), crossings, pass:!interrupted && meetsTiming,
      ...decorationResult(frame.performance, start, seen, pointers),
      interrupted, sampledDecoration:seen, samplesWithCanvas,samplesTaken, liveCanvasesAtEnd:live,
      firstSampleAfterCoverDecodeMs:firstDecodedCover, imageTransferBytes:transferred('/photographs/'), fontTransferBytes:transferred('/fonts/'),
      device:navigator.platform, browser:navigator.userAgent, lowPowerMode:'Read from Settings' })
  }
  function tick(at: number) {
    const delta = previous ? at-previous : 0
    previous = at
    if (!start) start = at
    const elapsed = at-start
    live = doc.querySelectorAll(canvasSelector).length
    seen ||= live > 0
    samplesTaken++
    if (live) samplesWithCanvas++
    if (firstDecodedCover === undefined && coverDecoded) firstDecodedCover = at
    if (scenario === 'Automatic') {
      const auto = rack.hasAttribute('data-crossing')
      if (auto && !wasAuto) crossingTicks = [at - delta]
      if (auto) crossingTicks.push(at)
      if ((auto || wasAuto) && delta) current.push(delta)
      if (wasAuto && !auto) { crossings.push(crossingResult(at)); frames.push(...current); current = []; lastCrossingEnd = at }
      wasAuto = auto
    } else if (scenario === 'Swipes') {
      if (swiping || settling>0) current.push(delta)
      if (settling>0 && (settling -= delta) <= 0) {
        settling=0
        if (marker() !== priorMarker) { crossings.push(crossingResult(at)); frames.push(...current.slice(framesBeforeLift)); dragFrames.push(...current.slice(0, framesBeforeLift)) }
      }
    } else {
      if (delta) frames.push(delta)
      if (scenario === 'Scroll') frame.scrollTo(0,startScroll+(endScroll-startScroll)*Math.min(1,elapsed/6000))
    }
    if (crossings.length===5 || (scenario==='Hold' && elapsed>=30000) || (scenario==='Scroll' && elapsed>=6000) || (scenario==='Shelf' && elapsed>=15000)) { finish(); return }
    if (elapsed>95000 && scenario==='Automatic') {
      report({scenario,path,error:'Five automatic crossings did not complete',crossings,
        ...decorationResult(frame.performance, start, seen, pointers)})
      return
    }
    id = frame.requestAnimationFrame(tick)
  }
  rack.addEventListener('pointerdown',down); rack.addEventListener('pointerup',up); rack.addEventListener('pointercancel',up)
  doc.addEventListener('pointerdown',pressed,true); doc.addEventListener('pointerup',released,true); doc.addEventListener('pointercancel',released,true)
  id = frame.requestAnimationFrame(tick)
  return () => {
    crossingObserver.disconnect()
    doc.removeEventListener('visibilitychange',checkVisibility)
    frame.cancelAnimationFrame(id)
    rack.removeEventListener('pointerdown',down); rack.removeEventListener('pointerup',up); rack.removeEventListener('pointercancel',up)
    doc.removeEventListener('pointerdown',pressed,true); doc.removeEventListener('pointerup',released,true); doc.removeEventListener('pointercancel',released,true)
  }
}

export function Bench() {
  const [path,setPath] = useState<BenchPath>('shipping')
  const [run,setRun] = useState<{scenario:Scenario; path:BenchPath; serial:number}>()
  const [result,setResult] = useState<object>()
  const iframe = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    if (!run) return
    const frame = iframe.current!.contentWindow!
    let stop: (()=>void) | undefined
    const poll = window.setInterval(()=>{
      if (!frame.document.querySelector('.rack-faces') || document.hidden) return
      window.clearInterval(poll)
      if (frame.document.documentElement.dataset.motion !== 'on') { setResult({path:run.path,scenario:run.scenario,error:'Enable motion for the bench'}); return }
      stop = measure(frame,run.scenario,run.path,setResult)
    },30)
    return () => { window.clearInterval(poll); stop?.() }
  },[run])
  return <main><h1>Poster frame bench</h1>
    <p>Choose a run. For Swipes, swipe the centre cover five times and allow each to settle. Keep this tab visible.</p>
    <label>Path <select value={path} onChange={event=>{
      setPath(event.target.value as BenchPath)
      setRun(undefined)
      setResult(undefined)
    }}>
      {inBench && <option value="layer-off">Layer off</option>}
      <option value="shipping">Shipping</option>
      <option value="candidates">Candidates</option>
    </select></label>
    {choices.map(s=><button key={s} type="button" style={{minHeight:44,marginRight:5}} onClick={()=>{setResult(undefined);setRun({scenario:s,path,serial:performance.now()})}}>{s}</button>)}
    {result && <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(result,null,2)}</pre>}
    {run && <iframe ref={iframe} key={run.serial} title="Poster under measurement" src={'?bench=frame'+pathQuery[run.path]+'&lens=poster&theme='+ (params.get('theme')??'light')+'&date='+day} style={{display:'block',width:'100%',height:'75vh',border:0}}/>}
  </main>
}

// Fixed face order exercises all shipped photo identities even when every match
// in the pinned snapshot week is settled. Only this harness composes these books.
export function FlashRack() {
  const root = useRef<HTMLDivElement>(null)
  const { motion, toggle } = useMotionController()
  useEffect(()=>{
    if(motion!=='on' || !root.current) return
    return startPoster(root.current)
  },[motion])
  const slots: MatchdayBook['slot'][] = ['sat','sun','mon','firstNight','europa','fri','midweek']
  const books = slots.map((slot,i)=>({date:addDays(day,i),slot,closed:false,shown:[edgeFixture({})]}))
  return <div ref={root} data-watch-frame=""><PosterRack books={books} resting={day} now={snapshot.nowUtcIso} motion={motion} toggleMotion={toggle}/></div>
}
