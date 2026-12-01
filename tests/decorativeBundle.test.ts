import { expect, it } from 'vitest'
import { decorativeBundleViolations } from '../scripts/scan-offline-bundle'

it.each([
  ['<canvas aria-hidden>', '<canvas'],
  ['createElement("canvas")', '"canvas"'],
  ["createElement('canvas')", "'canvas'"],
  ['createElement(`canvas`)', '`canvas`'],
  ['n.getContext("webgl")', 'getcontext("webgl'],
  ["n.getContext('webgl')", "getcontext('webgl"],
  ['n.getContext(`webgl`)', 'getcontext(`webgl'],
  ['onwebglcontextlost', 'webglcontextlost'],
  ['ext("WEBGL_lose_context")', 'webgl_lose_context'],
  ['gl_FragColor=vec4(0.)', 'gl_fragcolor'],
  ['gl_Position=position', 'gl_position'],
  ['.poster-ornament{', 'poster-ornament'],
  ['.rack-still-stock img{', 'rack-still-stock'],
  ['[data-art-capable] .book-cover', 'data-art-capable'],
  ['[data-foil] .book-title', 'data-foil'],
])('detects the disk leak in %s', (fixture, marker) => {
  expect(decorativeBundleViolations(fixture)).toEqual([marker])
})
