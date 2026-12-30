import { useEffect, useLayoutEffect, useRef } from 'react'
import { mudarAba } from '../estudo/aba'
import { focarTitulo } from './comum'

const cartaDa = (tela: string) => /^carta-(\d+)$/.exec(tela)?.[1]

/** Ao trocar de tela: rolagem no alto e foco no título. Ao voltar de uma ficha, o foco volta à carta que a abriu. */
export function useChegada(rota: string) {
  // Combinar muda o endereço a cada carta escolhida, mas é uma tela só
  const tela = rota.startsWith('combinar') ? 'combinar' : rota
  const anterior = useRef(tela)
  const origens = useRef(new Map<string, string>())

  // Cartas cuida da própria rolagem
  useLayoutEffect(() => { if (tela !== 'cartas') scrollTo(0, 0) }, [tela])

  useEffect(() => {
    const antes = anterior.current
    if (antes === tela) return
    anterior.current = tela
    const aberta = cartaDa(tela)
    if (!aberta) mudarAba('nota')
    if (aberta && !cartaDa(antes)) origens.current.set(antes, aberta)
    const origem = cartaDa(antes) && origens.current.get(tela)
    origens.current.delete(tela)
    const botao = origem && document.querySelector<HTMLElement>(`#conteudo button[data-carta="${origem}"]`)
    if (botao) {
      botao.focus({ preventScroll: true })
      // no caderno, a lista das 36 volta ao ponto em que ela estava
      if (tela.startsWith('caderno')) botao.scrollIntoView({ block: 'center' })
    }
    else focarTitulo()
  }, [tela])
}
