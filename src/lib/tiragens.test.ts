import { describe, expect, it } from 'vitest'
import { TIRAGENS, centro, espelhos, paresVizinhos, tiragem } from './tiragens'

const todas = [...TIRAGENS, ...Array.from({ length: 12 }, (_, i) => tiragem('livre', i + 1))]

describe('tiragens', () => {
  it('têm a quantidade certa de cartas', () => {
    expect(TIRAGENS.map(t => [t.id, t.posicoes.length])).toEqual([
      ['uma', 1], ['duas', 2], ['tres', 3], ['cruz', 4], ['cinco', 5], ['nove', 9], ['piramide', 10], ['tableau', 36], ['livre', 3],
    ])
  })

  it.each(todas)('$id: desenho cobre cada posição uma vez e os índices existem', t => {
    const n = t.posicoes.length
    expect(t.desenho.flat().filter(i => i !== null).sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i))
    for (const i of [...centro(t), ...espelhos(t).flat(), ...paresVizinhos(t).flat()]) {
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThan(n)
    }
    for (const [a, b] of [...espelhos(t), ...paresVizinhos(t)]) expect(a).toBeLessThan(b)
  })

  it('pares não atravessam linhas do quadro', () => {
    expect(paresVizinhos(tiragem('nove'))).toEqual([[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]])
    expect(paresVizinhos(tiragem('piramide'))).toHaveLength(6)
    expect(paresVizinhos(tiragem('tableau'))).toHaveLength(31)
  })

  it('livre só aceita de 1 a 12', () => {
    expect(tiragem('livre', 12).posicoes).toHaveLength(12)
    expect(() => tiragem('livre', 0)).toThrow(RangeError)
    expect(() => tiragem('livre', 13)).toThrow(RangeError)
  })
})
