import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import pkg from '../../package.json'
import { ImprintBand } from '../../src/components/ImprintBand'
import { RequestClock } from '../../src/lib/RequestClock'
import { clockSnapshotAt } from '../../src/lib/clock'
import Home from '../app/page'

// The page's real HTML. Where the line is drawn, and that it takes its room, is measured in a real
// browser by web/scripts/first-wall.mjs.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
const snapshot = clockSnapshotAt(Date.parse('2026-09-14T16:00:00Z'))
const html = (node: ReactElement) => renderToStaticMarkup(<RequestClock snapshot={snapshot}>{node}</RequestClock>)
const band = (page: string) => /<header[\s\S]*<\/header>/.exec(page)?.[0]
const page = async (query: Record<string, string>) => band(html(await Home({ searchParams: Promise.resolve(query) })))

it("asks the shared band for the next kickoff, and prints nothing in the band that the shared one does not", async () => {
  const shared = (serveNext: boolean) => html(<ImprintBand version={pkg.version} tab="fixtures" lens="poster" serveNext={serveNext}
    onSelectTab={() => {}} onSelectLens={() => {}} onToggleTheme={() => {}} onToggleMotion={() => {}}
    themeLabel={<><span className="theme-when-light">Dark mode</span><span className="theme-when-dark">Light mode</span></>}
    motionLabel={<><span className="motion-when-on">Stop motion</span><span className="motion-when-off">Start motion</span></>} />)
  expect(await page({})).toBe(shared(true))
  expect(shared(true)).toContain('data-next-fixture=')
  expect(shared(false)).not.toContain('next-line')
})

it('has the line only where the gallery wall can hang', async () => {
  const elsewhere: Record<string, string>[] = [{ lens: 'ledger' }, { tab: 'table' }, { tab: 'moments' }]
  for (const query of elsewhere) expect(await page(query)).not.toContain('next-line')
})
