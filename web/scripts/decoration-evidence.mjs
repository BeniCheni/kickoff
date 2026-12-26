// Browser-only instrumentation. Neither the stepped clock nor the harsh input ships.
import assert from 'node:assert/strict'
import { decodePng } from '../../scripts/decode-png.mjs'
import { flashGate } from './flash-gate.mjs'
import { readFileSync } from 'node:fs'
// The holds as src/lib/rackRotation.ts rules them, read from its text: web may not import
// a reader module outside web/src-allowlist.mjs, and the gate should follow the source.
const rackSource = readFileSync(new URL('../../src/lib/rackRotation.ts', import.meta.url), 'utf8')
const rackConstant = name => Number(rackSource.match(new RegExp(`export const ${name} = (\\d+)`))?.[1] ?? NaN)
const FIRST_HOLD = rackConstant('FIRST_HOLD'), HOLD = rackConstant('HOLD')

export function stepClock() {
  let now=0, id=0
  const frames=new Map(), timers=new Map()
  Object.defineProperty(performance,'now',{value:()=>now})
  const events = {}, stageLocations = new WeakSet()
  const proto = WebGLRenderingContext.prototype
  const lookup = proto.getUniformLocation, upload = proto.uniform3f
  proto.getUniformLocation = function(program, name) {
    const location = lookup.call(this,program,name)
    if (location && name==='stageAge') stageLocations.add(location)
    return location
  }
  proto.uniform3f = function(location, fog, rift, drip) {
    if (location && stageLocations.has(location) && this.canvas.dataset.surface === 'rack') {
      events.firstDraw ??= now
      if (fog>0) events.fog ??= now
      if (rift>0) events.rift ??= now
      if (drip>0) events.drip ??= now
    }
    return upload.call(this,location,fog,rift,drip)
  }
  window.stageOnsets=events
  window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id}
  window.cancelAnimationFrame=key=>frames.delete(key)
  const realTimeout=window.setTimeout.bind(window), realClear=window.clearTimeout.bind(window)
  window.setTimeout=(fn,delay,...args)=>{
    // Leave framework/network timeouts real. Only the PR 6 hold deadline uses this domain.
    if(!(delay>1000 && delay<=9000 && typeof fn==='function')) return realTimeout(fn,delay,...args)
    const key=-(++id); timers.set(key,{at:now+delay,fn}); return key
  }
  window.clearTimeout=key=>{if(key<0) timers.delete(key);else realClear(key)}
  window.advancePoster=ms=>{
    now=ms
    for(const [key,t] of timers) if(t.at<=now+.0001) {timers.delete(key);t.fn()}
    const batch=[...frames]
    for(const [key,fn] of batch) if(frames.delete(key)) fn(now)
    return {pending:frames.size, now}
  }
}

function facesInClip() {
  const rack=document.querySelector('.rack-faces')
  const box=rack.getBoundingClientRect(), shapes=[]
  const left=Math.round(box.left),top=Math.round(box.top+scrollY),width=Math.round(box.width),height=Math.round(box.height)
  for(const el of rack.querySelectorAll('.rack-slide:not([data-position="outside"])')) {
    const r=el.getBoundingClientRect()
    const x=Math.max(0,Math.ceil(r.left-box.left)),y=Math.max(0,Math.ceil(r.top-box.top))
    const w=Math.min(width,Math.floor(r.right-box.left))-x,h=Math.min(height,Math.floor(r.bottom-box.top))-y
    if(w>0 && h>0) shapes.push({position:el.dataset.position,x,y,width:w,height:h,facePixels:Math.round(r.width*r.height)})
  }
  // `view` is the same box in the viewport's own coordinates, for a capture that does not scroll.
  return {clip:{x:left,y:top,width,height},view:{x:left,y:top-scrollY,width,height},shapes}
}
/** A box of a decoded capture, as RGB. It fails when the box is not wholly inside the capture. */
export function cropRgb({data,width,height},{x,y,width:w,height:h}) {
  assert.ok([x,y,w,h].every(Number.isInteger) && x>=0 && y>=0 && w>0 && h>0 && x+w<=width && y+h<=height,
    `box ${x},${y} ${w}×${h} is not inside the ${width}×${height} capture`)
  const out=new Uint8Array(w*h*3)
  for(let row=0,i=0;row<h;row++) {
    for(let p=((y+row)*width+x)*4,end=p+w*4;p<end;p+=4) {out[i++]=data[p];out[i++]=data[p+1];out[i++]=data[p+2]}
  }
  return out
}
/**
 * One stepped frame of the Rack: a plain capture of the viewport, cropped here to the Rack.
 * A clipped capture, or one beyond the viewport, makes Chrome resize the page for the length
 * of the call. The page hears a `resize` on every frame, and now and then lays out at 1 × 1
 * for a moment. The Rack drops a crossing's still stocks when a resize changes its width, so
 * such a frame can measure the capture and not the crossing (docs/v0.2.6-ideas.md, row 156).
 */
