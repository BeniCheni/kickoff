import { useCallback, useEffect, useRef, useState } from 'react'
import { photographUrl, type PhotographFiles } from '../lib/photographs'

/** The picture and nothing else: no words go on a photograph (Beni, 20 Dec 2026), so there is
 *  no caption to pass. The page's foot says the photographs are generated.
 *  `onReady` is told once the picture has loaded and decoded, so a caller can keep another
 *  photograph on screen until this one can be shown without a blank. */
export function Photograph({ files, priority = false, onError, onReady, className = 'photograph-picture' }: {
  files: PhotographFiles; priority?: boolean; onError?: () => void; onReady?: () => void; className?: string
}) {
  const [failed, setFailed] = useState<string>()
  const imageRef = useRef<HTMLImageElement>(null)
  const fail = useCallback(() => {
    setFailed(files.name)
    onError?.()
  }, [files.name, onError])

  const ready = useCallback(() => {
    const image = imageRef.current
    if (!image || !onReady) return
    const shown = () => { if (imageRef.current === image) onReady() }
    if (typeof image.decode !== 'function') { shown(); return }
    // decode() can reject when the browser picks another source mid-way; a loaded image is
    // still a decoded one by then.
    image.decode().then(shown, () => { if (image.complete && image.naturalWidth > 0) shown() })
  }, [onReady])

  useEffect(() => {
    // A server-rendered or cached image can finish before React attaches its handlers.
    const image = imageRef.current
    if (image?.complete && image.naturalWidth === 0) fail()
    else if (image?.complete) ready()
  }, [fail, ready])

  if (failed === files.name) return null
  const fallback = files.sources[files.sources.length - 1]!
  return (
    <picture key={files.name} className={className} data-photograph={files.name}>
      {files.sources.map(source => (['avif', 'webp'] as const).map(format => <source key={format + source.media}
        type={'image/' + format} media={source.media} sizes={source.sizes}
        srcSet={source.widths.map(width => photographUrl(files, width, format) + ' ' + width + 'w').join(', ')} />))}
      <img ref={imageRef} src={photographUrl(files, fallback.widths[0]!, 'webp')}
        srcSet={fallback.widths.map(width => photographUrl(files, width, 'webp') + ' ' + width + 'w').join(', ')}
        sizes={fallback.sizes} width={files.width} height={files.height} alt=""
        fetchPriority={priority ? 'high' : undefined} loading={priority ? 'eager' : 'lazy'} decoding={priority ? undefined : 'async'}
        onError={fail} onLoad={ready} />
    </picture>
  )
}
