import { useEffect } from 'react'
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

export function App() {
  const rota = useRota()
  const ajustes = useEstado((e) => e.ajustes)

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
