import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/yeseva-one'
import '@fontsource-variable/figtree'
import '@fontsource/cinzel-decorative/latin-700.css'
import '@fontsource/cinzel-decorative/latin-900.css'
import '@fontsource/almendra/latin-400.css'
import '@fontsource/almendra/latin-700.css'
import '@fontsource-variable/unbounded'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './App'
import { atualizarSozinho } from './lib/atualizar'
import { estrearMistica } from './lib/mistica'

atualizarSozinho()
estrearMistica()
// pede ao aparelho para não apagar o diário quando faltar espaço
void navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
