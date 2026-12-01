import { createRoot } from 'react-dom/client'
import { Bench, BenchFrame } from './Bench'
import '../../src/index.css'

const params = new URLSearchParams(location.search)
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
createRoot(document.getElementById('root')!).render(params.get('bench') === 'frame' ? <BenchFrame /> : <Bench />)
