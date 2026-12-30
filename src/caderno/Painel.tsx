import { useEffect, useRef, type ReactNode } from 'react'
import { useSegueTeclado } from '../estudo/useSegueTeclado'
import { useVoltarFecha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import './caderno.css'

/** Formulário de tela cheia, com o botão de salvar sempre à vista acima do teclado. Existe só enquanto está aberto. */
export function Painel({ titulo, aoFechar, aoSalvar, pode, recuperado, aoLimpar, children }: {
  titulo: string; aoFechar: () => void; aoSalvar: () => void
  /** false enquanto falta algo indispensável */
  pode: boolean
  recuperado: boolean; aoLimpar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useVoltarFecha(true, aoFechar)
  useSegueTeclado(ref, true)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className="cad-painel" aria-label={titulo} onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); aoFechar() } }}>
      <header className="cad-painel-topo">
        <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="fechar" /></button>
        <h2 className="titulo-2" tabIndex={-1} autoFocus>{titulo}</h2>
        <button type="button" className="cad-painel-salvar" disabled={!pode} onClick={aoSalvar}><Icone nome="certo" tamanho={20} />Salvar</button>
      </header>
      <div className="cad-painel-corpo">
        {recuperado && <p className="cad-painel-rascunho">Continuando de onde você parou.<button type="button" onClick={aoLimpar}>Limpar</button></p>}
        {children}
      </div>
    </dialog>
  )
}

export function Campo({ rotulo, dica, children }: { rotulo: string; dica?: string; children: ReactNode }) {
  return <label className="cad-campo"><span className="cad-rotulo">{rotulo}{dica && <small>{dica}</small>}</span>{children}</label>
}
