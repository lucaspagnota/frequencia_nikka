import type { ReactNode } from 'react'
import type { Tema } from '../types'
import { Icone, type NomeIcone } from './Icone'
import './Chip.css'

/** Com onClick é um botão de filtro (aria-pressed); sem, é uma etiqueta. `tema` usa a cor do tema quando ativo. */
export function Chip({ children, ativo = false, onClick, icone, tema }: {
  children: ReactNode; ativo?: boolean; onClick?: () => void; icone?: NomeIcone; tema?: Tema
}) {
  const dentro = <>{icone && <Icone nome={icone} tamanho={18} />}<span>{children}</span></>
  return onClick
    ? <button type="button" className="chip" data-tema={tema} aria-pressed={ativo} onClick={onClick}>{dentro}</button>
    : <span className="chip chip-etiqueta" data-tema={tema}>{dentro}</span>
}
