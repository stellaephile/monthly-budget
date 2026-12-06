import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { store } from './lib/store'
store.load()
createRoot(document.getElementById('root')!).render(<App />)
