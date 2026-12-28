import { describe, expect, it } from 'vitest'
import type { Carta } from '../types'
import { CARTAS, normalizar } from './cartas'

const ESPERADAS = Array.from({ length: 36 }, (_, i) => i + 1)

const CAMPOS_DE_TEXTO = ['nome', 'nomeCurto', 'simNaoTexto', 'essencia', 'simbolo', 'conselho', 'sombra', 'tempo', 'pessoa', 'variacoes'] as const

function vazios(v: unknown, caminho: string): string[] {
  if (typeof v === 'string') return v.trim() && v === v.trim() ? [] : [caminho]
  if (v === null || v === undefined) return [caminho]
  if (typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => vazios(x, `${caminho}.${k}`))
  return []
}

describe('conteúdo das 36 cartas', () => {
  it('existe um arquivo para cada carta', () => {
    expect(CARTAS.map(c => c.id)).toEqual(ESPERADAS)
  })

  it('nomes e naipes não se repetem', () => {
    expect(new Set(CARTAS.map(c => normalizar(c.nome))).size).toBe(CARTAS.length)
    const naipes = CARTAS.map(c => `${c.naipe.valor} de ${c.naipe.simbolo}`)
    expect(naipes.filter((n, i) => naipes.indexOf(n) !== i)).toEqual([])
  })

  describe.each(ESPERADAS)('carta %i', id => {
    const obter = (): Carta => {
      const c = CARTAS.find(x => x.id === id)
      if (!c) throw new Error(`Falta src/data/cards/${String(id).padStart(2, '0')}.json`)
      return c
    }

    it('tem todos os campos preenchidos', () => {
      const c = obter()
      expect(vazios(c, 'carta')).toEqual([])
      for (const k of CAMPOS_DE_TEXTO) expect(c[k], k).toBeTypeOf('string')
      expect(Object.keys(c.temas).sort()).toEqual(['amor', 'dinheiro', 'espiritual', 'saude', 'trabalho'])
      expect(Object.keys(c.compor).sort()).toEqual(['amor', 'conselho', 'desfecho', 'qualidade', 'sujeito', 'trabalho'])
      expect(Object.keys(c.dia).sort()).toEqual(['conselho', 'observar', 'pergunta', 'proximas24h', 'tema'])
      expect(Array.isArray(c.outrosNomes)).toBe(true)
      expect(c.nome).toMatch(new RegExp(`^(O|A|Os|As) ${c.nomeCurto}$`))
    })

    it('usa valores previstos', () => {
      const c = obter()
      expect(['positiva', 'neutra', 'desafiadora']).toContain(c.polaridade)
      expect(['sim', 'talvez', 'nao']).toContain(c.simNao)
      expect(['copas', 'ouros', 'paus', 'espadas']).toContain(c.naipe.simbolo)
      expect(c.palavrasChave.length).toBeGreaterThanOrEqual(4)
      expect(c.palavrasChave.length).toBeLessThanOrEqual(6)
      expect(new Set(c.palavrasChave.map(normalizar)).size).toBe(c.palavrasChave.length)
    })

    it('tem 8 ou mais combinações, sem repetir nem apontar para si', () => {
      const c = obter()
      const com = c.combinacoes.map(x => x.com)
      expect(com.length).toBeGreaterThanOrEqual(8)
      expect(new Set(com).size).toBe(com.length)
      expect(com).not.toContain(id)
      for (const x of c.combinacoes) {
        expect(ESPERADAS).toContain(x.com)
        expect(x.titulo).toBeTypeOf('string')
        expect(x.texto).toBeTypeOf('string')
      }
    })

    it('peças de compor começam em minúscula e não têm ponto final', () => {
      for (const [campo, texto] of Object.entries(obter().compor)) {
        expect(texto, campo).toMatch(/^\p{Ll}/u)
        expect(texto, campo).not.toMatch(/[.!?;,]$/)
      }
    })
  })
})
