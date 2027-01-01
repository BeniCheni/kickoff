import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import config from '../next.config'

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

/** The title and the icon links, in order, with the Vite page's relative addresses made absolute. */
function head(source: string) {
  return [...source.matchAll(/<title>[^<]*<\/title>|<link rel="(?:icon|apple-touch-icon)"[^>]*>/g)]
    .map(([tag]) => tag!.replace('href="./', 'href="/'))
}

test("the page has the public site's title and its four icons", () => {
  const vite = head(read('index.html'))
  expect(vite).toHaveLength(5)
  expect(vite[0]).toBe('<title>Kickoff / Brooklyn</title>')
  expect(head(read('web/app/layout.tsx'))).toEqual(vite)
})

test('the faces and the pictures are kept for a day, their stylesheet for ten minutes, and nothing for good', async () => {
  const rules = (await config.headers!()).flatMap(({ source, headers }) => headers.map(({ key, value }) => [source, key, value]))
  expect(rules).toEqual([
    ['/fonts/:path*', 'Cache-Control', 'public, max-age=86400'],
    ['/photographs/:path*', 'Cache-Control', 'public, max-age=86400'],
    ['/faces.css', 'Cache-Control', 'public, max-age=600'],
  ])
})
