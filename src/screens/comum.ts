import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { arte } from '../lib/cartas'
import { hoje } from '../lib/estado'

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

/** Data local, atualizada quando o app volta à frente em outro dia. */
export function useDia(): string {
  const [dia, setDia] = useState(() => hoje())
  useEffect(() => {
    const conferir = () => setDia(hoje())
    document.addEventListener('visibilitychange', conferir)
    const t = setInterval(conferir, 60_000)
    return () => { document.removeEventListener('visibilitychange', conferir); clearInterval(t) }
  }, [])
  return dia
}

export function dataPorExtenso(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number)
  const texto = new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return texto[0].toUpperCase() + texto.slice(1)
}

/** Espera a arte, mas não mais que um instante: sem ela a carta mostra a versão provisória. */
export function arteChegar(id: number): Promise<unknown> {
  const img = new Image()
  img.src = arte(id, 'g')
  return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))])
}
