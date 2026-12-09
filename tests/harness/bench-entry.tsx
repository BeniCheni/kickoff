import { createRoot } from 'react-dom/client'
import { Bench, BenchFrame } from './Bench'
import '../../src/index.css'

const params = new URLSearchParams(location.search)
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
// The measured frame keeps Chrome's long animation frames, with the scripts that ran in
// them, so a governor's report can say what ran in its first second. Safari has none.
if (params.get('bench') === 'frame' && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
  const kept: PerformanceEntry[] = []
  ;(window as unknown as { benchLongFrames: PerformanceEntry[] }).benchLongFrames = kept
  new PerformanceObserver(list => { kept.push(...list.getEntries()) }).observe({ type: 'long-animation-frame', buffered: true })
}
createRoot(document.getElementById('root')!).render(params.get('bench') === 'frame' ? <BenchFrame /> : <Bench />)
