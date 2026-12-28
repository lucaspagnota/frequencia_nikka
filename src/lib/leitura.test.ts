import { beforeAll, describe, expect, it, vi } from 'vitest'
import { gruposTableau, lerPar, lerTiragem, lerTrio } from './leitura'
import { tiragem } from './tiragens'

vi.mock('./cartas', async original => {
  const { BARALHO_FICTICIO } = await import('./cartasDeTeste')
  return { ...(await original<typeof import('./cartas')>()), CARTAS: BARALHO_FICTICIO, carta: (id: number) => BARALHO_FICTICIO[id - 1] }
})

const baralho = Array.from({ length: 36 }, (_, i) => i + 1)

describe('lerPar', () => {
  it('usa a combinação curada na ordem certa', () => {
    expect(lerPar(1, 2)).toMatchObject({ a: 1, b: 2, origem: 'tradicao', titulo: 'Dupla 1 2', sintese: 'Texto 1 2.' })
  })

  it('não toma a inversa por curada, só a cita', () => {
    const r = lerPar(2, 1)
    expect(r.origem).toBe('composta')
    expect(r.sintese).toContain('ordem inversa')
    expect(r.sintese).toContain('Dupla 1 2')
    expect(r.sintese).not.toContain('Texto 1 2')
  })

  it('a ordem muda todos os textos, sempre do mesmo jeito', () => {
    for (let a = 1; a <= 36; a++) for (let b = 1; b <= 36; b++) {
      if (a === b) continue
      const x = lerPar(a, b)
      const y = lerPar(b, a)
      expect(lerPar(a, b)).toEqual(x)
      for (const k of ['titulo', 'sintese', 'amor', 'trabalho', 'conselho'] as const) expect(x[k]).not.toBe(y[k])
    }
  })

  it('compõe frase bem formada', () => {
    for (let b = 1; b <= 36; b++) {
      const { sintese } = lerPar(20, b)
      expect(sintese).not.toMatch(/\ba o\b|\.\.| {2}|undefined/)
      expect(sintese).toMatch(/^[A-Z].*\.$/)
    }
    expect(lerPar(20, 10).sintese).toMatch(/uma força20 que chega\. A Figura10 o fim10\./)
  })
})

describe('lerTrio e lerTiragem', () => {
  it('trio depende da ordem', () => {
    expect(lerTrio(1, 5, 9)).not.toEqual(lerTrio(9, 5, 1))
    expect(lerTrio(1, 2, 9).sintese).toContain('Dupla 1 2')
  })

  it('três cartas: pares, centro, espelho e frase', () => {
    const r = lerTiragem(tiragem('tres'), [7, 8, 20])
    expect(r.pares.map(p => [p.a, p.b])).toEqual([[7, 8], [8, 20]])
    expect(r.centro).toBe(8)
    expect(r.espelhos.map(p => [p.a, p.b])).toEqual([[7, 20]])
    expect(r.frase).toMatch(/^No passado, .*No presente, .*Daqui para a frente, /)
  })

  it('uma carta não tem par nem frase', () => {
    expect(lerTiragem(tiragem('uma'), [7])).toEqual({ pares: [], centro: 7, espelhos: [], frase: null })
  })

  it('tableau traz só as leituras-chave', () => {
    const r = lerTiragem(tiragem('tableau'), baralho)
    expect(r.pares.map(p => [p.a, p.b])).toEqual([[12, 13], [20, 21], [1, 8], [25, 32], [27, 28], [28, 29], [29, 30]])
    expect(r.frase).toBeNull()
  })

  it('vizinhança respeita a borda da linha', () => {
    const cartas = [28, ...baralho.filter(c => c !== 28 && c !== 29), 29]
    const [, , cigano, cigana] = gruposTableau(cartas)
    expect([cigano.nome, cigana.nome]).toEqual(['Ao redor da Figura28', 'Ao redor da Figura29'])
    expect(cigano.pares.map(p => [p.a, p.b])).toEqual([[28, 1]])
    expect(cigana.pares.map(p => [p.a, p.b])).toEqual([[36, 29]])
  })

  it.each(['duas', 'cruz', 'cinco', 'nove', 'piramide', 'livre'] as const)('%s tem frase completa', id => {
    const t = tiragem(id)
    expect(lerTiragem(t, baralho.slice(0, t.posicoes.length)).frase).not.toMatch(/undefined|\.\./)
  })
})

describe('textos com as 36 cartas reais', () => {
  let real: typeof import('./leitura')
  beforeAll(async () => {
    vi.resetModules()
    vi.doUnmock('./cartas')
    real = await import('./leitura')
  })
  const pares = baralho.flatMap(a => baralho.filter(b => b !== a).map(b => [a, b] as const))

  it('título muda quando a ordem muda, sem "consulente"', () => {
    for (const [a, b] of pares) {
      const { titulo } = real.lerPar(a, b)
      expect(titulo, `${a}-${b}`).not.toBe(real.lerPar(b, a).titulo)
      expect(titulo).not.toMatch(/consulente/i)
    }
  })

  it('frases bem formadas, sem linha do tempo nem condição falsa', () => {
    for (const [a, b] of pares) {
      const p = real.lerPar(a, b)
      for (const texto of [p.sintese, p.amor, p.trabalho, p.conselho]) {
        expect(texto, `${a}-${b}`).toMatch(/^[A-ZÀ-Ú].*[.”]$/)
        expect(texto, `${a}-${b}`).not.toMatch(/[.!?] [a-zà-ú]|\.\.| {2}|[—–]|undefined|\bde [OA]s? /)
      }
      for (const texto of [p.amor, p.trabalho, p.conselho]) expect(texto).not.toMatch(/Só então|mais adiante|No começo|em seguida/i)
    }
  })

  it('polaridades opostas pedem contraste', () => {
    expect(real.lerPar(8, 33).sintese).toMatch(/fim de um ciclo, mas a Chave /)
    expect(real.lerPar(33, 32).sintese).not.toMatch(/, mas /)
  })

  it('trio cita a tradição uma vez só', () => {
    const { sintese } = real.lerTrio(28, 24, 8)
    expect(sintese.match(/Na tradição/g)).toHaveLength(1)
    expect(sintese).toContain('“Luto afetivo”')
  })

  it('nomes das figuras saem com a contração', () => {
    expect(real.gruposTableau(baralho).slice(2).map(g => g.nome)).toEqual(['Ao redor do Homem', 'Ao redor da Mulher'])
  })
})
