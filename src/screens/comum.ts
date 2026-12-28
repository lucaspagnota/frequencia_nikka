import { useEffect, useLayoutEffect, useRef } from 'react'

/** Trocar de tela por hash não mexe na rolagem: cada tela começa do alto. */
export function useNoTopo(chave?: unknown): void {
  useLayoutEffect(() => { scrollTo(0, 0) }, [chave])
}

/** O elemento focado some junto com a tela antiga; o título diz onde a pessoa chegou. */
export function focarTitulo(): void {
  const h1 = document.querySelector<HTMLElement>('#conteudo h1')
  if (!h1) return
  h1.tabIndex = -1
  h1.focus({ preventScroll: true })
}

/** Foca o título quando a etapa muda dentro da mesma tela (não ao montar: disso cuida o App). */
export function useFocoNoTitulo(etapa: unknown): void {
  const anterior = useRef(etapa)
  useEffect(() => {
    if (anterior.current === etapa) return
    anterior.current = etapa
    focarTitulo()
  }, [etapa])
}
