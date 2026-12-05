// Measured on RGB captures, including the live type and the PR 6 transition.
// WCAG 2.3.1, Understanding SC 2.3.1, general flash and red flash thresholds.
const linear = Float64Array.from({length:256},(_,n)=>n<=10.31475 ? n/3294.6 : ((n/255+.055)/1.055)**2.4)

// Sliding the window by one pixel covers rectangle origins that straddle a tile boundary.
function largestArea(mask,width,height) {
  const w=Math.min(width,341), h=Math.min(height,256)
  const columns=new Uint32Array(width)
  let pixels=0, left=0, top=0
  for(let y=0;y<height;y++) {
    let sum=0
    for(let x=0;x<width;x++) {
      columns[x]+=mask[y*width+x]-(y>=h?mask[(y-h)*width+x]:0)
      sum+=columns[x]-(x>=w?columns[x-w]:0)
      if(y>=h-1 && x>=w-1 && sum>pixels) {pixels=sum; left=x-w+1; top=y-h+1}
    }
  }
  return {pixels,left,top}
}

// Both images use the same screen coordinates. Every pixel in one face uses
// the same two frame indices, including at the exposed edge of a neighbour.
function changedShare(before, after, stride, face) {
  let changed = 0
  for (let y=face.y; y<face.y+face.height; y++) {
    const first=y*stride+face.x
    for (let p=first; p<first+face.width; p++)
      if (Math.abs(before[p]-after[p])>=.1) changed++
  }
  return changed/(face.width*face.height)
}

