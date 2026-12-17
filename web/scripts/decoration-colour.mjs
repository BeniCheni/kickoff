// The Scope ruling concerns the added light itself as well as the area gate
// on the final page. Decode both shipped formats; CSS can interpolate or zoom
// any of their source pixels. G+B >= R in sRGB is a conservative convex bound
// inside the non-saturated-red range, preserved under colour/opacity blending.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import sharp from 'sharp'
import { safeFraction } from '../../src/lib/photographicMotion.ts'

export async function inspectArtColours() {
  const directory = new URL('../../public/photographs/',import.meta.url)
  const crops = []
  for (const file of readdirSync(directory).filter(name => /\.(avif|webp)$/.test(name))) {
    const name = file.replace(/-\d+\.(avif|webp)$/, '')
    const fraction = safeFraction(name)
    if (!fraction) {
      // Art with no moving rows has no pixel to certify: read its height and leave it undecoded.
      const {height} = await sharp(new URL(file,directory).pathname).metadata()
      crops.push({file, movingRows:0, height, outside:0})
      continue
    }
    const {data,info} = await sharp(new URL(file,directory).pathname).toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
    const rows = Math.ceil(info.height * fraction)
    let outside = 0
    for (let p=0; p<rows*info.width; p++) {
      const offset = p*info.channels
      if (data[offset] > data[offset+1]+data[offset+2]) outside++
    }
    assert.equal(outside,0,file+' has uncertified colour inside the moving photograph')
    crops.push({file, movingRows:rows, height:info.height, outside})
  }
  assert.equal(safeFraction('fri'),0)
  return crops
}

export async function inspectEffectColours(browser,harness) {
  const page = await browser.newPage()
  try {
    await page.goto(harness+'/tests/harness/bench.html',{waitUntil:'networkidle0'})
    return await page.evaluate(async()=>{
      const {createPipeline} = await import('/src/lib/decorativeCanvas.ts')
      // Isolate one production contribution at a time, without substituting
      // a colour. A stale expression fails the test rather than sampling black.
      const terms = {
        fog:'fog * (.5 + .23*cloud)', rift:'.13*rift*', drip:'wet*.5',
        burst:'fleck*.24*', pool:'.30*(1.-phase)', smoulder:'smoulder*.18',
        fire:'.14*flare', vapour:'vapour*(.035', smoke:'flare*vapour*.08', burn:'coal*.24',
      }
      const proto = WebGLRenderingContext.prototype
      const original = proto.shaderSource
      const rows = []
      try {
        for (const active of Object.keys(terms)) {
          proto.shaderSource = function(shader,source) {
            if (source.includes('float bead(')) {
              for (const [effect,term] of Object.entries(terms)) {
                if (!source.includes(term)) throw Error('Missing shader contribution '+effect)
                if (effect !== active) source=source.replace(term,'0.*'+term)
              }
            }
            return original.call(this,shader,source)
          }
          const canvas=document.createElement('canvas')
          const pipeline=createPipeline(canvas)
          if (!pipeline) throw Error('WebGL proof requires a pipeline')
          const gl=canvas.getContext('webgl')
          const width=176,height=128
          const pixels=new Uint8Array((width/2)*(height/2)*4)
          const kind=active==='pool'?3:active==='burst'?1:0
          let visible=0, red=0, seconds=0, maxAlpha=0
          // Sample each period and the entire opening/crossing envelope. Time
          // here is injected, independent of capture throughput or CPU load.
          const duration={rift:53, fog:8,drip:27,burst:1.1,pool:6,smoulder:4,fire:1.8,vapour:20,smoke:1.8,burn:1.8}[active]
          for(let frame=0;frame<=Math.ceil(duration*60);frame++) {
            seconds=frame/60
            const crossing=['fire','burn','smoke'].includes(active)?Math.min(1,seconds/1.8):-1
            const at=seconds+(crossing>=0?4:0)
            pipeline.draw(width,height,kind,at*1000,at*1000,active==='burst'?Math.min(1,seconds/1.1):-1,crossing,86,96)
            gl.readPixels(0,0,width/2,height/2,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
            for(let p=0;p<pixels.length;p+=4) {
              if (!pixels[p+3]) continue
              visible++
              maxAlpha=Math.max(maxAlpha,pixels[p+3])
              if(pixels[p]>pixels[p+1]+pixels[p+2]) red++
            }
          }
          pipeline.release()
          if(!visible || red) throw Error(active+' visible samples '+visible+', outside colour bound '+red)
          rows.push({effect:active,seconds,visible,red,maxAlpha})
        }
      } finally { proto.shaderSource=original }
      return rows
    })
  } finally {await page.close()}
}
