// npm ci, then node scripts/crop-editions.mjs <Pencil document folder> [output folder]
// Cuts the pictures of the open Sunday book's four editions (src/components/Editions.tsx). The
// sources are read in place and never written. The encoder and its settings are those of
// scripts/crop-photographs.mjs, which cuts the pictures every build ships; these belong to a
// feature that is off, so they live beside it and only its own chunk imports them.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const version = '0.35.5'
const settings = {
  avif: { quality: 51, effort: 6, chromaSubsampling: '4:4:4' },
  webp: { quality: 79, effort: 6, preset: 'photo', smartSubsample: true },
}
const kernel = 'lanczos3'
const unrecorded = 'not recorded'

// Each picture is the widest and the tallest part of its source that any frame of the "S2 · Browse"
// row shows, read from the transform on the frame's picture layer. Around that part three of the
// sources are black margin. Nothing is enlarged. `scene` is what every size must show whole: the
// eclipse, the tower, the goal and both floodlights. src/shell.css fits it to the room there is.
const plate = { left: 375, top: 40, width: 980, height: 827 }
const scene = { left: 470, top: 132.8, width: 790, height: 672 }
const thumb = { box: { left: 375, top: 133, width: 980, height: 672 }, width: 320 }
const composite = 'Composited locally from tower-02/tower-counts-sunburst.png, SHA-256 19fe680785c0aa8f461b266f20819cc95520abf4a04a8f803a43b92380a2449a.'
const sources = [
  { name: 'first-bell', file: 'images/generated-19.png', size: [848, 1264], format: 'jpeg',
    sha256: '55c0e3246b052d4bf987aec68cd56db5d60dfea3f994a48b227f889478c67416',
    notes: 'A JPEG under a .png name. It carries a Google content credential.',
    picture: { left: 0, top: 0, width: 848, height: 830 }, scene: { left: 29, top: 111.2, width: 790, height: 581.3 } },
  { name: 'mistfall', file: 'weather-s0/mist-plate.png', size: [1728, 1440], format: 'png',
    sha256: '1b45d74ec13515a30443af4e9c59a7210bc8d674f783f2c24f83d72812bdcff1', notes: composite, picture: plate, scene, thumb },
  { name: 'blood-moon', file: 'tower-02/bold-blood-flat.png', size: [1728, 1440], format: 'png',
    sha256: '37c45dfe1ac40e532e27f1a65efc2aa7caf14e35fc7e1b92917c3f01470cad37', notes: composite, picture: plate, scene, thumb },
  { name: 'matchbill', file: 'tower-02/bold-silver-flat.png', size: [1728, 1440], format: 'png',
    sha256: '5eb52f198cc3a150374c77fb958e4975e711c97622c3a33d7d0ed6e73ab17a30', notes: composite, picture: plate, scene, thumb },
]

const sha256 = data => createHash('sha256').update(data).digest('hex')

function readable({ encoder, sources, files }) {
  const box = ({ left, top, width, height }) => width + ' × ' + height + ' from (' + left + ', ' + top + ')'
  const lines = [
    '# Edition picture record', '',
    'Written by `node scripts/crop-editions.mjs <Pencil document folder>`. Source paths are relative to',
    'that folder, `kickoff-revamp-b3`, and the sources stay there.', '',
    '## Encoder', '',
    'Sharp ' + encoder.version + ' with libvips ' + encoder.vips + ', libheif ' + encoder.heif
      + ', libaom ' + encoder.aom + ' and libwebp ' + encoder.webp + '. The settings are those of',
    '`scripts/crop-photographs.mjs`: Lanczos3, and no enlargement.', '',
    'AVIF options: `' + JSON.stringify(encoder.settings.avif) + '`.',
    'WebP options: `' + JSON.stringify(encoder.settings.webp) + '`.', '',
    '## Shipped files', '',
    '| File | Dimensions | Bytes | SHA-256 | Source |',
    '| --- | --- | ---: | --- | --- |',
    ...files.map(({ file, width, height, bytes, sha256, source }) => '| `' + file + '` | ' + width + ' × ' + height
      + ' | ' + bytes + ' | `' + sha256 + '` | `' + source + '` |'),
    '', '## Sources',
  ]
  for (const [file, source] of Object.entries(sources)) {
    lines.push('', '### `' + file + '`', '', '- Source SHA-256: `' + source.sha256 + '`',
      '- Dimensions: ' + source.width + ' × ' + source.height, '- ' + source.notes)
    for (const [name, crop] of Object.entries(source.crops)) lines.push('- ' + name + ' crop: ' + box(crop))
    lines.push('- Kept whole at every size: ' + box(source.scene), '- Model: ' + source.model, '- Prompt: ' + source.prompt)
  }
  return lines.join('\n') + '\n'
}

assert.equal(sharp.versions.sharp, version)
const [sourceArg, outArg = path.join(root, 'src/editions')] = process.argv.slice(2)
assert(sourceArg, 'Usage: node scripts/crop-editions.mjs <Pencil document folder> [output folder]')
const sourceDir = await realpath(sourceArg)
const outputDir = path.resolve(outArg)
assert(outputDir !== sourceDir && !outputDir.startsWith(sourceDir + path.sep), 'Write outside the Pencil source folder')

// Every source is checked before anything is written.
const inputs = await Promise.all(sources.map(async source => {
  const data = await readFile(path.join(sourceDir, source.file))
  const { width, height, format } = await sharp(data).metadata()
  assert.deepEqual([width, height, format], [...source.size, source.format], source.file)
  assert.equal(sha256(data), source.sha256, source.file)
  return { ...source, data }
}))

const { aom, heif, vips, webp } = sharp.versions
const record = { encoder: { name: 'sharp', version, aom, heif, vips, webp, kernel, settings }, sources: {}, files: [] }
const outputs = new Map()
for (const { name, file, size, data, notes, picture, scene, thumb, ...source } of inputs) {
  const crops = { [name]: picture, ...(thumb ? { [name + '-thumb']: thumb.box } : {}) }
  record.sources[file] = { width: size[0], height: size[1], sha256: source.sha256, notes, crops, scene, model: unrecorded, prompt: unrecorded }
  for (const [crop, box] of Object.entries(crops)) {
    const width = crop === name ? box.width : thumb.width, height = Math.round(width * box.height / box.width)
    const resized = sharp(data).extract(box).resize(width, height, { fit: 'fill', kernel, withoutEnlargement: true })
    for (const [format, options] of Object.entries(settings)) {
      const { data: bytes, info } = await resized.clone()[format](options).toBuffer({ resolveWithObject: true })
      const out = crop + '.' + format
      assert.deepEqual([info.width, info.height], [width, height], out)
      outputs.set(out, bytes)
      record.files.push({ file: out, width, height, bytes: bytes.length, sha256: sha256(bytes), source: file })
    }
  }
}

await mkdir(outputDir, { recursive: true })
for (const [file, bytes] of outputs) await writeFile(path.join(outputDir, file), bytes)
await writeFile(path.join(outputDir, 'RECORD.json'), JSON.stringify(record, null, 2) + '\n')
await writeFile(path.join(outputDir, 'RECORD.md'), readable(record))
console.log('Recorded ' + record.files.length + ' files from ' + inputs.length + ' sources.')
