import { flushSync } from 'react-dom'
import { acoes, useEstado } from '../lib/estado'
import './TrocaVersao.css'

const VERSOES = [1, 2, 3] as const

/**
 * Escolha provisória entre os layouts. Quando um deles for o definitivo, apagar este componente,
 * os usos dele (Estrutura, App2, App3, Ajustes), o campo `ajustes.visual` e as telas do layout que sair.
 */
export function TrocaVersao({ grande }: { grande?: boolean }) {
  const visual = useEstado((e) => e.ajustes.visual)
  const trocar = (v: 1 | 2 | 3, el: HTMLElement) => {
    if (v === visual) return
    const mudar = () => flushSync(() => acoes.ajustar({ visual: v }))
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { mudar(); return }
    const r = el.getBoundingClientRect()
    const raiz = document.documentElement
    raiz.style.setProperty('--troca-x', `${r.left + r.width / 2}px`)
    raiz.style.setProperty('--troca-y', `${r.top + r.height / 2}px`)
    raiz.dataset.trocando = ''
    document.startViewTransition(mudar).finished.finally(() => { delete raiz.dataset.trocando })
  }
  return (
    <div className={`troca ${grande ? 'troca-grande' : ''}`} role="group" aria-label="Versão do app" data-visual={visual}>
      {VERSOES.map((v) => (
        <button key={v} type="button" aria-pressed={v === visual} aria-label={`Versão ${v}`} onClick={(e) => trocar(v, e.currentTarget)}>
          {grande ? `Versão ${v}` : `V${v}`}
        </button>
      ))}
    </div>
  )
}
