import type { CSSProperties } from 'react'
import raios from './gravuras/sol-raios.webp'
import rosto from './gravuras/sol-rosto.webp'
import lua from './gravuras/lua.webp'
import lirio from './gravuras/lirio.webp'
import ornamento from './gravuras/ornamento.webp'
import estrela from './gravuras/estrela.webp'
import flor from './gravuras/flor.webp'

const ARQUIVOS = { raios, rosto, lua, lirio, ornamento, estrela, flor }

/** Gravura em traço, usada como máscara: a cor é a do texto, então segue a paleta. */
export function Gravura({ nome, className = '' }: { nome: keyof typeof ARQUIVOS; className?: string }) {
  return <span className={`gravura gravura-${nome} ${className}`} style={{ '--gravura': `url("${ARQUIVOS[nome]}")` } as CSSProperties} aria-hidden="true" />
}

/** O sol: os raios giram, o rosto fica. */
export function SolGravado({ className = '' }: { className?: string }) {
  return <span className={`sol-gravado ${className}`} aria-hidden="true"><Gravura nome="raios" /><Gravura nome="rosto" /></span>
}
