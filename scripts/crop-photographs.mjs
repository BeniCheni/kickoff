// npm ci, then node scripts/crop-photographs.mjs <Pencil design folder> [output folder]
// The original PNGs are read in place. Only the encoded crops and their records are written.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const handoff = path.join(root, 'docs/design/5-handoff')
const version = '0.35.5'
const settings = {
  avif: { quality: 51, effort: 6, chromaSubsampling: '4:4:4' },
  webp: { quality: 79, effort: 6, preset: 'photo', smartSubsample: true },
}
const kernel = 'lanczos3'
const portraitWidths = [360, 390, 720, 780, 1080, 1170]
const shortWidths = [390, 780, 1170]
const plateWidths = [390, 780, 1170, 1280]
const pending = "pending: Beni's PR 7 sitting"
const passed = 'Beni, Sat 28 Nov 2026, full size, Pass'

function portrait(name, slots, x = 0.5, y = 0.5) {
  return { name, slots, ratio: 4 / 5, widths: portraitWidths, x, y }
}

function windowCrop(name, slots, ratio, widths, y) {
  return { name, slots, ratio, widths, x: 0.5, y }
}

const sources = [
  {
    file: 'round-2/R3/r3-g9-run2-topaz-hfv2-2x.png',
    size: [1888, 2208],
    sha256: '3de2e7841c68229931030c481b457f924b1e91e54dbba6db684cec953ba2d320',
    looked: passed,
    notes: 'Contains lightning. Keep this photograph still in PR 8.',
    crops: [portrait('fri', ['fri', 'midweek'])],
  },
  {
    file: 'round-2/R2/r2-run1-topaz-hfv2-2x.png',
    size: [1888, 2208],
    sha256: '616c865223c35bc302c684da5033c45c1b94e9e709fa31a54f59e7075929f7a7',
    looked: passed,
    crops: [portrait('sat', ['sat'])],
  },
  {
    file: 'round-3/F1/f1-run2-topaz-hfv2-2x.png',
    size: [1760, 2368],
    sha256: '6e4e57bb950926e9374a8ead9d9dd13920a3bc2554832c454d9c03f34971a9d2',
    looked: passed,
    crops: [portrait('sun', ['sun'])],
  },
  {
    file: 'round-2/R4/r4-j2-g11-run1-topaz-hfv2-2x.png',
    size: [3136, 1344],
    sha256: '4729c625a0991af4ea70734cf5c892909fadfbf22a37ee724fe2e0a82d9461db',
    looked: passed,
    crops: [portrait('mon', ['mon'], 0.51)],
  },
  {
    file: 'round-2/R4/r4-j2-g8-run1-topaz-hfv2-2x.png',
    size: [2784, 1504],
    sha256: '903559d5a1a888f246d8e3fc491d6d5b07d0b8e2492c7611c822814297bf17be',
    looked: passed,
    crops: [
      portrait('first-night', ['firstNight', 'secondNight'], 0.51),
      windowCrop('part', ['part'], 5 / 2, plateWidths, 0.37),
    ],
  },
  {
    file: 'round-3/F2/f2-r5-nano-run4-topaz-hfv2-2x.png',
    size: [1856, 2304],
    sha256: '5cf48cee68c7994264c65e384ae39d735e5d2e7c64171d27279b0400bc0b7357',
    looked: passed,
    notes: 'Google documents SynthID watermarking on Nano Banana 2 output.',
    crops: [portrait('europa', ['europa'])],
  },
  {
    file: 'round-1/J7b/j7b-run3-s858205303.png',
    size: [3136, 1344],
    sha256: '1a9b069d49f146d47d37fe4fafb5e1c8985d03871cfc6cb0cfbb0f3245dd1b23',
    looked: passed,
    crops: [portrait('closed', ['closed'], 0.69)],
  },
  {
    file: 'round-2/R3/r3-g12-run2-topaz-hfv2-2x.png',
    size: [1888, 2208],
    sha256: 'c81cea253ae10939cbf6754ab47e70757ea96888d50593b1ab3f9870dcc6f34f',
    looked: passed,
    crops: [
      portrait('register', ['register']),
      windowCrop('register-short', ['registerShort'], 13 / 5, shortWidths, 0.53),
    ],
  },
  {
    file: 'round-2/R4/r4-j1-run1-topaz-hfv2-2x.png',
    size: [1888, 2208],
    sha256: 'ebfc9ea7ec13ac5ac3732550827addf674f7580a46368e0f88b98cdf4657f10a',
    looked: passed,
    crops: [windowCrop('quiet-short', ['quiet'], 13 / 5, shortWidths, 0.34)],
  },
]

