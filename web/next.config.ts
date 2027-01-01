import type { NextConfig } from 'next'
import { reactAliases, repoRootPath } from './react-resolution.mjs'

const webpackAliases = Object.fromEntries(Object.entries(reactAliases).map(([key, value]) => [
  key,
  typeof value === 'string' ? value : value.default,
]))

// Files served under names that do not change when their bytes do, so a browser may keep them for a
// while and never for good: no `immutable`. A day for the faces and the pictures. Ten minutes for
// the stylesheet that names the faces, so a new face is asked for soon after it ships. Everything
// else, the page and /api/snapshot above all, keeps Next's own headers and is not stored.
const DAY = 'public, max-age=86400'
const TEN_MINUTES = 'public, max-age=600'

const config: NextConfig = {
  cacheComponents: false,
  // The catalog package ships TypeScript and this repo is not an npm workspace,
  // so Turbopack does not transpile it unless it is named here.
  transpilePackages: ['@kickoff/catalog', '@kickoff/demo'],
  // NextConfig.agentRules, next/dist/server/config-shared.d.ts (Next 16.4.1).
  // The default writes AGENTS.md beside this config when next dev sees an agent.
  // The repository root AGENTS.md stays the authority, so this stays off.
  agentRules: false,
  // N1 set this to web/ so the sibling package stayed its own project. N2 imports
  // shared modules from ../src, and Turbopack resolves only files inside `root`.
  // The repo root is the smallest directory that contains both web/ and src/.
  // It is not set any higher: a parent directory would pull unrelated trees into
  // the module graph. Aliases below keep a ../src import from selecting the repo
  // lock's React. They do not choose the copy the App Router renders.
  turbopack: {
    root: repoRootPath,
    resolveAlias: reactAliases,
  },
  // The snapshot route reads ../src/data at runtime, and the layout reads
  // generated files through process.cwd(). Both are outside a static import.
  // Next's file trace, read 2026-10-19, uses the project directory unless this
  // root is widened, and includes are globs from that project.
  // https://nextjs.org/docs/app/api-reference/config/next-config-js/output
  outputFileTracingRoot: repoRootPath,
  outputFileTracingIncludes: {
    '/': ['./generated/theme-boot.txt', './generated/shell.css', '../src/data/fixtures.json', '../src/data/meta.json', '../src/data/standings.json'],
    '/api/snapshot': ['../src/data/fixtures.json', '../src/data/meta.json', '../src/data/standings.json'],
  },
  headers: async () => [
    { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: DAY }] },
    { source: '/photographs/:path*', headers: [{ key: 'Cache-Control', value: DAY }] },
    { source: '/faces.css', headers: [{ key: 'Cache-Control', value: TEN_MINUTES }] },
  ],
  webpack: (webpackConfig) => {
    const resolve = webpackConfig.resolve ?? {}
    const current = resolve.alias
    const alias = current && !Array.isArray(current) ? { ...current } : {}
    resolve.alias = { ...alias, ...webpackAliases }
    webpackConfig.resolve = resolve
    return webpackConfig
  },
}

export default config
