'use client'

import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import pkg from '../../package.json'
import { BandHeightBoot, ImprintBand, PageSync } from '../../src/components/ImprintBand'
import { MomentsEmpty } from '../../src/components/MomentsEmpty'
import { StalenessBanner } from '../../src/components/StalenessBanner'
import { ViewBoundary } from '../../src/components/ViewBoundary'
import { PAGE_OWNED } from './boot'
import { MomentsRegion } from './moments/region'
import type { CatalogMode, MomentsPayload } from '../lib/catalog/types'
import { FixturesPage } from '../../src/components/FixturesPage'
import { TablePage } from '../../src/components/TablePage'
import { DEFAULT_LENS, encodeLens, parseLens } from '../../src/lib/lens'
import { useMotionController } from '../../src/lib/useMotionController'
import { useThemeController } from '../../src/lib/useThemeController'
import { useNow } from '../../src/lib/useNow'
import { SearchContext, useCanonicalSearch, useUrlState } from '../../src/lib/useUrlState'
import { useSearchParams } from 'next/navigation'
import { useWatchNavigation, WatchNavigationProvider, useIgnoredWatchScrub } from './moments/watch-url'
import { encodeTab, parseTab, type Tab } from '../../src/lib/urlCodecs'

/** Empty until N5 mounts the Privacy & terms link. Renders no element. */
export function PrivacyFoot() {
  return null
}

const never = () => () => {}

/**
 * The request's search, for as long as it is the only address there is: in the server's HTML and
 * in the render that hydrates it, which must agree. After that the browser's own address is the
 * truth, as it is in the Vite app, and the provider says nothing. A view that mounts later (the
 * Table, another lens, a page the reader comes back to) then starts from the address it is
 * opened at. Given the request's search for the whole visit, it started from the address the
 * visit began at, and lost the league, filters or week chosen since (issue 360).
 */
function useRequestSearch(search: string): string | null {
  return useSyncExternalStore(never, () => null, () => search)
}

export function Shell({
  search,
  moments = { state: 'skipped' },
  catalogMode = 'closed',
  serveNext = false,
}: {
  search: string
  moments?: MomentsPayload
  catalogMode?: CatalogMode
  /** The page asks for the next kickoff in the band's HTML, so that its room is there from the first paint. */
  serveNext?: boolean
}) {
  const requested = useRequestSearch(search)
  // Tells the page's own script that its scripts have come (LATE_BOOT), before anything is painted.
  useLayoutEffect(() => { document.dispatchEvent(new Event(PAGE_OWNED)) }, [])
  // A page that was marked late shows the server's books until the wall hangs. React learns of the window,
  // and hangs the wall, as these effects run, so the mark goes now and not a frame before.
  useEffect(() => { document.documentElement.removeAttribute('data-app-late') }, [])
  return <SearchContext.Provider value={requested}><WatchNavigationProvider><ShellInner moments={moments} catalogMode={catalogMode} serveNext={serveNext} /></WatchNavigationProvider></SearchContext.Provider>
}

function ShellInner({ moments, catalogMode, serveNext }: { moments: MomentsPayload; catalogMode: CatalogMode; serveNext: boolean }) {
  const { today } = useNow()
  const [, setTab] = useUrlState('tab', 'fixtures', encodeTab, parseTab, 'push')
  const params = useSearchParams()
  const tab = parseTab(params.get('tab') ?? '')
  const liveSearch = params.size ? `?${params}` : ''
  const [lens, setLens] = useUrlState('lens', DEFAULT_LENS, encodeLens, parseLens, 'replace')
  const navigate = useWatchNavigation()
  useCanonicalSearch(today)
  useIgnoredWatchScrub()
  const { toggle } = useThemeController(lens)
  const { motion, toggle: toggleMotion } = useMotionController()
  // Where the gallery is closed the tab is one page with nothing to ask the server for, and it is
  // gone to as the Table is, and as the public site goes to it.
  const closed = moments.state === 'closed'
  function onSelect(next: Tab) {
    if (closed) { setTab(next); return }
    const currentWatch = new URLSearchParams(window.location.search).get('watch')
    const enteringMoments = next === 'moments' && tab !== 'moments'
    const leavingWithWatch = tab === 'moments' && next !== 'moments' && currentWatch !== null
    const ignoredWatch = tab !== 'moments' && currentWatch !== null && next !== 'moments'
    if (enteringMoments || leavingWithWatch || ignoredWatch) {
      navigate(next, next === 'moments' ? currentWatch : null)
      return
    }
    setTab(next)
  }

  return (
    <>
    <ImprintBand
      version={pkg.version}
      tab={tab}
      lens={lens}
      onSelectTab={onSelect}
      onSelectLens={setLens}
      onToggleTheme={toggle}
      themeLabel={(
        <>
          <span className="theme-when-light">Dark mode</span>
          <span className="theme-when-dark">Light mode</span>
        </>
      )}
      onToggleMotion={toggleMotion}
      motionLabel={(
        <>
          <span className="motion-when-on">Stop motion</span>
          <span className="motion-when-off">Start motion</span>
        </>
      )}
      serveNext={serveNext}
    />
    <BandHeightBoot />
    <div className="page-measure" data-measure={tab === 'moments' ? 'moments' : tab === 'table' ? 'register' : 'poster'} data-ground={tab === 'table' || tab === 'moments' ? 'black' : lens === 'ledger' ? 'typescript' : 'pulp'}>
      <PageSync version={pkg.version} tab={tab} lens={lens} />
      {tab === 'moments' && moments.state !== 'closed' ? <ViewBoundary key={tab}><StalenessBanner strip /><MomentsRegion moments={moments} catalogMode={catalogMode} search={liveSearch} /></ViewBoundary> : (
        <div data-moments-background="route"><ViewBoundary key={`${tab}:${lens}`}>
          <StalenessBanner strip />
          {tab === 'table' ? <TablePage version={pkg.version} /> : tab === 'moments' ? <MomentsEmpty /> : <FixturesPage today={today} lens={lens} motion={motion} toggleMotion={toggleMotion} onRegister={() => onSelect('table')} version={pkg.version} />}
        </ViewBoundary></div>
      )}
      <PrivacyFoot />
    </div>
    </>
  )
}
