import { describe, expect, it, vi } from 'vitest'
import { gerarPergunta } from './quiz'

vi.mock('./cartas', async original => {
  const { BARALHO_FICTICIO } = await import('./cartasDeTeste')
  return { ...(await original<typeof import('./cartas')>()), CARTAS: BARALHO_FICTICIO }
})

const p = (acertos: number, erros: number) => ({ estudada: false, favorita: false, nota: '', acertos, erros })

describe('quiz', () => {
  it.each(['carta', 'significado', 'combinacao'] as const)('%s: quatro opções distintas e uma certa', modo => {
    for (let i = 0; i < 100; i++) {
      const q = gerarPergunta({}, modo)
      expect(q.modo).toBe(modo)
      expect(new Set(q.opcoes.map(o => o.id)).size).toBe(4)
      expect(new Set(q.opcoes.map(o => o.texto)).size).toBe(4)
      expect(q.opcoes.filter(o => o.id === q.certa)).toHaveLength(1)
      expect(q.cartas).toHaveLength(modo === 'combinacao' ? 2 : 1)
    }
  })

  it('prioriza cartas erradas e afasta as já dominadas', () => {
    const progresso = Object.fromEntries(Array.from({ length: 36 }, (_, i) => [i + 1, p(9, 0)]))
    progresso[5] = p(0, 5)
    let cinco = 0
    for (let i = 0; i < 200; i++) if (gerarPergunta(progresso, 'carta').certa === 5) cinco++
    expect(cinco).toBeGreaterThan(60)
  })

  it('não repete a mesma carta em seguida', () => {
    let anterior = 0
    for (let i = 0; i < 100; i++) {
      const { certa } = gerarPergunta({ 5: p(0, 50) }, 'carta')
      expect(certa).not.toBe(anterior)
      anterior = certa
    }
  })
})
