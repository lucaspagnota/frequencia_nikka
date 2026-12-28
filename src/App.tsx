import { useEffect, useLayoutEffect, useRef } from 'react'
import { useEstado } from './lib/estado'
import { useRota } from './lib/rota'
import { Avisos } from './ui/Aviso'
import { Estrutura } from './ui/Estrutura'
import { Hoje } from './screens/Hoje'
import { Cartas } from './screens/Cartas'
import { Ficha } from './screens/Ficha'
import { Treino } from './screens/Treino'
import { Ajustes } from './screens/Ajustes'
import { Combinar } from './screens/Combinar'
import { Tirar } from './screens/Tirar'
import { Diario } from './screens/Diario'
import { Registro } from './screens/Registro'
import { focarTitulo } from './screens/comum'

function Tela({ rota }: { rota: string }) {
  const [area, ...resto] = rota.split('-')
  switch (area) {
    case 'cartas': return <Cartas />
    case 'carta': return <Ficha id={Number(resto[0])} />
    case 'treino': return <Treino />
    case 'ajustes': return <Ajustes />
    case 'combinar': return <Combinar inicial={resto.map(Number)} />
    case 'tirar': return <Tirar />
    case 'diario': return <Diario />
    case 'registro': return <Registro id={resto.join('-')} />
    default: return <Hoje />
  }
}

const cartaDa = (tela: string) => /^carta-(\d+)$/.exec(tela)?.[1]

/** Ao trocar de tela: rolagem no alto e foco no título. Ao voltar de uma ficha, o foco volta à carta que a abriu. */
function useChegada(rota: string) {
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
    if (aberta && !cartaDa(antes)) origens.current.set(antes, aberta)
    const origem = cartaDa(antes) && origens.current.get(tela)
    origens.current.delete(tela)
    const botao = origem && document.querySelector<HTMLElement>(`#conteudo button[data-carta="${origem}"]`)
    if (botao) botao.focus({ preventScroll: true })
    else focarTitulo()
  }, [tela])
}

export function App() {
  const rota = useRota()
  const ajustes = useEstado((e) => e.ajustes)
  useChegada(rota)

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.paleta = ajustes.paleta
    if (ajustes.texto === 'normal') delete raiz.dataset.texto
    else raiz.dataset.texto = ajustes.texto
    const fundo = getComputedStyle(raiz).getPropertyValue('--fundo').trim()
    if (fundo) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fundo)
  }, [ajustes])

  return (
    <>
      <Estrutura imersiva={rota.startsWith('carta-') || rota === 'treino'}>
        <Tela rota={rota} />
      </Estrutura>
      <Avisos />
    </>
  )
}