export async function rackFrame(page,view,decode=decodePng) {
  return cropRgb(decode(await page.screenshot({captureBeyondViewport:false})),view)
}
function rgbOf(buffer) {
  const {data,width,height}=decodePng(buffer)
  const out=new Uint8Array(width*height*3)
  for(let p=0,i=0;p<data.length;p+=4) {out[i++]=data[p];out[i++]=data[p+1];out[i++]=data[p+2]}
  return out
}

export async function steppedCrossings(browser, url, { count, width=390, beforeFrame, verifyTimeline=true }={}) {
  const page=await browser.newPage()
  try {
    await page.setViewport({width,height:844,deviceScaleFactor:1})
    await page.evaluateOnNewDocument(stepClock)
    // What the capture does to the page is counted: a frame must not resize it.
    await page.evaluateOnNewDocument(()=>{ window.captureResizes=0; addEventListener('resize',()=>{window.captureResizes++}) })
    await page.goto(url,{waitUntil:'networkidle0'})
    await page.waitForSelector('.rack-faces',{polling:50})
    await page.evaluate(async()=>{ await document.fonts.ready; document.querySelector('.rack-faces').scrollIntoView({block:'center'}) })
    await new Promise(resolve=>setTimeout(resolve,100))
    const step=async frame=>{
      await page.evaluate(at=>window.advancePoster(at),frame*1000/60)
      // Separate protocol tasks so React commits its sample before the photograph.
      return page.evaluate(()=>({
        crossing:document.querySelector('.rack-faces').hasAttribute('data-crossing'),
        slot:document.querySelector('[data-position="center"] .book-cover')?.dataset.slot,
        canvas:!!document.querySelector('.rack-faces canvas'),
        foil:!!document.querySelector('[data-foil]'),
        marker:document.querySelector('.rack-marker[aria-current]')?.textContent,
        markerName:document.querySelector('.rack-marker[aria-current]')?.getAttribute('aria-label'),
        date:document.querySelector('.rack-slide[data-position="center"]')?.getAttribute('data-date'),
        live:document.querySelector('.rack-faces')?.getAttribute('aria-live'),
        left:document.querySelector('.rack-slide[data-position="center"]')?.getBoundingClientRect().left,
        alpha:(()=>{
          const slide=document.querySelector('.rack-slide[data-position="center"]')
          return Number(getComputedStyle(slide).opacity)*Number(getComputedStyle(slide.querySelector('.book-scrim')).opacity)
        })(),
        lightningFlat:[...document.querySelectorAll('.rack-still-stock')].every(layer=>{
          const images=[...layer.querySelectorAll('img')]
          if (!images.some(image=>/\/fri-\d+\./.test(image.currentSrc || image.src))) return true
          return images.every(image=>['0','1'].includes(getComputedStyle(image).opacity) && getComputedStyle(image).transform==='none')
        }) && !document.querySelector('.rack-slide[data-position="center"] .book-cover:has(picture[data-photograph="fri"]) :is(canvas,[data-foil],[style*="--push"])'),
      }))
    }
    const beforeFirstFrame = await page.$eval('.rack-faces',el=>({canvas:!!el.querySelector('canvas'), foil:!!el.querySelector('[data-foil]')}))
    assert.deepEqual(beforeFirstFrame,{canvas:false,foil:false},'first paint before clock sampling')
    const markers=await page.$$eval('.rack-marker',els=>els.length)
    const needed=count??markers
    assert.ok(needed<=markers && needed>0)
    const timeline=[], results=[]
    let gate,geometry,previous,from,lead,swap
    // Frames at 60 per second: the first crossing follows the first hold, each later one a hold.
    const frameOf = ms => Math.round(ms * 60 / 1000)
    let nextCross = frameOf(FIRST_HOLD)
    for(let i=0; i<60*(12+markers*10) && results.length<needed; i++) {
      const state=await step(i)
      assert.ok(state.lightningFlat,'Friday photograph changed at frame '+i)
      if(i<=frameOf(FIRST_HOLD)+10 && (i%12===0 || !previous || state.foil!==previous.foil || state.crossing!==previous.crossing)) timeline.push({ms:i*1000/60,...state})
      if(!state.crossing && !gate && (!previous || !previous.crossing)) {
        if (!geometry || i === nextCross-1) geometry=await page.evaluate(facesInClip)
        if (i>=nextCross-1) lead=await rackFrame(page,geometry.view)
      }
      if(state.crossing && !gate) {
        gate=flashGate(geometry.clip.width,geometry.clip.height,geometry.shapes)
        from=previous?.slot
        swap={start:i,oldDate:previous.date,oldMarker:previous.markerName,left:previous.left}
        if(lead) gate.push(lead)
      }
      if(gate) {
        const elapsed=(i-swap.start)*1000/60
        if(state.crossing) {
          assert.equal(state.live,'off','automatic crossings keep the live region silent')
          assert.ok(Math.abs(state.left-swap.left)<.5,'centred title stock moved')
          if(state.markerName!==swap.oldMarker) swap.markerMs??=elapsed
          if(state.date!==swap.oldDate) {
            swap.inkMs??=elapsed
            if(state.alpha>=.999) swap.settledMs??=elapsed
          }
        }
        await beforeFrame?.(page,i)
        gate.push(await rackFrame(page,geometry.view))
        if(!state.crossing) {
          for(const [event,target] of [['markerMs',1450],['inkMs',1560],['settledMs',1670]]) {
            assert.ok(Math.abs(swap[event]-target)<=1000/60+.01,'crossing '+event+' '+swap[event]+' ms')
          }
          results.push({from,to:state.slot,swap,...gate.result()})
          gate=null; nextCross=i+frameOf(HOLD); lead=undefined; geometry=null
        }
      }
      previous=state
    }
    assert.equal(results.length,needed,'full natural passes sampled')
    const resizes=await page.evaluate(()=>window.captureResizes)
    assert.equal(resizes,0,'the capture resized the page '+resizes+' times, and a resize can drop a crossing’s stocks')
    const onsets=await page.evaluate(()=>window.stageOnsets)
    const foilStart=timeline.findIndex(state=>state.foil)
    const actual={...onsets, foil:timeline[foilStart]?.ms,
      foilEnd:timeline.slice(foilStart+1).find(state=>!state.foil)?.ms,
      crossing:timeline.find(state=>state.crossing)?.ms}
    for(const [stage,expected] of Object.entries({firstDraw:0,fog:220,rift:600,foil:1400,foilEnd:2800,drip:3200,crossing:FIRST_HOLD})) {
      if (verifyTimeline) assert.ok(Number.isFinite(actual[stage]) && Math.abs(actual[stage]-expected)<=1000/60+.001,
        'to the first crossing: '+stage+' expected '+expected+' ms, measured '+actual[stage])
    }
    return {beforeFirstFrame,timeline,onsets:actual,results}
  } finally {await page.close()}
}

