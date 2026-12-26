import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useNow } from './lib/useNow'
import { useCanonicalSearch, useUrlState } from './lib/useUrlState'
import { encodeTab, parseTab, type Tab } from './lib/urlCodecs'
import { DEFAULT_LENS, encodeLens, parseLens } from './lib/lens'
import { useMotionController } from './lib/useMotionController'
import { useThemeController } from './lib/useThemeController'
import { ImprintBand, PageSync, useStillMotion } from './components/ImprintBand'
import { FixturesPage } from './components/FixturesPage'
import { TablePage } from './components/TablePage'
import { StalenessBanner } from './components/StalenessBanner'
import { ViewBoundary } from './components/ViewBoundary'
import './index.css'

const useEditionMotion = import.meta.env.MODE === 'offline' ? useStillMotion : useMotionController

const OFFLINE_TABS: ReadonlyArray<{ key: Tab; label: string }> = [
  { key: 'fixtures', label: 'Fixtures' },
  { key: 'table', label: 'Table' },
]

/**
 * Fixtures and Table only. `?tab=moments` renders Fixtures and does not rewrite the URL.
 * The "Offline snapshot" line sits outside the band, under the old-data warning, in the route that
 * goes inert under an open book. Both stand outside the boundary, so a view that fails keeps them.
 * The tab list is the only other difference: Moments is not on this page.
 */
export function OfflineApp() {
  const { today } = useNow()
  const [tab, setTab] = useUrlState<Tab>('tab', 'fixtures', encodeTab, parseTab, 'push')
  const [lens, setLens] = useUrlState('lens', DEFAULT_LENS, encodeLens, parseLens, 'replace')
  useCanonicalSearch(today)
  const { theme, toggle } = useThemeController(lens)
  const { motion, toggle: toggleMotion } = useEditionMotion()
  const shown = tab === 'table' ? 'table' : 'fixtures'

  return (
    <>
    <ImprintBand
      version={__APP_VERSION__}
      tab={shown}
      lens={lens}
      tabs={OFFLINE_TABS}
      onSelectTab={setTab}
      onSelectLens={setLens}
      onToggleTheme={toggle}
      themeLabel={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      onToggleMotion={toggleMotion}
      motionLabel={motion === 'off' ? 'Start motion' : 'Stop motion'}
    />
    <div className="page-measure" data-measure={shown === 'table' ? 'register' : 'poster'} data-ground={shown === 'table' ? 'black' : lens === 'ledger' ? 'typescript' : 'pulp'}>
      <PageSync version={__APP_VERSION__} tab={shown} lens={lens} />
      <div data-moments-background="route">
        <StalenessBanner strip />
        <p data-offline-snapshot="" className="label-caps mb-4 text-xs text-ink-muted">Offline snapshot</p>
        <ViewBoundary key={`${shown}:${lens}`}>
          {shown === 'table' ? <TablePage version={__APP_VERSION__} /> : <FixturesPage today={today} lens={lens} motion={motion} toggleMotion={toggleMotion} onRegister={() => setTab('table')} version={__APP_VERSION__} />}
        </ViewBoundary>
      </div>
    </div>
    </>
  )
}

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <OfflineApp />
    </StrictMode>,
  )
}