const models = {
  'fal-ai/flux-pro/v1.1-ultra': 'FLUX 1.1 Ultra',
  'fal-ai/flux-pro/kontext': 'FLUX Kontext',
  'fal-ai/nano-banana-2': 'Nano Banana 2',
  'fal-ai/topaz/upscale/image': 'Topaz High Fidelity V2',
}

async function provenance() {
  const pen = await readFile(path.join(handoff, 'pen-source-prompts.md'), 'utf8')
  const pens = new Map(pen.split(/^## /m).slice(1).map(section => {
    const source = section.split(' ')[0]
    const session = section.match(/^- Session `([^`]+)`, line (\d+), (\S+)$/m)
    const prompt = section.match(/^> (.+)$/m)
    assert(session && prompt, source)
    return [source, {
      provider: 'pen.dev', endpoint: 'Generate', model: 'not recorded', requestId: null,
      seed: null, prompt: prompt[1], date: session[3], output: source,
      session: session[1], line: Number(session[2]),
    }]
  }))
  const fal = await readFile(path.join(handoff, 'fal-provenance.jsonl'), 'utf8')
  const byOutput = new Map()
  for (const line of fal.trim().split('\n')) {
    const row = JSON.parse(line)
    for (const output of row.outputs ?? []) {
      if (output.file) byOutput.set(output.file, row)
    }
  }
  function chain(file) {
    if (pens.has(file)) return [pens.get(file)]
    const row = byOutput.get(file)
    assert(row && models[row.endpoint], 'Missing provenance for ' + file)
    assert(row.inputs.length <= 1, 'Expected zero or one input for ' + file)
    const input = row.inputs[0]?.file
    return [...(input ? chain(input) : []), {
      provider: 'fal.ai', endpoint: row.endpoint, model: models[row.endpoint],
      requestId: row.request_id, seed: row.params.seed ?? null,
      prompt: row.prompt ?? null, date: row.time_et, output: file,
    }]
  }
  return chain
}

function rectangle([width, height], { ratio, x, y }) {
  const w = Math.min(width, Math.round(height * ratio))
  const h = Math.min(height, Math.round(w / ratio))
  const offset = (length, size, center) => Math.max(0, Math.min(length - size, Math.round(length * center - size / 2)))
  return { left: offset(width, w, x), top: offset(height, h, y), width: w, height: h }
}

function sha256(data) {
  return createHash('sha256').update(data).digest('hex')
}

function readable({ encoder, sources, files }) {
  const lines = [
    '# Photograph record', '',
    'Source paths are relative to the Pencil design folder. The PNGs stay there.',
    'Each crop row names its source below, where the provider chain and full-size review are recorded.',
    'A dash marks a field the provider did not supply.', '',
    '## Encoder', '',
    'Sharp ' + encoder.version + ' with libvips ' + encoder.vips + ', libheif ' + encoder.heif
      + ', libaom ' + encoder.aom + ' and libwebp ' + encoder.webp + '.',
    'Resized with Lanczos3 and no enlargement. AVIF retains full chroma detail. WebP uses the photo preset with smart subsampling.',
    'AVIF options: `' + JSON.stringify(encoder.settings.avif) + '`.',
    'WebP options: `' + JSON.stringify(encoder.settings.webp) + '`.', '',
    '## Shipped files', '',
    '| File | Slots | Dimensions | Bytes | SHA-256 | Source |',
    '| --- | --- | --- | ---: | --- | --- |',
  ]
  for (const { file, slots, width, height, bytes, sha256, source } of files) {
    lines.push('| `' + file + '` | ' + slots.join(', ') + ' | ' + width + ' × ' + height
      + ' | ' + bytes + ' | `' + sha256 + '` | `' + source + '` |')
  }
  lines.push('', '## Sources')
  for (const [file, source] of Object.entries(sources)) {
    lines.push('', '### `' + file + '`', '', '- Source SHA-256: `' + source.sha256 + '`',
      '- Dimensions: ' + source.width + ' × ' + source.height,
      '- Full-size review: ' + source.looked)
    if (source.notes) lines.push('- ' + source.notes)
    for (const [name, crop] of Object.entries(source.crops)) {
      lines.push('- ' + name + ' crop: ' + crop.width + ' × ' + crop.height + ' from (' + crop.left + ', ' + crop.top + ')')
    }
    for (const step of source.chain) {
      lines.push('', '- ' + step.provider + ' · ' + step.endpoint + ' · ' + step.model + ' · ' + step.date,
        '  - Request: ' + (step.requestId ?? '—') + ' · Seed: ' + (step.seed ?? '—'),
        '  - Output: `' + step.output + '`')
      if (step.session) lines.push('  - Pen session: `' + step.session + '`, line ' + step.line)
      lines.push('  - Prompt: ' + (step.prompt ?? '—'))
    }
  }
  return lines.join('\n') + '\n'
}

assert.equal(sharp.versions.sharp, version)
const [sourceArg, outArg = path.join(root, 'public/photographs')] = process.argv.slice(2)
assert(sourceArg, 'Usage: node scripts/crop-photographs.mjs <Pencil design folder> [output folder]')
const sourceDir = await realpath(sourceArg)
const outputDir = path.resolve(outArg)
assert(outputDir !== sourceDir && !outputDir.startsWith(sourceDir + path.sep), 'Write outside the Pencil source folder')

const chainFor = await provenance()
const inputs = await Promise.all(sources.map(async source => {
  const file = 'images/fal/' + source.file
  const data = await readFile(path.join(sourceDir, file))
  const { width, height } = await sharp(data).metadata()
  assert.deepEqual([width, height], source.size, file)
  assert.equal(sha256(data), source.sha256, file)
  return { source, file, data, chain: chainFor(file) }
}))

const { aom, heif, vips, webp } = sharp.versions
const record = { encoder: { name: 'sharp', version, aom, heif, vips, webp, kernel, settings }, sources: {}, files: [] }
const outputs = new Map()
for (const { source, file, data, chain } of inputs) {
  const [width, height] = source.size
  const crops = {}
  record.sources[file] = {
    width, height, sha256: source.sha256, looked: source.looked ?? pending,
    ...(source.notes ? { notes: source.notes } : {}), crops, chain,
  }
  for (const crop of source.crops) {
    const box = rectangle(source.size, crop)
    crops[crop.name] = box
    const widths = new Set(crop.widths.map(requested => Math.min(requested, box.width)))
    for (const width of widths) {
      const height = Math.min(box.height, Math.round(width / crop.ratio))
      const resized = sharp(data).extract(box).resize(width, height, { fit: 'fill', kernel, withoutEnlargement: true })
      const encoded = await Promise.all(Object.entries(settings).map(async ([format, options]) => {
        const { data: bytes, info } = await resized.clone()[format](options).toBuffer({ resolveWithObject: true })
        const name = crop.name + '-' + width + '.' + format
        assert.deepEqual([info.width, info.height], [width, height], name)
        return [name, bytes]
      }))
      for (const [name, bytes] of encoded) {
        outputs.set(name, bytes)
        record.files.push({
          file: name, slots: crop.slots, width, height, bytes: bytes.length,
          sha256: sha256(bytes), source: file,
        })
      }
    }
  }
}

await mkdir(outputDir, { recursive: true })
for (const [file, bytes] of outputs) await writeFile(path.join(outputDir, file), bytes)
await writeFile(path.join(outputDir, 'RECORD.json'), JSON.stringify(record, null, 2) + '\n')
await writeFile(path.join(outputDir, 'RECORD.md'), readable(record))
console.log('Recorded ' + record.files.length + ' crops from ' + inputs.length + ' sources.')
