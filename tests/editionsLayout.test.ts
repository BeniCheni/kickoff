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

it('keeps the phone’s leaf, strip and ticket to the screen where the page is wider than it', () => {
  const phone = ".opened-book[data-editions][data-layout='phone']", past = 'max(0px, 100% - 100vw)'
  expect(rule(phone + ' .edition-leaf')).toContain(`margin-right: ${past}`)
  expect(rule(phone + ' .edition-strip')).toContain(`padding-right: calc(var(--strip-side) + ${past})`)
  expect(rule(phone + ' .book-pass')).toContain(`padding-inline: var(--pass-side) calc(var(--pass-side) + ${past})`)
})