// Sample the direct-manipulation path separately. The live imprint travels with
// the face. Freeze native CSS transitions at the same elapsed time as the page.
export async function steppedSwipes(browser, url, { width=390, count=5 }={}) {
  const page = await browser.newPage()
  try {
    await page.setViewport({width, height:844, deviceScaleFactor:1, hasTouch:true})
    await page.evaluateOnNewDocument(stepClock)
    await page.goto(url,{waitUntil:'networkidle0'})
    await page.$eval('.rack-faces',el=>el.scrollIntoView({block:'center'}))
    await page.evaluate(()=>document.fonts.ready)
    const geometry = await page.evaluate(facesInClip)
    const session = await page.createCDPSession()
    await session.send('Animation.enable')
    await session.send('Animation.setPlaybackRate',{playbackRate:0})
    const box = await (await page.$('.rack-faces')).boundingBox()
    const x = Math.round(box.x+box.width*.6), y = Math.round(box.y+box.height*.4)
    const reports = []
    let clock = 0
    const sample = async (gate, releaseAt) => {
      await page.evaluate(({at, release})=>{
        window.advancePoster(at)
        if (release != null) {
          for (const slide of document.querySelectorAll('.rack-slide')) {
            for (const anim of slide.getAnimations()) {
              if (anim instanceof CSSTransition) { anim.pause(); anim.currentTime=at-release }
            }
          }
        }
      },{at:clock*1000/60,release:releaseAt})
      const image=rgbOf(await page.screenshot({clip:geometry.clip,captureBeyondViewport:true}))
      gate.push(image)
      clock++
      return image
    }
    const selected = () => page.$eval('.rack-marker[aria-current]',el=>el.getAttribute('aria-label'))
    const center = () => page.$eval('.rack-slide[data-position="center"] .book-cover',el=>el.dataset.slot)
    for (let swipe=0; swipe<count; swipe++) {
      const gate=flashGate(geometry.clip.width,geometry.clip.height,geometry.shapes)
      const from=await center()
      const previousMarker=await selected()
      await sample(gate)
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      for (let i=1;i<=18;i++) {
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-7*i,y}]})
        await sample(gate)
      }
      const release=flashGate(geometry.clip.width,geometry.clip.height,geometry.shapes)
      // A fresh detector starts on the first rendered frame after touchEnd.
      // No finger-down photograph seeds its extrema, direction or window.
      const releaseAt=clock*1000/60
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      for(let i=0;i<=24;i++) await sample(release,releaseAt)
      const to=await center()
      assert.notEqual(await selected(),previousMarker,'swipe must actually select the next book')
      reports.push({from,to,...release.result(),readerMotion:{label:'Unmeasured reader motion during drag',
        frames:gate.result().frames,redPixelPairs:gate.result().redPairs}})

    }
    return reports
  } finally { await page.close() }
}

