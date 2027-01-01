import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import { EDITIONS } from '../src/lib/editions'

// The editions' own crops (scripts/crop-editions.mjs). They live under src/ and not public/, so that a build
// without the feature ships none of them, and tests/photograph-record.test.ts does not see them.
it('records every picture and checks every byte', () => {
  const dir = 'src/editions'
  const record = JSON.parse(readFileSync(`${dir}/RECORD.json`, 'utf8')) as {
    sources: Record<string, { sha256: string }>
    files: { file: string; bytes: number; sha256: string }[]
  }
  const readable = readFileSync(`${dir}/RECORD.md`, 'utf8')
  const pictures = readdirSync(dir).filter(file => !['RECORD.json', 'RECORD.md', 'LICENCE.md'].includes(file)).sort()
  const wanted = Object.keys(EDITIONS).flatMap(id => id === 'first-bell' ? [id] : [id, id + '-thumb']).flatMap(name => [name + '.avif', name + '.webp']).sort()
  expect(pictures).toEqual(wanted)
  expect(record.files.map(entry => entry.file).sort()).toEqual(wanted)
  for (const { file, bytes, sha256 } of record.files) {
    const data = readFileSync(path.join(dir, file))
    expect(data.length, file).toBe(bytes)
    expect(createHash('sha256').update(data).digest('hex'), file).toBe(sha256)
    expect(readable).toContain('`' + file + '`')
    expect(readable).toContain(sha256)
  }
  for (const { sha256 } of Object.values(record.sources)) expect(readable).toContain(sha256)
  // Nothing here names a person's folder, an address or a price (as tests/photograph-record.test.ts).
  for (const name of ['RECORD.json', 'RECORD.md', 'LICENCE.md']) expect(readFileSync(`${dir}/${name}`, 'utf8'), name).not.toMatch(/\/(?:Users|home)\/|\b[a-z][a-z\d+.-]*:\/\/|\bwww\./i)
})
