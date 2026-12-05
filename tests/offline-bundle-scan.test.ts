import { describe, expect, it } from 'vitest'
import { offlineBundleViolations, photographBundleViolations } from '../scripts/scan-offline-bundle'

describe('offline bundle scan', () => {
  it('passes a Fixtures page and fails each forbidden marker', () => {
    expect(offlineBundleViolations('<html>Offline snapshot Fixtures Table</html>')).toEqual([])
    for (const marker of ['next/', 'drizzle', ['postgres', '://'].join(''), 'studio/', '@kickoff/catalog', 'DATABASE_URL', 'iframe_api', 'player-lost', 'fonts.googleapis.com', 'fonts.gstatic.com']) {
      expect(offlineBundleViolations(`<html>${marker}</html>`).length).toBeGreaterThan(0)
    }
  })
})

describe('photographs in bundled HTML', () => {
  it.each([
    ['data:image/avif', '<img src="data:image/avif;base64,AA==">'],
    ['data:image/webp', '<img src="DATA:IMAGE/WEBP;base64,AA==">'],
    ['photographs/', '<source srcset="./photographs/fri-390.avif 390w">'],
  ])('rejects %s in both bundled modes', (marker, html) => {
    expect(offlineBundleViolations(html)).toContain(marker)
    expect(photographBundleViolations(html)).toContain(marker)
  })

  it('allows the full reader’s Moments code in the photograph-only scan', () => {
    expect(photographBundleViolations('<html>Moments iframe_api player-lost</html>')).toEqual([])
  })
})
