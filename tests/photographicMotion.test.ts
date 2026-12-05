import { expect, it } from 'vitest'

it('certifies every moving source row in the committed AVIF and WebP crops', async () => {
  // The verifier uses sharp directly. Import at runtime as its module also
  // exports browser probes outside the node test project's TypeScript graph.
  const { inspectArtColours } = await import(new URL('../web/scripts/decoration-colour.mjs', import.meta.url).href)
  const fractions: Record<string, number> = {
    closed: 1, sat: 1, sun: 1, mon: 1, 'quiet-short': 1,
    europa: .36, 'first-night': .36, register: .55, part: .12,
  }
  const crops = await inspectArtColours()
  expect(crops).toHaveLength(112)
  for (const { file, movingRows, height } of crops) {
    const name = file.replace(/-\d+\.(avif|webp)$/, '')
    expect(movingRows, file).toBe(Math.ceil(height * (fractions[name] ?? 0)))
  }
})
