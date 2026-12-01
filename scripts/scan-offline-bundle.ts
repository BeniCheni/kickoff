import { readFileSync } from 'node:fs'

/** Literals assembled so this file is not itself a secret or a Next import. */
const MARKERS = [
  'next' + '/',
  '__NEXT',
  'drizzle',
  'postgres' + '://',
  'studio' + '/',
  '@kickoff/catalog',
  'DATABASE_URL',
  'FAL_KEY',
  'STUDIO_ENV_FILE',
  'STUDIO_LIVE',
  'STUDIO_DATA_DIR',
  'STUDIO_MEDIA_DIR',
  'STUDIO_NOW',
  'STUDIO_STUB',
  'STUDIO_STORAGE_FAIL',
  'iframe_api',
  'youtube-nocookie',
  'data-moments-youtube-api',
  'data-moments-player-slot',
  'player-lost',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]

const DECORATIVE_MARKERS = [
  '<canvas', '"canvas"', "'canvas'", '`canvas`',
  'getcontext("webgl', "getcontext('webgl", 'getcontext(`webgl',
  'webglcontextlost', 'webgl_lose_context', 'gl_fragcolor', 'gl_position',
  'poster-ornament', 'rack-still-stock', 'data-art-capable', 'data-foil',
]
export function decorativeBundleViolations(html: string): string[] {
  const lower = html.toLowerCase()
  return DECORATIVE_MARKERS.filter(marker => lower.includes(marker))
}

const PHOTOGRAPH_MARKERS = ['data:image/avif', 'data:image/webp', 'photographs/']

export function photographBundleViolations(html: string): string[] {
  const lower = html.toLowerCase()
  return PHOTOGRAPH_MARKERS.filter(marker => lower.includes(marker))
}

export function offlineBundleViolations(html: string): string[] {
  return [...MARKERS.filter(marker => html.includes(marker)), ...photographBundleViolations(html), ...decorativeBundleViolations(html)]
}

const isCli = process.argv[1]?.endsWith('scan-offline-bundle.ts')
if (isCli) {
  const single = process.argv[2] === '--single'
  const file = single ? (process.argv[3] ?? 'dist-single/index.html') : (process.argv[2] ?? 'dist-offline/index.html')
  const html = readFileSync(file, 'utf8')
  const hits = single ? [...photographBundleViolations(html), ...decorativeBundleViolations(html)] : offlineBundleViolations(html)
  const label = single ? 'Single-file bundle' : 'Offline bundle'
  if (hits.length) {
    console.error(`${label} scan failed (${file}): ${hits.join(', ')}`)
    process.exit(1)
  }
  console.log(`${label} scan passed: ${file}`)
}
