import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { wallFragment } from '../src/lib/wallShader'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

it('a crossing has no shake and no hit-stop (G7-1)', () => {
  const art = source('../src/lib/crossingArt.ts')
  expect(art).not.toMatch(/translateX|Math\.sin|\bpose\b/)
  // The outgoing plate keeps the push it rested at, and nothing else.
  expect(art).toContain("outgoing.style.transform = 'scale(1.05)'")
})

it('the wall layer uploads no photograph, type or fixture value', () => {
  expect(wallFragment).not.toMatch(/sampler2D|texture2D/)
  const uniforms = [...wallFragment.matchAll(/uniform \w+ ([^;]+);/g)].flatMap(match => match[1]!.split(',').map(name => name.trim()))
  expect(uniforms.sort()).toEqual(['centre', 'drift', 'fire', 'flare', 'lit', 'scale', 'size', 'time'])
})

it('keeps fog-drift.glsl\'s pace: 0.03 × speed × layer height ÷ 2.2, with no per-frame grain', () => {
  const smoke = wallFragment.slice(wallFragment.indexOf('vec4 smoke'), wallFragment.indexOf('vec4 rift'))
  expect(smoke).toContain('float H = .52*size.y;')
  expect(smoke).toContain('vec2 p = px/H*2.2;')
  expect(smoke).toContain('float t = drift*.03;')
  // The Pen source adds hash(gl_FragCoord + fract(u_time)) grain: a per-frame flicker over the
  // whole layer. The port leaves it out, and no noise in the port is seeded by the frame.
  expect(wallFragment).not.toMatch(/fract\(time\)/)
})

it('the fire is drawn round the centre book and never where the book is', () => {
  const fire = wallFragment.slice(wallFragment.indexOf('vec4 rimFire'), wallFragment.indexOf('void main'))
  expect(fire).toContain('if (px.x > left && px.x < right && px.y > centre.y) f = 0.;')
  // A phone wall draws none of it (G7-3).
  expect(wallFragment).toContain('f = fire > .5 ? rimFire(px) : vec4(0.);')
})

it('the design record keeps each ported Pen source', () => {
  const readme = source('../docs/design/shaders/gallery/README.md')
  for (const file of ['fog-drift.glsl', 'fog-drift-edge.glsl', 'rift.glsl', 'rim-fire.glsl', 'wall-run.glsl']) {
    expect(readme).toContain(file)
    expect(source('../docs/design/shaders/gallery/' + file).length).toBeGreaterThan(1000)
  }
})
