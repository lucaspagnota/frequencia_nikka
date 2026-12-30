import { useRef, type ReactNode } from 'react'
import { calmo } from '../v2/movimento'

export interface Aba { id: string; nome: string; corpo: ReactNode }

/** Todos os assuntos à vista; um de cada vez abre embaixo, para não precisar rolar. */
export function Abas3({ abas, atual, aoMudar, rotulo }: { abas: Aba[]; atual: string; aoMudar: (id: string) => void; rotulo: string }) {
  const lista = useRef<HTMLDivElement>(null)
  const i = Math.max(0, abas.findIndex((a) => a.id === atual))
  const ir = (n: number) => {
    const alvo = (n + abas.length) % abas.length
    aoMudar(abas[alvo].id)
    lista.current?.querySelectorAll<HTMLElement>('button')[alvo].focus({ preventScroll: true })
  }
  return (
    <div className="abas3">
      <div className="abas3-lista" role="tablist" aria-label={rotulo} ref={lista}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
          e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation()
          ir(i + (e.key === 'ArrowRight' ? 1 : -1))
        }}>
        {abas.map((a) => (
          <button key={a.id} type="button" role="tab" id={`aba-${a.id}`} aria-selected={a.id === abas[i].id} aria-controls="aba-corpo" tabIndex={a.id === abas[i].id ? 0 : -1} onClick={() => aoMudar(a.id)}>{a.nome}</button>
        ))}
      </div>
      <div className="abas3-corpo" id="aba-corpo" role="tabpanel" aria-labelledby={`aba-${abas[i].id}`} key={abas[i].id} data-calmo={calmo() || undefined}>{abas[i].corpo}</div>
    </div>
  )
}
