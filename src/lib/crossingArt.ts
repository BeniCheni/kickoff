import { safeFraction } from './photographicMotion'

// Reuse the two decoded crops the Rack already displays. Only the photographic
// sky is duplicated; its neighbouring caption and live data never enter this plate.
export function crossingArt(region: HTMLElement) {
  const plate = document.createElement('div')
  plate.className = 'crossing-art'
  plate.setAttribute('aria-hidden','true')
  const outgoing = document.createElement('img')
  const incoming = document.createElement('img')
  outgoing.alt = incoming.alt = ''
  plate.append(outgoing,incoming)
  const neighbours = ([-1,1] as const).map(offset => {
    const layer = plate.cloneNode(true) as HTMLElement
    layer.className = 'crossing-neighbour'
    return { offset,layer, old:layer.children[0] as HTMLImageElement, next:layer.children[1] as HTMLImageElement }
  })
  let previous = ''
  function clear() {
    plate.remove()
    for (const neighbour of neighbours) neighbour.layer.remove()
    delete region.dataset.artCrossing
    previous = ''
  }
  return {
    clear,
    paint(target: HTMLElement, safeHeight: number, progress: number) {
      const slides = region.querySelectorAll('.rack-slide')
      const source = (name: string) => {
        const slide = slides[Number(region.style.getPropertyValue(name))]
        const pic = slide?.querySelector<HTMLElement>('picture')
        return safeFraction(pic?.dataset.photograph) === 1 ? pic?.querySelector('img') : null
      }
      const from = source('--cross-from'), to = source('--cross-to')
      if (!from?.complete || !from.naturalWidth || !to?.complete || !to.naturalWidth) { clear(); return }
      const pair = from.currentSrc+' '+to.currentSrc
      if (previous !== pair) {
        outgoing.src = from.currentSrc
        incoming.src = to.currentSrc
        previous = pair
      }
      for (const {offset,layer,old,next} of neighbours) {
        const sourceAt = (key: string) => {
          const i = Number(region.style.getPropertyValue(key))
          return slides[(i+offset+slides.length)%slides.length]?.querySelector<HTMLImageElement>('picture img')
        }
        const a=sourceAt('--cross-from'), b=sourceAt('--cross-to')
        const face=region.querySelector('.rack-slide[data-position="'+(offset<0?'left':'right')+'"] picture')
        if (!face || !a?.naturalWidth || !b?.naturalWidth || safeFraction(a.parentElement?.dataset.photograph)!==1 || safeFraction(b.parentElement?.dataset.photograph)!==1) { layer.remove(); continue }
        if (old.src!==a.currentSrc) old.src=a.currentSrc
        if (next.src!==b.currentSrc) next.src=b.currentSrc
        if (face.nextSibling!==layer) face.after(layer)
        next.style.opacity=String(progress)
      }
      const original = target.querySelector('picture')
      if (original?.nextSibling !== plate) original?.after(plate)
      region.dataset.artCrossing = ''
      plate.style.clipPath = 'inset(0 0 '+Math.max(0,target.clientHeight-safeHeight)+'px)'
      const t = progress*1.8
      const ramp = (start: number, end: number) => Math.min(1,Math.max(0,(t-start)/(end-start)))
      outgoing.style.opacity = String(1-ramp(.25,1.75))
      incoming.style.opacity = String(ramp(.95,1.60))
      // The middle 70 ms hold the same pose. All displacement settles by .67 s.
      const pose = t >= .45 && t < .52 ? .45 : t
      const shake = t < .17 || t >= .67 ? 0 : Math.sin(24*pose) * Math.sin(Math.PI*(pose-.17)/.5)
      outgoing.style.transform = 'scale(1.05) translateX('+shake.toFixed(2)+'px)'
    },
  }
}
