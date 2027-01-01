import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'

// Browse to Apply (Living Editions, step 3) is off unless a build is made with VITE_EDITIONS=on. The builds
// themselves are checked by hand and by the bundle scans; these hold the source to the shape that keeps the
// feature out of them.
const files = (readdirSync('src', { recursive: true }) as string[]).filter(file => /\.(?:tsx?|css)$/.test(file)).map(file => file.replaceAll('\\', '/')).sort()
const naming = (words: RegExp) => files.filter(file => words.test(readFileSync(path.join('src', file), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))

it('reads the switch in one place, and reaches the feature only through the import it guards', () => {
  expect(naming(/VITE_EDITIONS/)).toEqual(['App.tsx'])
  expect(naming(/components\/Editions['"]|\.\/Editions['"]/)).toEqual(['App.tsx'])
  expect(readFileSync('src/App.tsx', 'utf8')).toMatch(/= import\.meta\.env\.VITE_EDITIONS === 'on'\n\s*\? import\('\.\/components\/Editions'\)\./)
  // The pictures and the rules come with it, and with nothing else.
  expect(naming(/\/editions\/|lib\/editions['"]/)).toEqual(['components/Editions.tsx'])
})

it('styles nothing without the attribute the feature sets', () => {
  const css = readFileSync('src/shell.css', 'utf8'), start = css.indexOf('/*\n * Browse to Apply (Living Editions, step 3;'), end = css.indexOf('/*\n * The type floor (F6')
  expect(start).toBeGreaterThan(-1)
  const section = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, ''), rest = (css.slice(0, start) + css.slice(end)).replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = [...section.matchAll(/([^{};]+)\{/g)].map(([, selector]) => selector!.trim()).filter(selector => !/^@(?:media|container)/.test(selector))
  expect(selectors.length).toBeGreaterThan(100)
  for (const selector of selectors) for (const part of selector.split(/,(?![^(]*\))/)) expect(part, selector).toContain('[data-editions]')
  expect(rest).not.toMatch(/data-editions|\.(?:edition|strip|card|tile|credit)-/)
  expect(section).not.toMatch(/url\(|filter|@keyframes|animation|transition/)
})
