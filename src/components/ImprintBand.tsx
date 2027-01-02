import { useRef, type ReactNode } from 'react'
import type { Lens } from '../lib/lens'
import type { Tab } from '../lib/urlCodecs'
import { BAND_HEIGHT_BOOT, useBandHeight } from '../lib/useBandHeight'
import { useServed, useSyncInPage } from '../lib/useWallWindow'
import { DisplayMenu } from './DisplayMenu'
import { LensSwitcher } from './LensSwitcher'
import { MotionControl } from './MotionControl'
import { Glyph, PlusFive } from './glyphs'
import { ServedNextLine } from './NextLine'
import { ProvenanceLine } from './ProvenanceLine'
import { TabNav } from './TabNav'

/** Black on Poster, Table and Moments. The Ledger band is paper stock on the
 *  typescript ground: the stock axis has paper and black, and paper is what
 *  restores the Ledger's voices under the nearest-stock rule. */
export function bandStock(tab: Tab, lens: Lens): 'black' | 'paper' {
  if (tab === 'table' || tab === 'moments') return 'black'
  return lens === 'ledger' ? 'paper' : 'black'
}

/**
 * One row, pinned: the lockup, the tabs, the sync line and the controls. The markup is the same
 * at every width, because a server cannot know the window, and src/shell.css draws what each
 * width has room for. Under 1280 px Theme and Layout are in Display's menu, and under 820 px the
 * sync line is in the page (`PageSync`).
 */
export function ImprintBand({
  version,
  tab,
  lens,
  tabs,
  onSelectTab,
  onSelectLens,
  themeLabel,
  onToggleTheme,
  motionLabel,
  onToggleMotion,
  serveNext = false,
}: {
  version: string
  tab: Tab
  lens: Lens
  tabs?: ReadonlyArray<{ key: Tab; label: string }>
  onSelectTab: (tab: Tab) => void
  onSelectLens: (lens: Lens) => void
  themeLabel: ReactNode
  onToggleTheme: () => void
  motionLabel: ReactNode
  onToggleMotion: (() => void) | null
  /** Print the next kickoff in a server's HTML (ServedNextLine). It needs the request's clock. */
  serveNext?: boolean
}) {
  const stock = bandStock(tab, lens)
  // The band is pinned. What pins below it reads the height measured here.
  const band = useRef<HTMLElement>(null)
  useBandHeight(band)
  const served = useServed()
  return (
    <header
      ref={band}
      className="imprint-band"
      data-stock={stock}
      data-ground={stock === 'paper' ? 'typescript' : 'black'}
      data-moments-background="header"
    >
      {/* The +5 is the imprint's mark, set beside the name. It is a picture, not a control. */}
      <div className="wordmark">
        <div className="wordmark-type">
          <span className="wordmark-name">Kickoff</span>
          <span className="wordmark-strap" data-voice="pitch">Brooklyn · ET</span>
        </div>
        <PlusFive />
      </div>
      <TabNav tab={tab} onSelect={onSelectTab} tabs={tabs} />
      {/* Over the gallery wall the Fixtures page prints the next kickoff here (NextLine). */}
      <div className="imprint-lines">
        <ProvenanceLine version={version} />
        {serveNext && served && tab === 'fixtures' && lens === 'poster' && <ServedNextLine />}
      </div>
      <div className="imprint-controls" data-imprint-row="controls">
        {onToggleMotion ? <MotionControl label={motionLabel} onToggle={onToggleMotion} />
          : <fieldset disabled className="contents"><MotionControl label={motionLabel} onToggle={() => {}} /></fieldset>}
        <button type="button" className="imprint-hit theme-toggle" onClick={onToggleTheme}>
          <span className="theme-disc" aria-hidden="true"><Glyph name="moon" /></span>
          <span className="imprint-name">{themeLabel}</span>
        </button>
        <span className="lens-label" aria-hidden="true">Layout</span>
        <LensSwitcher lens={lens} onSelect={onSelectLens} />
        <DisplayMenu version={version} lens={lens} onSelectLens={onSelectLens} onToggleTheme={onToggleTheme} onToggleMotion={onToggleMotion} />
      </div>
    </header>
  )
}

/**
 * The sync line in the page, under 820 px, where the band has no room for it: directly under
 * the band, on the band's stock, and it scrolls away. The Table's is under the Register's title
 * (RegisterCover), and the phone wall's under its day markers (PosterRack).
 */
export function PageSync({ version, tab, lens }: { version: string; tab: Tab; lens: Lens }) {
  if (!useSyncInPage() || tab === 'table') return null
  return <div className="page-sync" data-stock={bandStock(tab, lens)} data-moments-background="sync"><ProvenanceLine version={version} /></div>
}

/** For a shell whose band arrives as the server's HTML: rendered directly after the band,
 *  so the band is measured before the app runs. The Vite shells render the band
 *  themselves, measure it before their first paint, and need none. */
export function BandHeightBoot() {
  return <script data-kickoff-band="" dangerouslySetInnerHTML={{ __html: BAND_HEIGHT_BOOT }} />
}

/** Disk editions have no motion controller, storage listener or preference writer. */
export function useStillMotion() {
  return { motion: 'off' as const, toggle: null }
}
