import type { CampoCarta, Dupla, ProgressoCarta } from '../types'
import { normalizar } from './cartas'

/** Os espaços de cada carta, na ordem em que ela estuda. */
export const CAMPOS: { id: CampoCarta; nome: string; convite: string; ajuda: string }[] = [
  { id: 'nota', nome: 'Geral', convite: 'Escreva o significado geral', ajuda: 'Com as suas palavras, o que esta carta quer dizer?' },
  { id: 'amor', nome: 'Amor', convite: 'O que ela diz no amor?', ajuda: 'O que esta carta quer dizer no amor?' },
  { id: 'trabalho', nome: 'Trabalho', convite: 'O que ela diz no trabalho?', ajuda: 'O que esta carta quer dizer no trabalho?' },
  { id: 'dinheiro', nome: 'Financeiro', convite: 'O que ela diz no financeiro?', ajuda: 'O que esta carta quer dizer no financeiro?' },
]

export const campoDaCarta = (id: CampoCarta) => CAMPOS.find(c => c.id === id)!
export const cheio = (p: Readonly<ProgressoCarta> | undefined, campo: CampoCarta): boolean => Boolean(p?.[campo]?.trim())
export const quantosCheios = (p: Readonly<ProgressoCarta> | undefined): number => CAMPOS.filter(c => cheio(p, c.id)).length
export const temAnotacao = (p: Readonly<ProgressoCarta> | undefined): boolean => quantosCheios(p) > 0

const CATEGORIAS = ['Amor', 'Trabalho', 'Financeiro']

/** As sugeridas e as que ela criou, sem repetir por acento ou maiúscula. */
export function categoriasDe(duplas: Dupla[]): string[] {
  const vistas = new Set(CATEGORIAS.map(normalizar))
  const dela = duplas.map(d => d.categoria.trim()).filter(c => c && !vistas.has(normalizar(c)) && vistas.add(normalizar(c)))
  return [...CATEGORIAS, ...dela.sort((a, b) => a.localeCompare(b, 'pt-BR'))]
}

/** "amor " vira "Amor" quando a categoria já existe. */
export function acertarCategoria(texto: string, duplas: Dupla[]): string {
  const limpa = texto.trim().replace(/\s+/g, ' ')
  return categoriasDe(duplas).find(c => normalizar(c) === normalizar(limpa)) ?? limpa
}