// A narrow moving stripe visits the whole face but changes at most two
// stripes between any common pair. A slow ramp changes every pixel between
// non-adjacent frames even though each adjacent change is below threshold.
function halfFaceControls() {
  const width=40,height=12,face={x:0,y:0,width,height}
  const moving=flashGate(width,height,[face]), ramp=flashGate(width,height,[face])
  for(let i=0;i<20;i++) {
    const band=new Uint8Array(width*height*3)
    for(let y=0;y<height;y++) band.fill(255,(y*width+i*2)*3,(y*width+i*2+2)*3)
    moving.push(band)
    ramp.push(new Uint8Array(width*height*3).fill(16+6*i))
  }
  const stripe=moving.result(), gradient=ramp.result()
  assert.ok(stripe.pass && stripe.maxWindowUnion===1 && stripe.maxFaceShare===.1)
  assert.ok(!gradient.pass && gradient.maxFaceShare===1 && gradient.windows[0].worstPairs[0].to>1)
  return {stripe:{pairShare:stripe.maxFaceShare,union:stripe.maxWindowUnion,pass:stripe.pass},
    ramp:{pairShare:gradient.maxFaceShare,pass:gradient.pass}}
}

export function harshControl() {
  const width=341,height=256
  const face=[{x:0,y:0,width,height}]
  const gate=flashGate(width,height,face)
  const onePixel=flashGate(width,height,face)
  for(let frame=0; frame<61;frame++) {
    const rgb=new Uint8Array(width*height*3)
    const red=Math.floor(frame/2)%2
    for(let i=0;i<rgb.length;i+=3) {rgb[i]=red?255:0;rgb[i+1]=red?0:255}
    gate.push(rgb)
    const isolated=new Uint8Array(rgb.length)
    isolated[0]=rgb[0]; isolated[1]=rgb[1]
    onePixel.push(isolated)
  }
  const isolated=onePixel.result()
  assert.ok(isolated.pass && isolated.maxRedArea===1 && isolated.redPairs>0,
    'the area rule must distinguish one saturated-red pixel from a field')
  const result=gate.result()
  assert.ok(!result.pass && result.windows.some(window=>window.thirdBound>3) && result.maxFourPairArea>=341*256/4 && result.maxRedArea===341*256 && result.maxFaceShare>.5,'harsh control must fail every threshold')
  return {...result,halfFaceControls:halfFaceControls(),
    singlePixelControl:{pass:isolated.pass,redPixelPairs:isolated.redPairs,maxRedArea:isolated.maxRedArea}}
}

