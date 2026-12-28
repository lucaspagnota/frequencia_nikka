import { registerSW } from 'virtual:pwa-register'
import { podeRecarregar } from './podeRecarregar'

const UMA_HORA = 60 * 60 * 1000
const ABERTURA = 12_000

/**
 * O app se atualiza sozinho, sem perguntar: a versão nova entra logo ao abrir, antes de a pessoa mexer,
 * ou quando o app vai para segundo plano. Nunca recarrega no meio de um uso.
 */
export function atualizarSozinho(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return

  let pendente = false
  let mexeu = false
  let abriuEm = performance.now()

  const tentar = () => {
    if (!pendente) return
    const livre = podeRecarregar({
      escondido: document.visibilityState === 'hidden',
      mexeu,
      desdeQueAbriu: performance.now() - abriuEm,
      abertura: ABERTURA,
      rota: location.hash.slice(1),
      folhaAberta: document.querySelector('dialog[open]') !== null,
    })
    if (!livre) return
    pendente = false
    void trocar(true)
  }

  const trocar = registerSW({
    immediate: true,
    onNeedRefresh() { pendente = true; tentar() },
    onRegisteredSW(_url, registro) {
      if (!registro) return
      const conferir = () => { if (navigator.onLine && !registro.installing) registro.update().catch(() => {}) }
      setInterval(conferir, UMA_HORA)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') conferir()
      })
    },
  })

  for (const evento of ['pointerdown', 'keydown']) addEventListener(evento, () => { mexeu = true }, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { mexeu = false; abriuEm = performance.now() }
    // depois dos outros ouvintes, que gravam o que estava sendo escrito
    setTimeout(tentar)
  })
}
