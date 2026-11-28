import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../../public/photographs/', import.meta.url))
const target = fileURLToPath(new URL('../public/photographs/', import.meta.url))
const isCrop = (entry) => entry.isFile() && /\.(avif|webp)$/.test(entry.name)
const editorialFiles = new Set(['RECORD.json', 'RECORD.md', 'LICENCE.md'])

export function copyPhotographs() {
  const entries = readdirSync(source, { withFileTypes: true })
  const unexpected = entries.find(entry => !isCrop(entry) && !(entry.isFile() && editorialFiles.has(entry.name)))
  if (unexpected) {
    throw new Error(`Unexpected entry in public/photographs/: ${JSON.stringify(unexpected.name)}. Expected an AVIF or WebP crop or a known editorial file.`)
  }
  rmSync(target, { force: true, recursive: true })
  mkdirSync(target, { recursive: true })
  const crops = entries.filter(isCrop)
  for (const { name } of crops) copyFileSync(path.join(source, name), path.join(target, name))
  const output = readdirSync(target, { withFileTypes: true })
  if (!output.length || output.some(entry => !isCrop(entry))) {
    throw new Error('Next photographs output must contain only AVIF and WebP crops')
  }
}