function trackContexts(refuse) {
  const original=HTMLCanvasElement.prototype.getContext
  const contexts=new Set(), pending=new Set()
  const frame=window.requestAnimationFrame.bind(window), cancel=window.cancelAnimationFrame.bind(window)
  window.requestAnimationFrame=callback=>{
    const id=frame(at=>{pending.delete(id);callback(at)})
    pending.add(id)
    return id
  }
  window.cancelAnimationFrame=id=>{pending.delete(id);cancel(id)}
  let peak=0, draws=0
  const live=()=>[...contexts].filter(gl=>!gl.isContextLost()).length
  HTMLCanvasElement.prototype.getContext=function(type,...args) {
    if(type==='webgl' && refuse) return null
    const value=original.call(this,type,...args)
    if(type==='webgl' && value && !contexts.has(value)) {
      contexts.add(value)
      const draw=value.drawArrays.bind(value)
      value.drawArrays=(...args)=>{draws++;return draw(...args)}
      peak=Math.max(peak,live())
    }
    return value
  }
  window.contextReading=()=>({live:live(),peak,draws,created:contexts.size,pending:pending.size})
  window.losePoster=()=>{
    const gl=[...contexts].find(gl=>!gl.isContextLost() && gl.canvas.isConnected)
    if(!gl) throw Error('No live canvas to lose')
    gl.getExtension('WEBGL_lose_context').loseContext()
  }
}

export async function proveRegionStops(browser,origin,date) {
  const url=origin+'/?lens=poster&date='+date
  const readings={}
  for(const mode of ['control','reduced','refused','lost','scroll','visibility']) {
    const ctx=await browser.createBrowserContext(),page=await ctx.newPage()
    try {
      const errors=[]
      page.on('pageerror',error=>errors.push(String(error)))
      page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
      await page.setViewport({width:390,height:844,deviceScaleFactor:1})
      await page.evaluateOnNewDocument(trackContexts,mode==='refused')
      if(mode==='reduced')await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
      await page.goto(url,{waitUntil:'load'})
      await page.waitForSelector('.rack-faces');await page.evaluate(()=>document.fonts.ready)
      if(['lost','control','scroll','visibility'].includes(mode)) await page.waitForSelector('.rack-faces canvas',{timeout:5000})
      if(mode==='lost') {
        await page.evaluate(()=>window.losePoster())
        await page.waitForFunction(()=>!document.querySelector('.rack-faces canvas'))
        await page.waitForFunction(()=>!document.querySelector('.rack-faces [style*="--push"]'))
      } else if(mode==='control'){
        await page.click('.motion-control')
        await page.waitForFunction(()=>document.documentElement.dataset.motion==='off' && !document.querySelector('canvas'))
        await new Promise(r=>setTimeout(r,250))
        const before=await page.screenshot()
        await new Promise(r=>setTimeout(r,2000))
        assert.deepEqual(await page.screenshot(),before,'motion control holds identical frames')
      } else if(mode==='scroll'){
        for(let pass=0;pass<2;pass++){
          const height=await page.evaluate(()=>document.documentElement.scrollHeight)
          for(let top=0;top<=height+600;top+=600){
            await page.evaluate(y=>window.scrollTo(0,y),top)
            await new Promise(r=>setTimeout(r,45))
          }
          await page.evaluate(()=>window.scrollTo(0,0));await new Promise(r=>setTimeout(r,60))
        }
      } else if(mode==='visibility'){
        const foreground=await ctx.newPage()
        await foreground.bringToFront()
        await page.waitForFunction(()=>document.hidden && document.visibilityState==='hidden' && !document.querySelector('canvas'), {polling:100})

      } else await new Promise(r=>setTimeout(r,1200))
      const state=await page.evaluate(()=>window.contextReading())
      assert.ok(state.peak<=4,mode+': more than four contexts')
      if(mode==='scroll') {
        assert.ok(state.created>1 && state.draws>0,'scroll exercised live regions')
        // Move well inside a long gap between decorated regions.
        const empty=await page.evaluate(()=>{
          for(let y=0;y<document.documentElement.scrollHeight;y+=100){
            const any=[...document.querySelectorAll('.rack-faces,.part-plate,.book-shelf,.quiet-art')].some(el=>{
              const r=el.getBoundingClientRect(),top=r.top+scrollY
              return top<y+innerHeight && top+r.height>y
            })
            if(!any){scrollTo(0,y);return true}
          }
          return false
        })
        assert.ok(empty,'a viewport with no decorative region')
        await page.waitForFunction(()=>window.contextReading().live===0)
      } else if(mode==='reduced'||mode==='refused')assert.equal(state.created,0,mode)
      {
        const before=await page.evaluate(()=>window.contextReading().draws)
        await new Promise(r=>setTimeout(r,200))
        assert.equal(await page.evaluate(()=>window.contextReading().draws),before,mode+' idle')
        assert.equal(await page.evaluate(()=>window.contextReading().pending),0,mode+' shared clock stopped')
      }
      assert.deepEqual(errors,[],mode)
      readings[mode]=state
    } finally {await ctx.close()}
  }
  return readings
}

