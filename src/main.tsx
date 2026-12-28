import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/yeseva-one'
import '@fontsource-variable/figtree'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './App'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
