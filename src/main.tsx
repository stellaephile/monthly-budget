import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'
import { store } from './lib/store'
store.load()
// Home-screen apps on iPhone resume without reloading: check for a new version each time the app comes to the front, and reload into it.
registerSW({ immediate: true, onRegisteredSW(_u, r) { if (!r) return; const check = () => { if (document.visibilityState === 'visible') r.update().catch(() => {}) }; document.addEventListener('visibilitychange', check); setInterval(check, 30 * 60 * 1000) } })
createRoot(document.getElementById('root')!).render(<App />)