export function flashGate(width,height,faces) {
  const n=width*height
  const high=new Float32Array(n),low=new Float32Array(n),dir=new Int8Array(n),unpaired=new Uint8Array(n)
  const lastHue=new Float32Array(n*2), lastRed=new Uint8Array(n),redDirection=new Int8Array(n)
  const firstRed=[], windows=[], brightHistory=[], pairHistory=[]
  const rollingPairs=new Uint8Array(n), redHistory=[], redWindow=new Uint8Array(n)
  const recentPairs=new Uint8Array(n), frameBounds=[]
  const quarterField=341*256/4
  let maxRedArea=0, maxFourPairArea=0
  let commonPairs=[]
  let maxWindowUnion=0
  let areaPass=true
  let frame=0, pass=true, redPairs=0, maxPairs=0, maxFaceShare=0
  return {
    push(rgb) {
      if(rgb.length!==3*n) throw Error('Flash gate requires one RGB triple per pixel')
      const light=new Float32Array(n),pairs=new Uint8Array(n), redMask=new Uint8Array(n)
      for(let p=0;p<n;p++) {
        const r=linear[rgb[p*3]],g=linear[rgb[p*3+1]],b=linear[rgb[p*3+2]]
        const y=.2126*r+.7152*g+.0722*b
        light[p]=y
        if(!frame) high[p]=low[p]=y
        low[p]=Math.min(low[p],y); high[p]=Math.max(high[p],y)
        let next=0
        if(dir[p]<=0 && y-low[p]>=.1 && low[p]<.8) next=1
        else if(dir[p]>=0 && high[p]-y>=.1 && y<.8) next=-1
        if(next) {
          if(unpaired[p]) { pairs[p]=1; unpaired[p]=0 } else unpaired[p]=1
          dir[p]=next; high[p]=low[p]=y
        }
        // Separate hue transitions from luminance. Use the last significant hue,
        // not just the previous frame: a ramp can cross the threshold gradually.
        const X=.4124564*r+.3575761*g+.1804375*b
        const Z=.0193339*r+.119192*g+.9503041*b
        const d=X+15*y+3*Z
        const u=d?4*X/d:0,v=d?9*y/d:0
        const red=r+g+b>0 && r/(r+g+b)>=.8
        if(!frame || (u-lastHue[2*p])**2+(v-lastHue[2*p+1])**2>.04) {
          if(frame && (red||lastRed[p])) {
            const transition=red?1:-1
            if(redDirection[p]===-transition) {redMask[p]=1; redPairs++; if(firstRed.length<12) firstRed.push({frame,x:p%width,y:Math.floor(p/width),rgb:[rgb[3*p],rgb[3*p+1],rgb[3*p+2]]}); redDirection[p]=0}
            else redDirection[p]=transition
          }
          lastHue[2*p]=u; lastHue[2*p+1]=v; lastRed[p]=Number(red)
        }
      }
      // At 60 Hz the greatest separation strictly below a third of a second
      // is 19 frames. Compute each pair once and retain it across overlapping windows.
      if (brightHistory.length===20) brightHistory.shift()
      const firstIndex=frame-brightHistory.length
      commonPairs=commonPairs.filter(pair=>pair.from>=firstIndex)
      for(let j=0;j<brightHistory.length;j++) {
        const before=brightHistory[j]
        commonPairs.push({from:firstIndex+j,to:frame,shares:faces.map(face=>changedShare(before,light,width,face))})
      }
      brightHistory.push(light)
      pairHistory.push(pairs)
      const expired=pairHistory.length>60?pairHistory.shift():null
      redHistory.push(redMask)
      const redExpired=redHistory.length>20?redHistory.shift():null
      const redUnion=new Uint8Array(n)
      let hasRed=false
      const older20=pairHistory.length>20?pairHistory[pairHistory.length-21]:null
      const frequent=new Uint8Array(n)
      let hasFour=false
      for(let p=0;p<n;p++) {
        redWindow[p]+=redMask[p]-(redExpired?.[p]??0)
        if(redWindow[p]) {redUnion[p]=1;hasRed=true}
        recentPairs[p]+=pairs[p]-(older20?.[p]??0)
        rollingPairs[p]+=pairs[p]-(expired?.[p]??0)
        if(rollingPairs[p]>=4) {frequent[p]=1;hasFour=true}
        maxPairs=Math.max(maxPairs,rollingPairs[p])
      }
      // One full-field completion in one frame counts once. Bound asynchronous
      // completions by both spatial coverage and the number of distinct times.
      frameBounds.push(Math.min(1,largestArea(pairs,width,height).pixels/quarterField))
      if(frameBounds.length>60) frameBounds.shift()
      if(brightHistory.length===20) {
        const unionShares=faces.map(face=>{
          let changed=0
          for(let y=face.y;y<face.y+face.height;y++) for(let x=face.x;x<face.x+face.width;x++) {
            const p=y*width+x
            let min=light[p],max=min
            for(const prior of brightHistory) { min=Math.min(min,prior[p]); max=Math.max(max,prior[p]) }
            if(max-min>=.1) changed++
          }
          return changed/(face.width*face.height)
        })
        const worstPairs=faces.map((face,i)=>{
          let worst={from:frame-19,to:frame-18,share:0}
          for(const pair of commonPairs) {
            if(pair.shares[i]>worst.share) worst={from:pair.from,to:pair.to,share:pair.shares[i]}
          }
          return worst
        })
        maxFaceShare=Math.max(maxFaceShare,...worstPairs.map(pair=>pair.share))
        maxWindowUnion=Math.max(maxWindowUnion,...unionShares)
        const area=hasFour?largestArea(frequent,width,height):{pixels:0,left:0,top:0}
        // Count all completions as well as repeated pixels: four different
        // quarter-field groups can flash in the same rectangle in one second.
        const total=largestArea(rollingPairs,width,height)
        const bound=(area,span)=>Math.floor(Math.min(area.pixels/quarterField,
          frameBounds.slice(-span).reduce((sum,value)=>sum+value,0))+1e-9)
        const upperBound=bound(total,60)
        const thirdArea=largestArea(recentPairs,width,height)
        const thirdBound=bound(thirdArea,20)
        const redArea=hasRed?largestArea(redUnion,width,height):{pixels:0,left:0,top:0}
        maxRedArea=Math.max(maxRedArea,redArea.pixels)
        maxFourPairArea=Math.max(maxFourPairArea,area.pixels)
        if(upperBound>3 || thirdBound>3 || area.pixels>=quarterField || redArea.pixels>=quarterField) areaPass=false
        if(!areaPass || worstPairs.some(pair=>pair.share>.5)) pass=false
        windows.push({from:frame-19,to:frame,worstPairs,unionShares,fourPairArea:area,highestArea:total,pairUpperBound:upperBound,thirdArea,thirdBound,redArea,redPairs})
      }
      frame++
    },
    result() {return {pass:pass && frame>=20,areaPass:areaPass && frame>=20,maxRedArea,maxFourPairArea,frames:frame,maxPairs,maxFaceShare,maxWindowUnion,redPairs,firstRed,faces,windows}}
  }
}

// Public figures contain only sample indices, geometry and photometric counts.
// The full runner receipt also records the fixture and browser state privately.
export function flashWindowsCsv(steps) {
  const rows=[['build','scenario','width','case','window_first','window_last','face',
    'common_pair_first','common_pair_last','common_pair_share','per_window_union_evidence',
    'general_20_frame_bound','general_60_frame_bound','red_area_pixels','red_area_x','red_area_y',
    'unmeasured_drag_red_pixel_pairs']]
  function append(build,scenario,width,ordinal,result) {
    for (const window of result.windows) window.worstPairs.forEach((pair,i)=>{
      rows.push([build,scenario,width,ordinal,window.from,window.to,result.faces[i].position??'field',
        pair.from,pair.to,pair.share.toFixed(6),window.unionShares[i].toFixed(6),window.thirdBound,
        window.pairUpperBound,window.redArea.pixels,window.redArea.left,window.redArea.top,
        result.readerMotion?.redPixelPairs??''])
    })
  }
  for(const [build,runs] of Object.entries(steps.swipeFlash))
    runs.forEach((run,i)=>append(build,'release',390,i+1,run))
  for(const run of steps.flash)
    run.results.forEach((row,i)=>append('head','automatic',run.width,i+1,row))
  for(const run of steps.effectWindows) append('harness',run.surface,390,1,run)
  append('synthetic','harsh',341,1,steps.harshFlash)
  return rows.map(row=>row.join(',')).join('\n')+'\n'
}
