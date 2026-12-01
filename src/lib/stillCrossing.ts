import { safeArtHeight } from './photographicMotion'

// Keep both stocks independent of PR 6's sequential ink fade. The existing
// Rack clock supplies opacity. No extra clock, animation or texture is needed.
function mountStocks(rack: HTMLElement, from: number, to: number) {
  const slides = [...rack.querySelectorAll<HTMLElement>('.rack-slide')]
  const layers: HTMLDivElement[] = []
  const bounds = rack.getBoundingClientRect()
  for (const [offset, position] of [[-1, 'left'], [0, 'center'], [1, 'right']] as const) {
    const stock = (center: number) => slides[(center + offset + slides.length) % slides.length]?.querySelector('picture img')
    const a = stock(from)
    const b = stock(to)
    const frame = rack.querySelector<HTMLElement>('.rack-slide[data-position="' + position + '"]')
    if (!(a instanceof HTMLImageElement) || !(b instanceof HTMLImageElement) || !frame) continue
    if (!a.naturalWidth || !b.naturalWidth) continue

    const layer = document.createElement('div')
    layer.className = 'rack-still-stock'
    layer.setAttribute('aria-hidden', 'true')
    const rect = frame.getBoundingClientRect()
    const width = frame.offsetWidth
    const height = frame.offsetHeight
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
    const scale = a.parentElement?.style.getPropertyValue('--push')
    if (scale) outgoing.style.transform = 'scale(' + scale + ')'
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
    rack.insertBefore(layer, slides[0]!)
    layers.push(layer)
  }
  rack.toggleAttribute('data-still-crossing', layers.length > 0)
  return () => {
    for (const layer of layers) layer.remove()
    delete rack.dataset.stillCrossing
  }
}

export function stillCrossing(rack: HTMLElement, from: number, to: number) {
  let clear: (() => void) | undefined
  const initialWidth = rack.clientWidth
  let resized = false
  const sync = () => {
    if (!resized && rack.hasAttribute('data-art-capable')) clear ??= mountStocks(rack, from, to)
    else {
      clear?.()
      clear = undefined
    }
  }
  function checkWidth() {
    if (rack.clientWidth !== initialWidth) {
      resized = true
      sync()
    }
  }
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(checkWidth)
  size?.observe(rack)
  window.addEventListener('resize', checkWidth)
  sync()
  const eligibility = new MutationObserver(sync)
  eligibility.observe(rack, {attributes:true, attributeFilter:['data-art-capable']})
  return () => {
    eligibility.disconnect()
    size?.disconnect()
    window.removeEventListener('resize', checkWidth)
    clear?.()
  }
}
