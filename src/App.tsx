import { useEffect } from 'react'
import { useEstado } from './lib/estado'
import { pintarBarras } from './lib/aparelho'
import { useRota } from './lib/rota'
import { Avisos } from './ui/Aviso'
import { Estrutura } from './ui/Estrutura'
import { Hoje } from './screens/Hoje'
import { Cartas } from './screens/Cartas'
import { Ficha } from './screens/Ficha'
import { Treino } from './screens/Treino'
import { Ajustes } from './screens/Ajustes'
import { Caderno } from './screens/Caderno'
import { Combinar } from './screens/Combinar'
import { Tirar } from './screens/Tirar'
import { Diario } from './screens/Diario'
import { Registro } from './screens/Registro'
import { useChegada } from './screens/chegada'
import { App2 } from './v2/App2'
import { App3 } from './v3/App3'

function Tela({ rota }: { rota: string }) {
  const [area, ...resto] = rota.split('-')
  switch (area) {
    case 'carta': return <Ficha id={Number(resto[0])} />
    case 'treino': return <Treino />
    case 'ajustes': return <Ajustes />
    case 'combinar': return <Combinar inicial={resto.map(Number)} />
    case 'tirar': return <Tirar />
    case 'diario': return <Diario />
    case 'registro': return <Registro id={resto.join('-')} />
    case 'caderno': return <Caderno parte={resto[0]} />
    case 'hoje': return <Hoje />
    default: return <Cartas />
  }
}

function App1() {
  const rota = useRota()
  useChegada(rota)
  return (
    <Estrutura imersiva={rota.startsWith('carta-') || rota === 'treino'}>
      <Tela rota={rota} />
    </Estrutura>
  )
}

export function App() {
  const ajustes = useEstado((e) => e.ajustes)

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.paleta = ajustes.paleta
    raiz.dataset.visual = String(ajustes.visual)
    if (ajustes.texto === 'normal') delete raiz.dataset.texto
    else raiz.dataset.texto = ajustes.texto
    const fundo = getComputedStyle(raiz).getPropertyValue('--fundo').trim()
    if (fundo) pintarBarras(fundo)
  }, [ajustes])

  return (
    <>
      {ajustes.visual === 3 ? <App3 /> : ajustes.visual === 2 ? <App2 /> : <App1 />}
      <Avisos />
    </>
  )
}
