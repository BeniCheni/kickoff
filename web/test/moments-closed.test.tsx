import { readFileSync } from 'node:fs'
import type { DemoSocial } from '@kickoff/demo'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MomentsEmpty } from '../../src/components/MomentsEmpty'
import { clockSnapshotAt } from '../../src/lib/clock'
import type { Shell } from '../app/shell'
import { readCatalog } from '../lib/catalog/read'
import { momentsClosed } from '../lib/catalog/request'

const read = vi.hoisted(() => vi.fn<(search: string) => Promise<unknown>>())
vi.mock('../lib/moments-read', () => ({ loadMomentsRead: read }))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: 'kickoff.example' }) }))

// What an open gallery would be given: the repo's synthetic records, as a hosted read returns them.
const file = (name: string) => readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8')
const records = readCatalog({ catalog: 'stub', stubFile: 'several.json', databaseUrl: undefined, vercelEnv: undefined }, () => file('catalog/several.json'))
const social = JSON.parse(file('demo/social.json')) as DemoSocial
const gallery = { catalog: { ...records, preview: false }, demo: social, similar: records.list.map(row => row.id) }
const comments = social.comments.filter(comment => records.list.some(row => row.id === comment.video_id))
const withheld = [...records.list.flatMap(row => [row.id, row.title]), ...comments.map(comment => comment.body)]

let warn: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  vi.resetModules()
  read.mockReset()
  read.mockResolvedValue(gallery)
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubEnv('KICKOFF_DATABASE_URL', ['postgres', '://', 'reader@db.example:6543/postgres'].join(''))
  vi.stubEnv('KICKOFF_DEMO', 'on')
})
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

/** The page for an address, as the server makes it: what the shell is given, which is all the browser
 *  is sent besides the HTML, and the HTML. */
async function request(params: Record<string, string | undefined>, env: { VERCEL_ENV?: string; KICKOFF_MOMENTS?: string }) {
  for (const key of ['VERCEL_ENV', 'KICKOFF_MOMENTS'] as const) vi.stubEnv(key, env[key])
  const { default: Home } = await import('../app/page')
  const { RequestClock } = await import('../../src/lib/RequestClock')
  const page = await Home({ searchParams: Promise.resolve(params) }) as ReactElement<{ children: ReactElement[] }>
  // Beside the shell there are only the page's own scripts, which the HTML below holds too.
  const [shell, ...more] = page.props.children.filter(child => child.type !== 'script') as ReactElement<Parameters<typeof Shell>[0]>[]
  expect(more).toEqual([])
  const html = () => renderToStaticMarkup(<RequestClock snapshot={clockSnapshotAt(Date.parse('2026-12-28T17:00:00Z'))}>{page}</RequestClock>)
  return { props: shell!.props, html }
}
const main = (html: string) => html.match(/<main[\s\S]*<\/main>/)?.[0]
const production = { VERCEL_ENV: 'production' }

it('is closed in production for every value but the one word, and nowhere else', () => {
  for (const KICKOFF_MOMENTS of [undefined, '', 'closed', 'Open', 'OPEN', ' open', 'open ', 'true', '1', 'on']) {
    expect(momentsClosed({ ...production, KICKOFF_MOMENTS }), String(KICKOFF_MOMENTS)).toBe(true)
    expect(momentsClosed({ VERCEL_ENV: 'preview', KICKOFF_MOMENTS })).toBe(false)
    expect(momentsClosed({ VERCEL_ENV: 'development', KICKOFF_MOMENTS })).toBe(false)
    expect(momentsClosed({ KICKOFF_MOMENTS })).toBe(false)
  }
  expect(momentsClosed({ ...production, KICKOFF_MOMENTS: 'open' })).toBe(false)
})

it("closed, shows the public site's page at every Moments address and reads nothing", async () => {
  const page = renderToStaticMarkup(<MomentsEmpty />)
  for (const params of [{ tab: 'moments' }, { tab: 'moments', watch: records.list[0]!.id }]) {
    const { props, html } = await request(params, production)
    expect(props.moments).toEqual({ state: 'closed' })
    expect(main(html())).toBe(page)
  }
  // The other tabs are told too, so the browser can go to Moments without asking the server.
  for (const params of [{}, { tab: 'table' }, { lens: 'ledger' }]) {
    const { props } = await request(params, production)
    expect(props.moments).toEqual({ state: 'closed' })
  }
  expect(read).not.toHaveBeenCalled()
})

it('says so once per process, with the setting and without its value or the address', async () => {
  await request({}, { ...production, KICKOFF_MOMENTS: 'opne' })
  await request({ tab: 'moments' }, { ...production, KICKOFF_MOMENTS: 'opne' })
  expect(warn.mock.calls).toEqual([['moments: closed, KICKOFF_MOMENTS is not open, nothing was read']])
})

it('open, reads the catalog, and a read that fails is unavailable, never an empty gallery', async () => {
  const open = { ...production, KICKOFF_MOMENTS: 'open' }
  const { props } = await request({ tab: 'moments' }, open)
  expect(read).toHaveBeenCalledTimes(1)
  expect(props.moments?.state).toBe('ready')
  read.mockRejectedValue(Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }))
  const failed = await request({ tab: 'moments' }, open)
  expect(failed.props.moments).toEqual({ state: 'unavailable', preview: false, watchId: null })
  expect(main(failed.html())).toContain('The gallery is unavailable.')
  expect(failed.html()).not.toContain('No moments curated yet.')
  expect(warn.mock.calls).toEqual([['catalog read: connection refused']])
})

it('outside production is what it was, whatever the setting says', async () => {
  for (const env of [{}, { VERCEL_ENV: 'preview' }, { VERCEL_ENV: 'preview', KICKOFF_MOMENTS: 'closed' }]) {
    read.mockClear()
    expect((await request({}, env)).props.moments).toEqual({ state: 'skipped' })
    expect(read).not.toHaveBeenCalled()
    expect((await request({ tab: 'moments' }, env)).props.moments?.state).toBe('ready')
    expect(read).toHaveBeenCalledTimes(1)
  }
  expect(warn).not.toHaveBeenCalled()
})

it('carries nothing of the catalog, the sample audience or the neighbours in a closed page', async () => {
  const open = await request({ tab: 'moments' }, { ...production, KICKOFF_MOMENTS: 'open' })
  expect(withheld.filter(word => !JSON.stringify(open.props).includes(JSON.stringify(word)))).toEqual([])
  const closed = await request({ tab: 'moments' }, production)
  expect(withheld.filter(word => (JSON.stringify(closed.props) + closed.html()).includes(word))).toEqual([])
})
