import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Icone } from './Icone'
import './Aviso.css'

interface AvisoAtivo { id: number; texto: string; desfazer?: () => void }
let atual: AvisoAtivo | null = null
let proximo = 1
const ouvintes = new Set<() => void>()
const mudar = (a: AvisoAtivo | null) => { atual = a; ouvintes.forEach((f) => f()) }

/** Mostra um aviso curto. O novo substitui o anterior. Devolve como fechá-lo antes do tempo. */
export function avisar(texto: string, { desfazer }: { desfazer?: () => void } = {}) {
  const id = proximo++
  mudar({ id, texto, desfazer })
  return () => { if (atual?.id === id) mudar(null) }
}

/** Montar uma vez, na raiz do app. */
export function Avisos() {
  const aviso = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => atual)
  const ref = useRef<HTMLDivElement>(null)
  const tempo = useRef<ReturnType<typeof setTimeout>>(undefined)
  const contar = () => {
    clearTimeout(tempo.current)
    if (aviso) tempo.current = setTimeout(() => mudar(null), aviso.desfazer ? 7000 : 4000)
  }

  useEffect(() => {
    const el = ref.current
    // popover manual: aparece também por cima de uma folha aberta
    if (aviso && el?.showPopover) {
      if (el.matches(':popover-open')) el.hidePopover()
      el.showPopover()
    }
    contar()
    return () => clearTimeout(tempo.current)
  }, [aviso]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="so-leitor" style={{ position: 'fixed', top: 0 }} role="status">{aviso?.texto}</div>
      {aviso && (
        <div key={aviso.id} ref={ref} className="aviso" popover="manual"
          onPointerEnter={() => clearTimeout(tempo.current)} onPointerLeave={contar}
          onFocus={() => clearTimeout(tempo.current)} onBlur={contar}>
          <span>{aviso.texto}</span>
          {aviso.desfazer && (
            <button type="button" className="aviso-desfazer" onClick={() => { aviso.desfazer?.(); mudar(null) }}>Desfazer</button>
          )}
          <button type="button" className="aviso-fechar" aria-label="Dispensar aviso" onClick={() => mudar(null)}><Icone nome="fechar" tamanho={18} /></button>
        </div>
      )}
    </>
  )
}
