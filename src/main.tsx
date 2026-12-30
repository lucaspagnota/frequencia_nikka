import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/yeseva-one'
import '@fontsource-variable/figtree'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/unbounded'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './App'
import { atualizarSozinho } from './lib/atualizar'

atualizarSozinho()
// pede ao aparelho para não apagar o diário quando faltar espaço
void navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
