import { useState } from 'react'
import { photographUrl, type PhotographFiles } from '../lib/photographs'

export function Photograph({ files, caption, priority = false, onError }: {
  files: PhotographFiles; caption: string; priority?: boolean; onError?: () => void
}) {
  const [failed, setFailed] = useState<string>()
  if (failed === files.name) return null
  const fallback = files.sources[files.sources.length - 1]!
  return <>
    <picture className="photograph-picture" data-photograph={files.name}>
      {files.sources.map(source => (['avif', 'webp'] as const).map(format => <source key={format + source.media}
        type={'image/' + format} media={source.media} sizes={source.sizes}
        srcSet={source.widths.map(width => photographUrl(files, width, format) + ' ' + width + 'w').join(', ')} />))}
      <img src={photographUrl(files, fallback.widths[0]!, 'webp')}
        srcSet={fallback.widths.map(width => photographUrl(files, width, 'webp') + ' ' + width + 'w').join(', ')}
        sizes={fallback.sizes} width={files.width} height={files.height} alt=""
        fetchPriority={priority ? 'high' : undefined} loading={priority ? 'eager' : 'lazy'} decoding={priority ? undefined : 'async'}
        onError={() => { setFailed(files.name); onError?.() }} />
    </picture>
    <small className="photograph-caption" data-photograph-scrim>{caption}</small>
  </>
}
