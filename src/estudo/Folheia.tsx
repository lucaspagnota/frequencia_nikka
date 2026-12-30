import type { ReactNode } from 'react'
import { carta } from '../lib/cartas'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { cartaAnterior, cartaSeguinte } from './useFolhear'
import './estudo.css'

/** A carta aberta e, fora da tela, as duas vizinhas que entram com o dedo. */
export function Trilho({ id, children }: { id: number; children: ReactNode }) {
  return (
    <div className="trilho">
      <div className="trilho-vizinha" data-lado="antes" aria-hidden="true"><CartaVisual id={cartaAnterior(id)} tamanho="g" /></div>
      {children}
      <div className="trilho-vizinha" data-lado="depois" aria-hidden="true"><CartaVisual id={cartaSeguinte(id)} tamanho="g" /></div>
    </div>
  )
}

/** Setas discretas dos lados da carta: avisam que dá para arrastar e servem a quem usa mouse ou leitor de tela. */
export function Setas({ id, folhear }: { id: number; folhear: (para: 1 | -1) => void }) {
  return (
    <>
      <button type="button" className="seta-lado" data-lado="antes" aria-label={`Carta anterior: ${carta(cartaAnterior(id)).nome}`} onClick={() => folhear(-1)}><Icone nome="voltar" tamanho={26} /></button>
      <button type="button" className="seta-lado" data-lado="depois" aria-label={`Próxima carta: ${carta(cartaSeguinte(id)).nome}`} onClick={() => folhear(1)}><Icone nome="avancar" tamanho={26} /></button>
    </>
  )
}
