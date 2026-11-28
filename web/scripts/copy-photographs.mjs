import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../../public/photographs/', import.meta.url))
const target = fileURLToPath(new URL('../public/photographs/', import.meta.url))

export function copyPhotographs() {
  rmSync(target, { force: true, recursive: true })
  cpSync(source, target, { recursive: true })
}
