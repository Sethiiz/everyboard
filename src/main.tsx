import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito-sans/index.css'
import { App } from './app/App'
import './styles/base.css'
import './styles/board.css'
import './styles/bars.css'
import './styles/home.css'

const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
