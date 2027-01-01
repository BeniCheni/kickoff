import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Browse to Apply (Living Editions, step 3): the sum in src/shell.css that nothing in jsdom can lay out.
// What a browser makes of it is measured in the pull request.
const css = readFileSync('src/shell.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const rule = (selector: string) => {
  const found = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].filter(([, name]) => name!.trim() === selector).map(([, , body]) => body!)
  if (!found.length) throw new Error('no rule ' + selector)
  return found.join(' ')
}

it('gives the picture all the height its scene is fitted to, with the red edge outside it', () => {
  const frame = rule(':where([data-editions]) .edition-frame'), edge = frame.match(/border-bottom: (\d+)px solid/)![1]
  // The height is the room less the edge, and it is the height of the picture and not of the picture and the edge.
  expect(frame).toContain(`--h: min(100cqh - ${edge}px, 104.5cqw)`)
  expect(frame).toMatch(/[; ]height: var\(--h\)/)
  expect(frame).toContain('box-sizing: content-box')
  expect(rule(':where([data-editions]) .edition-picture')).toContain('inset: 0')
})
