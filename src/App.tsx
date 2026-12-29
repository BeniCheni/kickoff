import { useEffect, useState, type ReactNode } from 'react'
import { useNow } from './lib/useNow'
import { useUrlState, useCanonicalSearch } from './lib/useUrlState'
import { encodeTab, parseTab } from './lib/urlCodecs'
import { DEFAULT_LENS, encodeLens, parseLens, type Lens } from './lib/lens'
import { useMotionController } from './lib/useMotionController'
import { useThemeController } from './lib/useThemeController'
import { ImprintBand, PageSync, useStillMotion } from './components/ImprintBand'
import type { Tab } from './components/TabNav'
import { FixturesPage } from './components/FixturesPage'
import type { BookEditions } from './components/OpenedBook'
import { MomentsPage } from './components/MomentsPage'
import { TablePage } from './components/TablePage'
import { StalenessBanner } from './components/StalenessBanner'
import { MOMENTS } from './lib/moments'
import type { GalleryMoment } from './lib/momentsGallery'
import type { StorageAccess } from './lib/momentsSaved'
import { MomentsPlayerBoundary } from './components/MomentsPlayerHost'
import { MomentsSessionBoundary, MomentsSessionProvider, useMomentsSession } from './components/MomentsSessionProvider'
import { ViewBoundary } from './components/ViewBoundary'
import type { MomentsPlayability } from './lib/momentsPlayability'
import type { MomentsPlayerFactory } from './lib/momentsPlayer'

const useEditionMotion = import.meta.env.MODE === 'single' ? useStillMotion : useMotionController

// Browse to Apply (Living Editions, step 3) is off in every build unless VITE_EDITIONS=on is set as it
// is built, and this is the one place that reads it. The import is dynamic and inside the condition, so
// a build with the switch off ships neither the feature's code nor its pictures. If the chunk cannot be
// loaded the book is the one everybody has.
const editionsChunk: Promise<BookEditions | undefined> | undefined = import.meta.env.VITE_EDITIONS === 'on'
  ? import('./components/Editions').then(({ editions }) => editions, () => undefined) : undefined
function useBookEditions(): BookEditions | null | undefined {
  const [editions, setEditions] = useState<BookEditions | null | undefined>(editionsChunk && null)
  useEffect(() => { void editionsChunk?.then(setEditions) }, [])
  return editions
}

// A route-level seam allows the isolated harness to exercise the real shell and boundary.
function MomentsRouteBoundary({ boundaryKey, children }: { boundaryKey: string; children: ReactNode }) {
  const session = useMomentsSession()!
  return <ViewBoundary key={boundaryKey} onFailure={() => session.dispatch({ type: 'leave' })}
    allowRetry>{children}</ViewBoundary>
}

export default function App({ momentsEdition = MOMENTS, momentsStorage, momentsRoute, momentsPlayer, momentsPlayability, momentsPlayerFault = false }: {
  momentsEdition?: readonly GalleryMoment[]
  momentsStorage?: StorageAccess
  momentsRoute?: ReactNode
  momentsPlayability?: MomentsPlayability
  momentsPlayer?: MomentsPlayerFactory
  momentsPlayerFault?: boolean
} = {}) {
  const { today } = useNow()

  // `/` is Fixtures; Table and Moments use `?tab=`. The header and tab row persist
  // across all three, so each view is always one tap from the others. Tab switches push a
  // history entry — Back returns to the previous tab, not out of the site.
  const [tab, setTab] = useUrlState<Tab>(
    'tab', 'fixtures',
    encodeTab, parseTab,
    'push',
  )

  // The lens is a view preference, not navigation — replace history, default omitted.
  const [lens, setLens] = useUrlState<Lens>('lens', DEFAULT_LENS, encodeLens, parseLens, 'replace')

  useCanonicalSearch(today)
  const { theme, toggle } = useThemeController(lens)
  const { motion, toggle: toggleMotion } = useEditionMotion()
  const editions = useBookEditions()

  return (
    <>
    <ImprintBand
      version={__APP_VERSION__}
      tab={tab}
      lens={lens}
      onSelectTab={setTab}
      onSelectLens={setLens}
      onToggleTheme={toggle}
      themeLabel={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      onToggleMotion={toggleMotion}
      motionLabel={motion === 'off' ? 'Start motion' : 'Stop motion'}
    />
    <div className="page-measure" data-measure={tab === 'moments' ? 'moments' : tab === 'table' ? 'register' : 'poster'} data-ground={tab === 'table' || tab === 'moments' ? 'black' : lens === 'ledger' ? 'typescript' : 'pulp'}>
      <PageSync version={__APP_VERSION__} tab={tab} lens={lens} />

      {/* The Moments visit owner (Decision 1) is mounted once and never keyed, whatever the tab,
          so the visit survives tab and lens changes — but only the Moments route sits under it.
          Fixtures and Table render outside both Moments boundaries: an owner failure cannot take
          the shell or another tab down, and their error paths stay exactly what main renders. */}
      <MomentsSessionBoundary active={tab === 'moments'}>
        <MomentsSessionProvider edition={momentsEdition} tab={tab} storage={momentsStorage} playability={momentsPlayability}>
          {tab === 'moments' && <div data-moments-background="route"><MomentsRouteBoundary boundaryKey={`${tab}:${lens}`}>
            <StalenessBanner strip />
            {momentsRoute ?? <MomentsPage />}
          </MomentsRouteBoundary></div>}
          <MomentsPlayerBoundary factory={momentsPlayer} fault={momentsPlayerFault} />
        </MomentsSessionProvider>
      </MomentsSessionBoundary>

      {tab !== 'moments' && <div data-moments-background="route"><ViewBoundary key={`${tab}:${lens}`}>

        <StalenessBanner strip />

        {tab === 'table' ? <TablePage version={__APP_VERSION__} /> : <FixturesPage today={today} lens={lens} motion={motion} toggleMotion={toggleMotion} onRegister={() => setTab('table')} version={__APP_VERSION__} editions={editions} />}
      </ViewBoundary></div>}
    </div>
    </>
  )
}