/** `dates` is the runner's choice from the snapshot, as effectWindows reads it. */
export async function proveDecorationContrast(browser,harness,measure,dates) {
  const results=[]
  for(const theme of ['dark','light']) for(const surface of ['rack','quiet','part','shelf',...(theme==='dark'?['torch']:[])]) {
    const page=await browser.newPage()
    try {
      await page.setViewport({width:390,height:844,deviceScaleFactor:1})
      await page.evaluateOnNewDocument(stepClock)
      const date=surface==='quiet'?dates.quiet:dates.rack
      await page.goto(harness+'/tests/harness/states.html?watch=frame&candidates=1&lens=poster&date='+date+'&theme='+theme,{waitUntil:'networkidle0'})
      const selector={rack:'.rack-slide[data-position="center"]',quiet:'.quiet-week',part:'.part-plate',shelf:'.book-shelf',torch:'.fixture-poster'}[surface]
      await page.$eval(selector,el=>el.scrollIntoView({block:'center'}))
      await new Promise(resolve=>setTimeout(resolve,80))
      const tick=async i=>page.evaluate(at=>window.advancePoster(at),i*1000/60)
      for(let i=0;i<=134;i++)await tick(i)
      if(surface==='torch'){
        const box=await (await page.$(selector)).boundingBox()
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
      }
      const active=await page.$eval(selector,el=>({canvas:!!el.querySelector('canvas'),foil:!!el.querySelector('[data-foil]'),torch:el.hasAttribute('data-torch')}))
      assert.ok(surface==='torch'?active.torch:active.canvas,'active contrast specimen '+surface)
      if(surface==='rack') assert.ok(active.foil,'foil at its brightest sampled ground')
      // Test the brightest possible ground behind the words of a surface that has them.
      // A white backing dominates every permitted GPU frame for these light inks.
      // For the torch, paint the computed pool-centre colour across the sample.
      const extreme=await page.addStyleTag({content:
        surface==='torch' ? '.fixture-poster[data-torch] {background-image:linear-gradient(var(--fb-torch),var(--fb-torch))!important}' :
        'canvas.poster-ornament {background:white!important} .photograph-picture img {filter:brightness(0) invert(1)}'})
      const row=await measure(page,'decoration-'+theme+'-'+surface,390,await page.screenshot({fullPage:true}),selector,true)
      // A cover and a Part's plate are photographs, with no word drawn over them or their smoke.
      const worded=!['rack','part'].includes(surface)
      assert.ok(!!row.minimums.length===worded && !row.unread.length, row.id+' unread')
      for(const sample of row.minimums)assert.ok(sample.ratio>=sample.floor,row.id+' '+JSON.stringify(sample))
      results.push({surface,theme,active,minimum:Math.min(...row.minimums.map(sample=>sample.ratio)),pairs:row.minimums})
      await extreme.dispose()
    } finally {await page.close()}
  }
  return results
}

