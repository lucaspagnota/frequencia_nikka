import { useSyncExternalStore } from 'react'
import type { CampoCarta } from '../types'
import { ir } from '../lib/rota'

/* Qual espaço da carta está aberto. Fica fora da página para continuar o mesmo ao passar de carta:
   dá para estudar só o amor nas 36. Volta para o significado geral ao sair das cartas (useChegada). */
let aba: CampoCarta = 'nota'
const ouvintes = new Set<() => void>()

export function mudarAba(nova: CampoCarta): void {
  if (nova === aba) return
  aba = nova
  ouvintes.forEach((f) => f())
}
export const useAba = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }, () => aba)

export function abrirCarta(id: number, campo: CampoCarta = 'nota'): void {
  mudarAba(campo)
  ir(`carta-${id}`)
}
