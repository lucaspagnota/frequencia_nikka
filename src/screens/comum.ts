import { useLayoutEffect } from 'react'

/** Trocar de tela por hash não mexe na rolagem: cada tela começa do alto. */
export function useNoTopo(chave?: unknown): void {
  useLayoutEffect(() => { scrollTo(0, 0) }, [chave])
}
