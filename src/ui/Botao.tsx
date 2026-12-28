import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Icone, type NomeIcone } from './Icone'
import './Botao.css'

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'principal' | 'suave' | 'texto'
  icone?: NomeIcone
  /** ocupa toda a largura */
  largo?: boolean
  children: ReactNode
  ref?: Ref<HTMLButtonElement>
}

export function Botao({ variante = 'principal', icone, largo, children, className = '', type = 'button', ...resto }: BotaoProps) {
  return (
    <button type={type} className={`botao botao-${variante} ${largo ? 'botao-largo' : ''} ${className}`} {...resto}>
      {icone && <Icone nome={icone} tamanho={21} />}
      <span>{children}</span>
    </button>
  )
}