// Measure the page-driven portion of the effects in their actual DOM stacking
// order. Unlike an area flash, a single *animated* saturated red is significant
// in these stationary regions. No drag, score update or swipe is involved.
// `dates` names two weeks of the snapshot by their Mondays: `quiet` has no match, and `rack`
// hangs the Rack at 390 px. The runner chooses both, so neither can leave the window.
// Each frame is the viewport's own capture, cropped here as the Rack's proof does it (rackFrame): a
// clipped one resized the page on every frame, and the torch it measured could go dark. The crop is
// taken once, so on every frame the element must still stand where it stood then.
export async function effectWindows(browser,harness,dates) {
  const results=[]
  const surfaces=[
    ['rack','.rack-slide[data-position="center"]',240],
    ['quiet','.quiet-art',120],
    ['part','.part-plate',90],
    ['shelf','.book-shelf',160],
    ['torch','.fixture-poster',100],
  ]
  for(const [surface,selector,duration] of surfaces) {
    const page=await browser.newPage()
    try {
      await page.setViewport({width:390,height:844,deviceScaleFactor:1})
      await page.evaluateOnNewDocument(stepClock)
      await page.evaluateOnNewDocument(()=>{ window.captureResizes=0; addEventListener('resize',()=>{window.captureResizes++}) })
      const date=surface==='quiet'?dates.quiet:dates.rack
      await page.goto(harness+'/tests/harness/states.html?watch=frame&candidates=1&lens=poster&theme=dark&date='+date,{waitUntil:'networkidle0'})
      await page.evaluate(()=>document.fonts.ready)
      await page.$eval(selector,el=>el.scrollIntoView({block:'center'}))
      await new Promise(resolve=>setTimeout(resolve,80))
      const {stood,view}=await page.$eval(selector,el=>{
        const b=el.getBoundingClientRect()
        window.captureResizes=0
        return {stood:`${b.width} × ${b.height} at ${b.x}, ${b.y}`,
          view:{x:Math.round(b.x),y:Math.round(b.y),width:Math.floor(b.width),height:Math.floor(b.height)}}
      })
      const gate=flashGate(view.width,view.height,[{position:surface,x:0,y:0,width:view.width,height:view.height}])
      const linear=Float64Array.from({length:256},(_,v)=>v<=10.31475?v/3294.6:((v/255+.055)/1.055)**2.4)
      let previous,redChanges=0,first
      let seenCanvas=false,seenFoil=false,seenGlitch=false,seenTorch=false
      for (let frame=0;frame<=duration;frame++) {
        await page.evaluate(at=>window.advancePoster(at),frame*1000/60)
        if (surface==='torch' && frame>=65) {
          const rect=await (await page.$(selector)).boundingBox()
          await page.mouse.move(rect.x+rect.width*(.15+.7*(frame-65)/35),rect.y+rect.height/2)
        }
        const {active,stands}=await page.$eval(selector,el=>{
          const b=el.getBoundingClientRect()
          return {active:[!!el.querySelector('canvas'),!!el.querySelector('[data-foil]'),!!el.querySelector('[data-glitch]'),el.hasAttribute('data-torch')],
            stands:`${b.width} × ${b.height} at ${b.x}, ${b.y}`}
        })
        assert.equal(stands,stood,`${surface}: at frame ${frame} the measured element is ${stands}, and its crop was taken at ${stood}`)
        seenCanvas ||=active[0]; seenFoil ||=active[1]; seenGlitch ||=active[2]; seenTorch ||=active[3]
        const rgb=await rackFrame(page,view)
        gate.push(rgb)
        if(previous) for(let i=0;i<rgb.length;i+=3) {
          if(rgb[i]===previous[i] && rgb[i+1]===previous[i+1] && rgb[i+2]===previous[i+2]) continue
          const saturated=(pixels)=>linear[pixels[i]]>0 && linear[pixels[i]]>=4*(linear[pixels[i+1]]+linear[pixels[i+2]])
          if(saturated(rgb)||saturated(previous)) {
            redChanges++
            first??={frame,x:(i/3)%view.width,y:Math.floor(i/3/view.width),prior:[...previous.slice(i,i+3)],next:[...rgb.slice(i,i+3)]}
          }
        }
        previous=rgb
      }
      const resizes=await page.evaluate(()=>window.captureResizes)
      assert.equal(resizes,0,surface+': the capture resized the page '+resizes+' times')
      assert.ok(surface==='torch'?seenTorch:seenCanvas,surface+' did not exercise its layer')
      if(surface==='rack') assert.ok(seenFoil)
      if(surface==='shelf') assert.ok(seenGlitch)
      results.push({surface,redChanges,first,seenCanvas,seenFoil,seenGlitch,seenTorch,...gate.result()})
    } finally {await page.close()}
  }
  return results
}
