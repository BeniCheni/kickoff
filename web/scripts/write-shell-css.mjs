import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { copyFaces } from './copy-faces.mjs'
import { copyPhotographs } from './copy-photographs.mjs'

const webRoot = fileURLToPath(new URL('..', import.meta.url))
const from = path.join(webRoot, 'app/globals.css')
const css = readFileSync(from, 'utf8')
// Through the optimizer the Vite build uses. It writes a colour's transparency in steps of 1/255, so
// without it every hairline and every quiet label here was one tone from the public page's.
const result = await postcss([tailwind({ optimize: { minify: false } })]).process(css, { from })
const outDir = path.join(webRoot, 'generated')
mkdirSync(outDir, { recursive: true })
writeFileSync(path.join(outDir, 'shell.css'), result.css)
copyFaces()
copyPhotographs()
console.log(`shell css ${result.css.length} bytes`)
