import { afterEach, describe, expect, it, vi } from 'vitest'
import { aleatorio, baralhoCompleto, cortar, embaralhar, sortear } from './sorteio'

afterEach(() => vi.restoreAllMocks())

describe('sorteio', () => {
  it('embaralhar preserva as cartas e não altera a lista original', () => {
    const base = baralhoCompleto()
    const r = embaralhar(base)
    expect(base).toEqual(baralhoCompleto())
    expect([...r].sort((a, b) => a - b)).toEqual(base)
  })

  it('cada posição recebe cada item com frequência parecida', () => {
    const contagem = [0, 0, 0, 0]
    for (let i = 0; i < 8000; i++) contagem[embaralhar([0, 1, 2, 3]).indexOf(0)]++
    for (const c of contagem) expect(Math.abs(c - 2000)).toBeLessThan(300)
  })

  it('rejeita valores que causariam viés', () => {
    const valores = [2 ** 32 - 1, 7]
    const espia = vi.spyOn(crypto, 'getRandomValues').mockImplementation(b => {
      ;(b as unknown as Uint32Array)[0] = valores.shift()!
      return b
    })
    expect(aleatorio(5)).toBe(2)
    expect(espia).toHaveBeenCalledTimes(2)
  })

  it('sortear não repete e recusa quantidade impossível', () => {
    expect(new Set(sortear(36)).size).toBe(36)
    expect(sortear(2, [4, 9]).sort()).toEqual([4, 9])
    expect(() => sortear(3, [1, 2])).toThrow(RangeError)
  })

  it('cortar põe o monte escolhido por cima', () => {
    expect(cortar([1, 2, 3, 4, 5], 2, 'direita')).toEqual([3, 4, 5, 1, 2])
    expect(cortar([1, 2, 3, 4, 5], 2, 'esquerda')).toEqual([1, 2, 3, 4, 5])
  })
})
