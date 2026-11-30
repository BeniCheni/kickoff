/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import pkg from './package.json' with { type: 'json' }
import { inlineBundledFaces } from './scripts/inline-faces.ts'
import { themeBootstrap } from './scripts/themeBootstrap.ts'

// Serve only: the dev server, and vitest, which runs this config in serve mode. Nothing
// there imports the query but tests/harness/states.tsx, which imports TablePage a second
// time, with ?kickoff-specimen; this rewrites that copy's tableFor call so the harness can
// pass synthetic rows. No build mode loads the hook, and the unqueried module the app
// serves is untouched. A missing needle throws rather than silently showing the snapshot.
function kickoffHarnessSpecimen() {
  // The comma keeps a second pass from matching the rewritten call.
  const needle = 'tableFor(league, today, nowUtcIso),'
  const rewritten = 'tableFor(league, today, nowUtcIso, globalThis.__kickoffSpecimen.rows, globalThis.__kickoffSpecimen.fixtures),'
  return {
    name: 'kickoff-harness-specimen',
    apply: 'serve' as const,
    transform(code: string, id: string) {
      const [file, query] = id.split('?')
      if (!file?.includes('TablePage') || !query?.includes('kickoff-specimen')) return
      if (!code.includes(needle)) throw new Error(`kickoff-harness-specimen: ${needle} was not found`)
      return code.replaceAll(needle, rewritten)
    },
  }
}

function kickoffPhotographAssets(bundled: boolean): Plugin {
  return {
    name: 'kickoff-photograph-assets',
    writeBundle({ dir }) {
      if (!dir) return
      const directory = path.join(dir, 'photographs')
      if (bundled) {
        rmSync(directory, { recursive: true, force: true })
        return
      }
      // Vite copies public assets before emitting the bundle. The editorial files live in Git.
      for (const name of ['RECORD.json', 'RECORD.md', 'LICENCE.md']) {
        rmSync(path.join(directory, name), { force: true })
      }
      const output = readdirSync(directory, { withFileTypes: true })
      if (!output.length || output.some(entry => !entry.isFile() || !/\.(avif|webp)$/.test(entry.name))) {
        throw new Error('Vite photographs output must contain only AVIF and WebP crops')
      }
    },
    configurePreviewServer(server) {
      const out = path.resolve(server.config.root, server.config.build.outDir)
      // Treat a missing static asset as a 404 in preview, too. The SPA fallback serves HTML.
      server.middlewares.use('/photographs', (request, response, next) => {
        const crop = request.url?.split('?')[0] ?? ''
        if (/^\/[a-z-]+-\d+\.(avif|webp)$/.test(crop) && existsSync(path.join(out, 'photographs', crop))) {
          return next()
        }
        response.statusCode = 404
        response.end()
      })
    },
  }
}

