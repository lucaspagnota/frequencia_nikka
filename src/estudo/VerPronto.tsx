import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icone } from '../ui/Icone'

const suave = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

/**
 * O significado pesquisado fica fechado: ela quer anotar antes de ler o que já vem pronto.
 * Fecha de novo a cada carta (use `key` com o id).
 */
export function useVerPronto() {
  const [aberto, setAberto] = useState(false)
  const alvo = useRef<HTMLDivElement>(null)
  useEffect(() => { if (aberto) alvo.current?.scrollIntoView({ behavior: suave(), block: 'start' }) }, [aberto])
  const alternar = () => {
    if (aberto) scrollTo({ top: 0, behavior: suave() })
    setAberto(!aberto)
  }
  const botao = (
    <button type="button" className="ver-pronto" aria-expanded={aberto} onClick={alternar}>
      {aberto ? 'Esconder significado pronto' : 'Ver significado pronto'}<Icone nome="avancar" tamanho={18} />
    </button>
  )
  const mostrar = (conteudo: () => ReactNode) => aberto && <div ref={alvo} className="pronto">{conteudo()}</div>
  return { botao, mostrar }
}
