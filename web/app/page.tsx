import { headers } from 'next/headers'
import { parseLens } from '../../src/lib/lens'
import { parseTab, searchParamsToQuery } from '../../src/lib/urlCodecs'
import { requestStorageOrigin } from '../lib/catalog/origin'
import { momentsClosed, momentsFor, tabIsMoments, watchIdFrom } from '../lib/catalog/request'
import { warnCatalogRead, warnMomentsClosed } from '../lib/catalog/failure'
import { CatalogReadError, type MomentsPayload } from '../lib/catalog/types'
import { loadMomentsRead } from '../lib/moments-read'
import { FACES_SHOW, facesHold } from './boot'
import { Shell } from './shell'

// Tailwind boundary probe (never applied): outline-[#bada71]
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const entries: [string, string | readonly string[]][] = []
  for (const [key, value] of Object.entries(raw)) {
    if (value !== undefined) entries.push([key, value])
  }
  const search = searchParamsToQuery(entries)
  const catalogMode = process.env.KICKOFF_CATALOG === 'stub' && process.env.VERCEL_ENV !== 'production' ? 'stub' : 'closed'
  const origin = requestStorageOrigin(await headers())
  const moments = await momentsPayload(search, origin)
  return <>
    <script data-kickoff-faces="" dangerouslySetInnerHTML={{ __html: facesHold(firstFaces(search)) }} />
    <Shell search={search} moments={moments} catalogMode={catalogMode} serveNext />
    <script data-kickoff-faces="" dangerouslySetInnerHTML={{ __html: FACES_SHOW }} />
  </>
}

/** The faces of this page's first screen that the layout does not preload (facesHold). */
function firstFaces(search: string) {
  const params = new URLSearchParams(search), tab = parseTab(params.get('tab') ?? '')
  const sync = '1em "Kickoff Mono Text"', title = '1em "Kickoff Display"', aside = 'italic 1em "Libre Caslon Text"'
  if (tab === 'table') return [sync, title]
  return tab === 'fixtures' && parseLens(params.get('lens')) === 'poster' ? [sync, aside, title] : [sync]
}

async function momentsPayload(search: string, origin: string | null): Promise<MomentsPayload> {
  // Before the tab is looked at, so the browser knows from any page that the tab is closed, and
  // before anything that could read: no catalog, no sample audience, no database.
  if (momentsClosed({ VERCEL_ENV: process.env.VERCEL_ENV, KICKOFF_MOMENTS: process.env.KICKOFF_MOMENTS })) {
    warnMomentsClosed()
    return { state: 'closed' }
  }
  if (!tabIsMoments(search)) return { state: 'skipped' }
  try {
    const read = await loadMomentsRead(search)
    return momentsFor(search, () => read.catalog, origin, read.demo, read.similar)
  } catch (error) {
    warnCatalogRead(error)
    const preview = error instanceof CatalogReadError ? error.preview : false
    return { state: 'unavailable', preview, watchId: watchIdFrom(search) }
  }
}
