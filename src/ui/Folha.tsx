import { useEffect, useId, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { Icone } from './Icone'
import './Folha.css'

/* Histórico: cada folha aberta empilha uma entrada com o MESMO endereço (a rota por hash não muda),
   marcada em history.state.folha. Voltar tira a entrada e fecha a folha; fechar pela tela volta uma entrada. */
interface Aberta { id: string; fechar: () => void }
const pilha: Aberta[] = []
const marca = (): string | undefined => (history.state as { folha?: string } | null)?.folha

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const topo = marca()
    const i = topo ? pilha.findIndex((f) => f.id === topo) : -1
    pilha.slice(i + 1).reverse().forEach((f) => f.fechar())
    // sobra de uma folha que navegou para outra rota: pula para não gastar um "voltar" à toa
    if (topo && i < 0) history.back()
  })
}

/** Enquanto aberta, o "voltar" do aparelho fecha em vez de sair da tela. */
export function useVoltarFecha(aberta: boolean, aoFechar: () => void) {
  const id = useId()
  const fechar = useRef(aoFechar)
  useEffect(() => { fechar.current = aoFechar })
  useEffect(() => {
    if (!aberta) return
    const chave = `${id}-${history.length}-${Math.round(performance.now())}`
    const eu: Aberta = { id: chave, fechar: () => fechar.current() }
    // adiado: o ciclo duplo do StrictMode não chega a criar entrada
    const t = setTimeout(() => {
      history.pushState({ ...(history.state as object | null), folha: chave }, '')
      pilha.push(eu)
    })
    return () => {
      clearTimeout(t)
      const i = pilha.indexOf(eu)
      if (i >= 0) pilha.splice(i, 1)
      if (marca() === chave) history.back()
    }
  }, [aberta, id])
}

export function Folha({ aberta, aoFechar, titulo, children, rodape, larga }: {
  aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode
  /** ações fixas embaixo */
  rodape?: ReactNode
  /** janela mais larga no computador (grade de cartas) */
  larga?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useVoltarFecha(aberta, aoFechar)

  // mantém o conteúdo durante a saída
  const [montada, setMontada] = useState(aberta)
  if (aberta && !montada) setMontada(true)
  const conteudo = useRef<{ titulo: string; children: ReactNode; rodape: ReactNode }>({ titulo, children, rodape })
  if (aberta) conteudo.current = { titulo, children, rodape }

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberta) {
      if (!d.open) d.showModal()
      return
    }
    if (d.open) d.close()
    const t = setTimeout(() => setMontada(false), 340)
    return () => clearTimeout(t)
  }, [aberta])

  // rolagem: nada atrás se move, nem onde overscroll-behavior não alcança
  useEffect(() => {
    const d = ref.current
    if (!d || !montada) return
    const segura = (e: Event) => {
      const corpo = d.querySelector('.folha-corpo')
      const dentro = corpo?.contains(e.target as Node) && corpo.scrollHeight > corpo.clientHeight
      const horizontal = (e.target as Element).closest?.('.fila-rolavel, input[type=range], textarea')
      if (!dentro && !horizontal) e.preventDefault()
    }
    d.addEventListener('wheel', segura, { passive: false })
    d.addEventListener('touchmove', segura, { passive: false })
    return () => { d.removeEventListener('wheel', segura); d.removeEventListener('touchmove', segura) }
  }, [montada])

  const fora = (e: PE) => {
    const r = ref.current!.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  const apertouFora = useRef(false)

  // arrastar pelo cabeçalho para baixo fecha (celular)
  const arrasto = useRef<{ y: number; d: number } | null>(null)
  const inicio = (e: PE<HTMLElement>) => {
    if (e.pointerType === 'mouse' || (e.target as Element).closest('button') || !matchMedia('(max-width: 699px)').matches) return
    arrasto.current = { y: e.clientY, d: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PE) => {
    if (!arrasto.current) return
    arrasto.current.d = Math.max(0, e.clientY - arrasto.current.y)
    ref.current!.style.transition = 'none'
    ref.current!.style.translate = `0 ${arrasto.current.d}px`
  }
  const solta = () => {
    if (!arrasto.current) return
    const { d } = arrasto.current
    arrasto.current = null
    ref.current!.style.transition = ''
    ref.current!.style.translate = ''
    if (d > 90) aoFechar()
  }

  const c = conteudo.current
  return (
    <dialog
      ref={ref} className={`folha ${larga ? 'folha-larga' : ''}`} aria-labelledby={`${id}-t`}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); aoFechar() } }}
      onClose={(e) => { if (e.target === ref.current && aberta) aoFechar() }}
      onPointerDown={(e) => { apertouFora.current = e.target === ref.current && fora(e) }}
      onPointerUp={(e) => { if (apertouFora.current && fora(e)) aoFechar(); apertouFora.current = false }}
    >
      {montada && (
        <>
          <header className="folha-topo" onPointerDown={inicio} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta}>
            <h2 id={`${id}-t`} className="titulo-2" tabIndex={-1} autoFocus>{c.titulo}</h2>
            <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar"><Icone nome="fechar" /></button>
          </header>
          <div className="folha-corpo">{c.children}</div>
          {c.rodape && <footer className="folha-rodape">{c.rodape}</footer>}
        </>
      )}
    </dialog>
  )
}