// `--mode single` inlines every asset into one self-contained dist-single/index.html that opens
// straight from the filesystem by double-click, the way the original prototype did.
// `--mode offline` is the separate Fixtures-and-Table file (N0-Q2 Keep). It does not replace single.
// The default build emits a normal static bundle for hosting.
export default defineConfig(({ mode, command }) => ({
  base: './',
  // The private bench records decisions through startPoster's existing stills Set.
  // Production entries keep their ordinary scene import.
  resolve: {
    alias: mode === 'bench' || (command === 'serve' && mode !== 'test')
      ? [{ find: /^\.\.\/lib\/posterScene$/, replacement: fileURLToPath(new URL('./tests/harness/benchScene.ts', import.meta.url)) }]
      : [],
  },
  // The header's version string comes from package.json — one source of truth.
  define: {
    __KICKOFF_HARNESS__: command === 'serve' && mode !== 'test',
    __KICKOFF_BENCH_CANDIDATES__: mode === 'bench',
    __KICKOFF_DECORATION__: mode !== 'offline' && mode !== 'single',
    __APP_VERSION__: JSON.stringify(pkg.version),
    __KICKOFF_PHOTOGRAPH_DIRECTORY__: JSON.stringify(
      mode === 'single' || mode === 'offline' ? null : command === 'serve' || mode === 'bench' ? '/photographs/' : './photographs/',
    ),
  },
  plugins: [
    ...(mode === 'single' || mode === 'offline' ? [{
      name: 'kickoff-disk-still-styles',
      enforce: 'pre' as const,
      transform(code: string, id: string) {
        if (!id.endsWith('/src/index.css')) return
        const shell = readFileSync(new URL('./src/shell.css', import.meta.url), 'utf8')
        const still = shell.replace(/\/\* Online Poster decoration begins\. \*\/[\s\S]*?\/\* Online Poster decoration ends\. \*\//, '')
        if (still === shell) throw Error('Missing online decoration section')
        return code.replace("@import './shell.css';", () => still)
      },
    }] : []),
    themeBootstrap(),
    kickoffHarnessSpecimen(),
    kickoffPhotographAssets(mode === 'single' || mode === 'offline'),
    react(),
    tailwindcss(),
    ...(mode === 'single' || mode === 'offline' ? [{
      name: 'kickoff-inline-faces',
      enforce: 'pre' as const,
      transformIndexHtml: {
        order: 'pre' as const,
        handler(html: string) {
          return inlineBundledFaces(html, mode)
        },
      },
    }, viteSingleFile()] : []),
    ...(mode === 'offline' ? [{
      name: 'kickoff-offline-index',
      apply: 'build' as const,
      enforce: 'post' as const,
      generateBundle(_options: unknown, bundle: Record<string, { type: string, fileName: string }>) {
        const html = bundle['offline.html']
        if (html?.type === 'asset') html.fileName = 'index.html'
      },
    }] : []),
  ],
  build: {
    outDir: mode === 'offline' ? 'dist-offline' : mode === 'single' ? 'dist-single' : 'dist',
    ...(mode === 'bench' ? { rollupOptions: { input: 'tests/harness/bench.html' } } : {}),
    ...(mode === 'offline' ? { rollupOptions: { input: 'offline.html' } } : {}),
  },
  // Dev only. The default scan was resolving react-dom/client from a nested checkout
  // inside this repo; these entries are the app and the dev harnesses.
  optimizeDeps: {
    entries: ['index.html', 'offline.html', 'tests/harness/states.html', 'tests/harness/moments.html', 'tests/harness/table.html'],
  },
  // Two vitest projects under one `npm test` (v0.2.4). `node` is the pure layer — `lib/`,
  // `scripts/`, the diff engine — exactly what ran before. `dom` is the component wiring
  // under jsdom + Testing Library: the clock store's React glue, `useUrlState`'s popstate,
  // the theme effect under StrictMode. `extends: true` hands each project the root config
  // above, so `__APP_VERSION__` and the React plugin reach the DOM tests too. Type-checked
  // separately: tsconfig.node.json (no DOM lib) excludes tests/dom, tsconfig.test-dom.json
  // covers it. What jsdom does *not* do — layout, contrast, `scrollWidth` — stays with the
  // browser matrix in the review skill.
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          setupFiles: ['tests/setupGitEnv.ts'],
          include: ['tests/**/*.test.ts'],
          // The directory is the dom project's whatever the extension — the same line
          // tsconfig.node.json draws. Without it a `.test.ts` under tests/dom matched the
          // include above and ran here with no DOM (found by the review of PR #21);
          // tests/dom/environment.test.ts is that file, and fails loudly if this goes.
          exclude: [...configDefaults.exclude, 'tests/dom/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          // A viewer in Kathmandu shares no UTC offset with Brooklyn or a venue in the window.
          env: { TZ: 'Asia/Kathmandu' },
          include: ['tests/dom/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/dom/setup.ts'],
          testTimeout: 20_000,
        },
      },
    ],
  },
}))
