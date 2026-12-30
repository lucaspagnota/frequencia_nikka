import { useEffect } from 'react'
import { useEstado } from './lib/estado'
import { pintarBarras } from './lib/aparelho'
import { Avisos } from './ui/Aviso'
import { App2 } from './v2/App2'

export function App() {
  const ajustes = useEstado((e) => e.ajustes)

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.paleta = ajustes.paleta
    if (ajustes.texto === 'normal') delete raiz.dataset.texto
    else raiz.dataset.texto = ajustes.texto
    const fundo = getComputedStyle(raiz).getPropertyValue('--fundo').trim()
    if (fundo) pintarBarras(fundo)
  }, [ajustes])

  return (
    <>
      <App2 />
      <Avisos />
    </>
  )
}
