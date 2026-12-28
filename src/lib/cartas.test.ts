import { describe, expect, it } from 'vitest'
import { arte, buscar, carta, ehCartaValida, verso } from './cartas'
import { BARALHO_FICTICIO, cartaFicticia } from './cartasDeTeste'

describe('cartas', () => {
  it('monta os endereços das artes', () => {
    expect(arte(3, 'p')).toMatch(/cards\/03-p\.webp$/)
    expect(arte(12, 'g')).toMatch(/cards\/12\.webp$/)
    expect(verso('p')).toMatch(/cards\/verso-p\.webp$/)
  })

  it('devolve sempre uma carta de 1 a 36 e recusa o resto', () => {
    expect(carta(36).id).toBe(36)
    expect(carta(36)).toBe(carta(36))
    expect(() => carta(37)).toThrow(RangeError)
    expect(ehCartaValida(NaN)).toBe(false)
  })

  it('busca sem acento, por número e com o nome em primeiro', () => {
    const coracao = { ...cartaFicticia(24), nome: 'O Coração' }
    const outra = { ...cartaFicticia(2), palavrasChave: ['coração leve'] }
    expect(buscar('CORACAO', [outra, coracao])).toEqual([coracao, outra])
    expect(buscar(' 7 ', BARALHO_FICTICIO).map(c => c.id)).toEqual([7])
    expect(buscar('', BARALHO_FICTICIO)).toHaveLength(36)
    expect(buscar('nada disso', BARALHO_FICTICIO)).toEqual([])
  })
})
