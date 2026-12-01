// Lowest safe fraction across every AVIF/WebP rendition. The evidence runner
// decodes the original crops and checks the bound for each pixel. Friday has
// zero motion regardless of its colours. Unknown art also stays still.
export function safeFraction(name: string | undefined) {
  switch (name) {
    case 'closed':
    case 'sat':
    case 'sun':
    case 'mon':
    case 'quiet-short':
      return 1
    case 'europa':
    case 'first-night':
      return .36
    case 'register':
      return .55
    case 'part':
      return .12
    default:
      return 0
  }
}

/** Project a source row through object-fit: cover, allowing a two-pixel filter margin. */
export function safeArtHeight(image: HTMLImageElement, width: number, height: number) {
  const name = image.parentElement?.dataset.photograph
  const fraction = safeFraction(name)
  if (fraction === 1) return height
  if (!fraction || !image.naturalHeight || !image.naturalWidth) return 0
  const scaled = image.naturalHeight * Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const crop = (scaled - height) * (name === 'part' ? .25 : .5)
  return Math.max(0, Math.min(height, Math.floor(fraction * scaled - crop - 2)))
}
