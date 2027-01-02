import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const voices = [
  ['--bg', '--fb-pulp'],
  ['--surface', '--fb-typescript'],
  ['--surface-alt', '--fb-pulp'],
  ['--media', '--fb-pulp'],
  ['--text', '--fb-pulp-ink'],
  ['--text-secondary', '--fb-pulp-muted'],
  ['--text-muted', '--fb-pulp-muted'],
  ['--border', '--fb-rule'],
  ['--border-strong', '--fb-rule-strong'],
  ['--pitch', '--fb-pitch'],
  ['--pitch-deep', '--fb-pitch'],
  ['--floodlight', '--fb-amber'],
  ['--floodlight-strong', '--fb-amber'],
  ['--floodlight-bg', '--fb-pulp'],
  ['--accent', '--fb-alarm'],
  ['--accent-strong', '--fb-alarm'],
  ['--accent-lead', '--fb-pitch'],
  ['--accent-lead-strong', '--fb-pitch'],
  ['--lens-accent', '--fb-pitch'],
  ['--on-accent-lead', '--fb-on-pitch'],
] as const

/** The block that holds the mapping. In the Vite sheet it is shared with the empty route. */
function voicesBlock(file: string, selector: string) {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8')
  const start = css.indexOf(`${selector} {`)
  expect(start, `${file} has no ${selector} block`).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

const sheets = [
  ['../src/index.css', '.moments-gallery, .moments-voices'],
  ['../web/app/moments/gallery.css', '.moments-gallery'],
] as const

/** The gallery's own rule: the first block whose whole selector is .moments-gallery, at
 *  the start of a line. A selector that only begins with it is another rule, and so is a
 *  copy indented inside a media query. The Next sheet names the view transition in a
 *  second, later block; the box is laid out in the first. */
function galleryRule(file: string) {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8')
  const rule = css.match(/^\.moments-gallery \{([^}]*)\}/m)
  expect(rule, `${file} has no .moments-gallery rule of its own`).not.toBeNull()
  return rule![1]!
}

it('Moments remaps its colours under .moments-gallery in both sheets', () => {
  for (const [file, selector] of sheets) {
    const block = voicesBlock(file, selector)
    for (const [from, to] of voices) expect(block, file).toContain(`${from}: var(${to})`)
  }
})

it('the gallery keeps its width and the margin that centres it, on its own rule in both sheets', () => {
  const width = 'min(calc(100vw - 40px), 1120px)'
  for (const [file] of sheets) {
    const rule = galleryRule(file)
    expect(rule, file).toContain(`\n  width: ${width};\n`)
    expect(rule, file).toContain(`\n  margin-inline: calc((100% - ${width}) / 2);\n`)
  }
})

it('text that names no colour inherits the second edition’s ink, in both sheets', () => {
  for (const [file, selector] of sheets) expect(voicesBlock(file, selector), file).toContain('color: var(--text)')
})

it('the production-empty route takes the voices and none of the gallery’s layout', () => {
  const block = voicesBlock('../src/index.css', '.moments-gallery, .moments-voices')
  for (const layout of ['width:', 'margin-inline:', 'font-size:', 'line-height:']) expect(block).not.toContain(layout)
  const empty = readFileSync(new URL('../src/components/MomentsEmpty.tsx', import.meta.url), 'utf8')
  expect(empty).toContain('<main aria-label="Moments" className="moments-voices">')
  expect(empty).not.toContain('moments-gallery')
})

it('the Next app gives its closed Moments tab the same block, and nothing more', () => {
  const declarations = (file: string, selector: string) => {
    const block = voicesBlock(file, selector)
    return block.slice(block.indexOf('{') + 1).split(';').map(line => line.trim()).filter(Boolean)
  }
  const ours = declarations('../web/app/globals.css', '.moments-voices')
  expect(ours).toEqual(declarations('../src/index.css', '.moments-gallery, .moments-voices'))
  expect(ours).toHaveLength(voices.length + 1)
})

it('the page behind the Moments route is pulp, on the shared sheet both apps load', () => {
  const shell = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
  expect(shell).toContain("body:has(.page-measure[data-measure='moments']) {\n  background: var(--fb-pulp);\n}")
  for (const file of ['../src/App.tsx', '../web/app/shell.tsx']) {
    expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).toContain("data-measure={tab === 'moments' ? 'moments'")
  }
})
