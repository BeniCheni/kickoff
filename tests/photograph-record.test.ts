import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'

const dir = 'public/photographs'
const editorial = new Set(['RECORD.json', 'RECORD.md', 'LICENCE.md'])

it('records every shipped photograph and checks every byte', () => {
  const record = JSON.parse(readFileSync(path.join(dir, 'RECORD.json'), 'utf8')) as {
    sources: Record<string, { sha256: string }>
    files: { file: string; source: string; bytes: number; sha256: string }[]
  }
  const readable = readFileSync(path.join(dir, 'RECORD.md'), 'utf8')
  const listed = record.files.map(entry => entry.file)
  const files = readdirSync(dir).filter(file => !editorial.has(file)).sort()
  expect(listed.sort()).toEqual(files)
  expect(Object.keys(record.sources)).toHaveLength(20)
  expect([...new Set(record.files.map(entry => entry.source))].sort()).toEqual(Object.keys(record.sources).sort())
  for (const { file, source, bytes, sha256 } of record.files) {
    expect(file).toMatch(/^[a-z-]+-\d+\.(avif|webp)$/)
    expect(record.sources[source]?.sha256).toMatch(/^[0-9a-f]{64}$/)
    const data = readFileSync(path.join(dir, file))
    expect(data.length, file).toBe(bytes)
    expect(createHash('sha256').update(data).digest('hex'), file).toBe(sha256)
    expect(readable).toContain('`' + file + '`')
    expect(readable).toContain(sha256)
  }
  JSON.stringify(record, (key, value: unknown) => {
    expect(key).not.toMatch(/(?:^|_)(?:cost|url)(?:_|$)/i)
    if (typeof value === 'string') expect(value).not.toMatch(/\b[a-z][a-z\d+.-]*:\/\/|\bwww\./i)
    for (const text of [key, value]) {
      if (typeof text === 'string') expect(text).not.toMatch(/\/(?:Users|home)\/|~\/|\b[a-z]:[/\\]/i)
    }
    return value
  })
})
