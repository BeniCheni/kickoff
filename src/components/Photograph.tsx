import { useCallback, useEffect, useRef, useState } from 'react'
import { photographUrl, type PhotographFiles } from '../lib/photographs'

export function Photograph({ files, caption, priority = false, onError, className = 'photograph-picture' }: {
  files: PhotographFiles; caption?: string; priority?: boolean; onError?: () => void; className?: string
}) {
  const [failed, setFailed] = useState<string>()
  const imageRef = useRef<HTMLImageElement>(null)
  const fail = useCallback(() => {
    setFailed(files.name)
    onError?.()
  }, [files.name, onError])

  useEffect(() => {
    // A server-rendered image can fail before React attaches its error handler.
    const image = imageRef.current
    if (image?.complete && image.naturalWidth === 0) fail()
  }, [fail])

  if (failed === files.name) return null
  const fallback = files.sources[files.sources.length - 1]!
  return <>
    <picture key={files.name} className={className} data-photograph={files.name}>
      {files.sources.map(source => (['avif', 'webp'] as const).map(format => <source key={format + source.media}
        type={'image/' + format} media={source.media} sizes={source.sizes}
        srcSet={source.widths.map(width => photographUrl(files, width, format) + ' ' + width + 'w').join(', ')} />))}
      <img ref={imageRef} src={photographUrl(files, fallback.widths[0]!, 'webp')}
        srcSet={fallback.widths.map(width => photographUrl(files, width, 'webp') + ' ' + width + 'w').join(', ')}
        sizes={fallback.sizes} width={files.width} height={files.height} alt=""
        fetchPriority={priority ? 'high' : undefined} loading={priority ? 'eager' : 'lazy'} decoding={priority ? undefined : 'async'}
        onError={fail} />
    </picture>
    {caption && <small className="photograph-caption" data-photograph-scrim>{caption}</small>}
  </>
}
