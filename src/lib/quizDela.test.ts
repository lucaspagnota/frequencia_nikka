import { describe, expect, it } from 'vitest'
import type { Dupla, ProgressoCarta } from '../types'
import { acertarCategoria, categoriasDe } from './anotacoes'
import { CARTAS } from './cartas'
import { esconderNome, frases, gerarPerguntaDela, quantasDela } from './quizDela'

const p = (parte: Partial<ProgressoCarta>): ProgressoCarta => ({ estudada: false, favorita: false, nota: '', acertos: 0, erros: 0, ...parte })
const d = (id: string, a: number, b: number, texto: string, categoria = ''): Dupla => ({ id, a, b, texto, categoria, criadoEm: 1 })

describe('treino com as anotações dela', () => {
  it('sem nada escrito, não há pergunta', () => {
    const vazio = { progresso: { 1: p({ nota: '  ' }) }, duplas: [] }
    expect(quantasDela(vazio, 'misto')).toBe(0)
    expect(gerarPerguntaDela(vazio, 'misto')).toBeNull()
  })

  it('uma anotação já dá uma pergunta, com o nome escondido', () => {
    const dados = { progresso: { 1: p({ amor: 'O Cavaleiro traz uma visita.' }) }, duplas: [] }
    expect(quantasDela(dados, 'carta')).toBe(0)
    const q = gerarPerguntaDela(dados, 'misto')!
    expect(q).toMatchObject({ porCarta: true, certa: 1, cartas: [1] })
    expect(q.enunciado).toMatch(/no amor/)
    expect(q.enunciado).not.toMatch(/cavaleiro/i)
    expect(new Set(q.opcoes.map(o => o.id)).size).toBe(4)
    expect(gerarPerguntaDela(dados, 'misto', new Set([q.chave]))).toBeNull()
  })

  it('percorre tudo o que ela escreveu sem repetir, com uma só resposta certa', () => {
    const progresso = Object.fromEntries(CARTAS.slice(0, 6).map(c => [c.id, p({ nota: `Anotação própria número ${c.id} da aula.`, trabalho: c.id < 3 ? `Trabalho diferente ${c.id}` : undefined })]))
    const duplas = Array.from({ length: 5 }, (_, i) => d(`x${i}`, i + 1, i + 10, `A dupla ensina a lição ${i}`))
    for (let r = 0; r < 60; r++) {
      const feitas = new Set<string>()
      for (let q; (q = gerarPerguntaDela({ progresso, duplas }, 'misto', feitas));) {
        feitas.add(q.chave)
        expect(q.opcoes).toHaveLength(4)
        expect(new Set(q.opcoes.map(o => o.id)).size).toBe(4)
        expect(new Set(q.opcoes.map(o => o.texto)).size).toBe(4)
        const certa = q.opcoes.find(o => o.id === q.certa)!
        if (!q.porCarta) expect(q.explicacao).toContain(certa.texto)
        else expect(q.cartas).toContain(q.certa)
      }
      expect(feitas.size).toBe(13)
    }
  })

  it('combinação só usa as duplas', () => {
    const dados = { progresso: { 3: p({ nota: 'viagem longa' }) }, duplas: [d('a', 1, 2, 'Sorte rápida com o Trevo')] }
    expect(quantasDela(dados, 'combinacao')).toBe(1)
    const q = gerarPerguntaDela(dados, 'combinacao')!
    expect(q).toMatchObject({ modo: 'combinacao', certa: 2 })
    expect(q.enunciado).not.toMatch(/trevo/i)
    expect(q.opcoes.some(o => o.id === 1)).toBe(false)
  })

  it('esconde o nome com acento e plural, sem tocar em outras palavras', () => {
    const sol = CARTAS.find(c => c.nomeCurto === 'Sol')!
    expect(esconderNome('O sol traz solução e consolo.', sol.id)).toBe('O ___ traz solução e consolo.')
    const estrela = CARTAS.find(c => c.nomeCurto.startsWith('Estrela'))!
    expect(esconderNome('Estrela e estrelas', estrela.id)).toBe('___ e ___')
  })

  it('junta frases curtas demais', () => {
    expect(frases('Sim.\nUma frase que tem tamanho bom.\nOutra frase que também tem.')).toHaveLength(2)
  })

  it('categorias não se repetem por maiúscula ou acento', () => {
    const duplas = [d('a', 1, 2, 'x', 'Família'), d('b', 1, 3, 'x', 'amor'), d('c', 1, 4, 'x', 'familia')]
    expect(categoriasDe(duplas)).toEqual(['Amor', 'Trabalho', 'Financeiro', 'Família'])
    expect(acertarCategoria(' FAMILIA ', duplas)).toBe('Família')
    expect(acertarCategoria('Saúde', duplas)).toBe('Saúde')
  })
})
