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
// The gallery wall is as wide as its window, from 1280 to 2560 CSS px, and its landscape covers
// it, so a window asks for max(its width, (its height less 108, never under 672) x 1.92). At 1x,
// 1440 serves 1280 x 800 and 1440 x 780, 1920 serves 1440 x 900 and 1920 x 1080, and 2880
// serves 2560 x 1440. At 2x, 2880 serves 1280 x 800 and 1440 x 780, and 3840 serves 1440 x 900
// and 1920 x 1080 (measured on the Next.js build, 10 Dec 2026). A 2560 window at 2x takes 3840
// too, 1.5 device px to the CSS px, under the wall's mask and smoke: a 5120 cut would add about
// 16 MB to the build for that one case.
const wallWidths = [1440, 1920, 2880, 3840]
const wallRatio = 48 / 25
const pending = "pending: Beni's PR 7 sitting"
const pendingWall = "pending: Beni's gallery PR 2 sitting"
const passed = 'Beni, Sat 28 Nov 2026, full size, Pass'

function portrait(name, slots, x = 0.5, y = 0.5) {
  return { name, slots, ratio: 4 / 5, widths: portraitWidths, x, y }
}

function windowCrop(name, slots, ratio, widths, y) {
  return { name, slots, ratio, widths, x: 0.5, y }
}

// One landscape for each book's wall, at the frame the boards hang: the master's centre.
function wall(slot, key) {
  return { name: 'wall-' + slot, slots: ['wall ' + key], ratio: wallRatio, widths: wallWidths, x: 0.5, y: 0.5 }
}

// A round-4 master: upscaled for the wall on 7 Dec 2026 and not yet looked at full size.
function master(file, size, sha256, crops, notes) {
  return { file: 'round-4/' + file, size, sha256, looked: pendingWall, ...(notes ? { notes } : {}), crops }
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
  // Monday's book on the wall is the boards' own frame of this photograph: G1, G2a, G2b and G2c
  // all hang it centred 77.15% across the master (matched against each board, 10 Dec 2026).
  // Under 1280 px the Rack keeps the shipped cover, cut from the same picture at 0.51.
  master('MON/mon-topaz-hfv2-2.09x.png', [6554, 2808],
    '6a3d6caf568b3f7273e364e18fd76b1efd917c7ac274fa6a94603783e4b6f998',
    [wall('mon', 'mon'), portrait('wall-book-mon', ['wall book mon'], 0.7715)]),
  master('FIRSTNIGHT/firstnight-topaz-hfv2-1.94x.png', [5400, 2917],
    '526bb2a880b4418060a3482d5d9fdd43cc9f22cb6b111dbb94f4d0ae68bc9d8b', [wall('first-night', 'firstNight')]),
  // Take 2, which Beni chose. Board G1 hangs its frame 13% right of the photograph's centre.
  master('SECONDNIGHT/secondnight-take2-topaz-hfv2-2.09x.png', [6554, 2808],
    '8bc4ca65247feb0057ce02e2ae3c8f9270283764a1ca743f725a5b1cfcd2e8d5',
    [wall('second-night', 'secondNight'), portrait('second-night', ['wall book secondNight'], 0.63)]),
  master('EUROPA/europa-topaz-hfv2-1.22x.png', [5397, 2810],
    'a4c844aa2e532ecd3e0962150852ff1a1703c281339c8b11533de9cf2261a6f0', [wall('europa', 'europa')],
    'Expanded from a Nano Banana 2 output. Google documents SynthID watermarking on that model.'),
  master('FRI/fri-expand-topaz-hfv2-1.27x.png', [5384, 2804],
    '303152f0263dbadfeb51d16fdba85e53c81acc8e2c955370f0742ffc0a0fd1d4', [wall('fri', 'fri')],
    'Contains lightning, like the cover it was expanded from.'),
  master('SAT/sat-topaz-hfv2-1.27x.png', [5384, 2804],
    '147d12f2409eec00a7e38fad221b63bfddcba144f1580ad7ed55a693b124a900', [wall('sat', 'sat')]),
  master('SUN/sun-topaz-hfv2-1.19x.png', [5416, 2817],
    '7c11f5a7d9a66441c3d8018c79b64347eb261de73b206b75fc5786f42dac8430', [wall('sun', 'sun')]),
  master('MIDWEEK/midweek-topaz-hfv2-2.09x.png', [6554, 2808],
    '2d718eb75efc262cfa74b85318b1fd563691b6bea1e967ee5b34c21771943334',
    [wall('midweek', 'midweek'), portrait('midweek', ['wall book midweek'])]),
  master('CLOSED/closed-topaz-hfv2-2.09x.png', [6554, 2808],
    '00cc3635855ee46598bccc65066aef7275bc4d23c904937d4f4cfaa8002b34b1', [wall('closed', 'closed')]),
  master('REGISTER/register-topaz-hfv2-1.27x.png', [5384, 2804],
    'c15fdc2f120b85ec070682c8f3a5654e69141ecd4046de50940b3762db645de0', [wall('register', 'register')]),
  master('QUIET/quiet-topaz-hfv2-1.27x.png', [5384, 2804],
    '787d79e32a6e567766deaaeaf67b410029e05e00d6e36d21e6c556fbee2c1b39', [wall('quiet', 'quiet')]),
]

const models = {
  'fal-ai/flux-pro/v1.1-ultra': 'FLUX 1.1 Ultra',
  'fal-ai/flux-pro/kontext': 'FLUX Kontext',
  'fal-ai/nano-banana-2': 'Nano Banana 2',
  'fal-ai/topaz/upscale/image': 'Topaz High Fidelity V2',
  'topaz/upscale/image/precision': 'Topaz High Fidelity V2',
  'bria/fibo-edit-1.5/expand': 'Bria Fibo Edit 1.5 Expand',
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
      requestId: row.request_id, seed: row.seed ?? row.params.seed ?? null,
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
