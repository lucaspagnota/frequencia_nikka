import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

let dados: Map<string, string>
let cheio: boolean
let aoStorage: (e: { key: string | null }) => void

const abrir = async () => {
  vi.resetModules()
  return import('./estado')
}

beforeEach(() => {
  dados = new Map()
  cheio = false
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (cheio) throw new DOMException('cheio', 'QuotaExceededError')
      dados.set(k, v)
    },
  })
  vi.stubGlobal('window', { addEventListener: (tipo: string, f: typeof aoStorage) => { if (tipo === 'storage') aoStorage = f } })
})

describe('estado', () => {
  it('persiste e reabre igual', async () => {
    const m = await abrir()
    m.acoes.favoritar(3)
    m.acoes.anotar(3, 'nota')
    m.acoes.responderQuiz([3, 4], false)
    m.acoes.ajustar({ paleta: 'floresta', horaLembrete: '' })
    m.acoes.salvarDia(7, 'oi')
    const antes = m.lerEstado()
    expect(antes.progresso[3]).toEqual({ estudada: false, favorita: true, nota: 'nota', acertos: 0, erros: 1 })
    expect(antes.ajustes.horaLembrete).toBe('09:00')
    expect((await abrir()).lerEstado()).toEqual(antes)
  })

  it.each(['{quebrado', '{"versao":9}', 'null'])('guarda o conteúdo corrompido e segue: %s', async bruto => {
    dados.set('frequencia-nikka:v1', bruto)
    const m = await abrir()
    expect(m.lerEstado().diario).toEqual([])
    expect(dados.get(m.CHAVE_CORROMPIDO)).toBe(bruto)
  })

  it.each([1, 2, 3])('quem usava a versão %i antiga do layout continua com tudo que escreveu', async visual => {
    const m = await abrir()
    m.acoes.anotar(3, 'nota')
    m.acoes.anotar(3, 'visita', 'amor')
    m.acoes.salvarDia(7, 'oi')
    m.acoes.ajustar({ paleta: 'floresta', texto: 'grande' })
    const antes = m.lerEstado()
    dados.set('frequencia-nikka:v1', JSON.stringify({ ...antes, ajustes: { ...antes.ajustes, visual } }))
    const n = await abrir()
    expect(n.lerEstado()).toEqual(antes)
    expect(dados.has(n.CHAVE_CORROMPIDO)).toBe(false)
  })

  it('funciona sem armazenamento e com ele cheio', async () => {
    cheio = true
    let m = await abrir()
    m.acoes.favoritar(1)
    m.acoes.favoritar(2)
    expect(m.lerEstado().progresso[1].favorita).toBe(true)
    vi.stubGlobal('localStorage', undefined)
    m = await abrir()
    m.acoes.favoritar(1)
    m.acoes.favoritar(2)
    expect(m.lerEstado().progresso[1].favorita).toBe(true)
  })

  it('uma carta por dia: substitui mantendo o id', async () => {
    const { acoes, lerEstado } = await abrir()
    const a = acoes.salvarDia(1, 'texto')
    expect(acoes.salvarDia(1).reflexao).toBe('texto')
    const b = acoes.salvarDia(2)
    expect(b).toMatchObject({ id: a.id, carta: 2, reflexao: '' })
    expect(lerEstado().diario).toHaveLength(1)
  })

  it('hoje usa a data local', async () => {
    const { hoje } = await abrir()
    expect(hoje(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(hoje(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
  })

  it('apagar e desfazer devolve à mesma posição, uma só vez', async () => {
    const { acoes, lerEstado } = await abrir()
    acoes.salvarTiragem({ tiragem: 'uma', cartas: [1] })
    const meio = acoes.salvarTiragem({ tiragem: 'tres', cartas: [1, 2, 3], pergunta: 'p' })
    acoes.salvarTiragem({ tiragem: 'uma', cartas: [2] })
    const antes = lerEstado().diario
    const desfazer = acoes.apagarRegistro(meio.id)
    expect(lerEstado().diario).toHaveLength(2)
    desfazer()
    desfazer()
    expect(lerEstado().diario).toEqual(antes)
  })

  it('desfazer não duplica a carta do dia', async () => {
    const { acoes, lerEstado } = await abrir()
    const desfazer = acoes.apagarRegistro(acoes.salvarDia(1).id)
    acoes.salvarDia(9)
    desfazer()
    expect(lerEstado().diario).toMatchObject([{ carta: 9 }])
  })

  it('atualiza a tiragem e recusa tiragem inválida', async () => {
    const { acoes, lerEstado } = await abrir()
    const t = acoes.salvarTiragem({ tiragem: 'duas', cartas: [4, 5] })
    acoes.atualizarTiragem(t.id, { retorno: 'parte', notas: 'n' })
    expect(lerEstado().diario[0]).toMatchObject({ retorno: 'parte', notas: 'n' })
    expect(() => acoes.salvarTiragem({ tiragem: 'duas', cartas: [4, 4] })).toThrow()
    expect(lerEstado().diario).toHaveLength(1)
  })

  it('sincroniza entre abas e não sobrescreve o que outra aba gravou', async () => {
    const a = await abrir()
    a.acoes.favoritar(1)
    const avisarA = aoStorage
    const b = await abrir()
    b.acoes.favoritar(2)
    avisarA({ key: a.CHAVE })
    expect(a.lerEstado().progresso[2].favorita).toBe(true)
    b.acoes.favoritar(3)
    a.acoes.favoritar(4)
    expect(Object.keys(a.lerEstado().progresso)).toEqual(['1', '2', '3', '4'])
  })
})

describe('exportar e importar', () => {
  it('devolve os mesmos dados', async () => {
    const m = await abrir()
    m.acoes.salvarDia(7, 'reflexão "com" aspas\n')
    m.acoes.salvarTiragem({ tiragem: 'cruz', cartas: [1, 2, 3, 4], retorno: 'nao' })
    m.acoes.marcarEstudada(36)
    const copia = m.exportar()
    const antes = m.lerEstado()
    dados.clear()
    const n = await abrir()
    expect(n.importar(copia)).toEqual({ ok: true })
    expect(n.lerEstado()).toEqual(antes)
    expect((await abrir()).lerEstado()).toEqual(antes)
  })

  it('recusa cópia parcial ou inválida sem mudar nada', async () => {
    const m = await abrir()
    const dia = m.acoes.salvarDia(7)
    m.acoes.salvarTiragem({ tiragem: 'uma', cartas: [1] })
    const antes = m.lerEstado()
    const base = JSON.parse(m.exportar())
    const ruins = [
      { versao: 1 }, { ...base, versao: 2 }, { ...base, diario: undefined }, { ...base, progresso: { 40: {} } },
      { ...base, ajustes: { ...base.ajustes, paleta: 'azul' } },
      { ...base, diario: [...base.diario, dia] },
      { ...base, diario: [{ ...dia, data: '2026-02-30' }] },
      { ...base, diario: [{ ...dia, id: '<x>' }] },
      { ...base, diario: [{ ...base.diario[0], cartas: [1, 2] }] },
    ]
    for (const r of [...ruins.map(x => JSON.stringify(x)), '', '[]']) expect(m.importar(r).ok).toBe(false)
    expect(m.lerEstado()).toBe(antes)
  })

  it('sem espaço para gravar, não troca os dados', async () => {
    const m = await abrir()
    const copia = m.exportar()
    m.acoes.favoritar(1)
    cheio = true
    expect(m.importar(copia).ok).toBe(false)
    expect(m.lerEstado().progresso[1].favorita).toBe(true)
  })
})

describe('caderno', () => {
  it('guarda as vertentes, as duplas, os métodos e a tiragem real, e a cópia devolve tudo', async () => {
    const m = await abrir()
    m.acoes.anotar(1, 'geral')
    m.acoes.anotar(1, 'no amor', 'amor')
    m.acoes.anotar(1, 'x', 'trabalho')
    m.acoes.anotar(1, '', 'trabalho')
    const id = m.acoes.salvarDupla({ a: 1, b: 2, texto: 'junto', categoria: 'Amor' })
    m.acoes.salvarDupla({ id, a: 2, b: 1, texto: 'mudou', categoria: '' })
    m.acoes.salvarMetodo({ nome: 'Ferradura', posicoes: ['Passado', ''], como: 'sete cartas' })
    m.acoes.salvarTiragem({ tiragem: 'livre', cartas: Array.from({ length: 20 }, (_, i) => i + 1), externa: true, data: '2026-12-01', metodo: { nome: 'Minha', posicoes: ['A'] } })
    const antes = m.lerEstado()
    expect(antes.progresso[1]).toEqual({ estudada: false, favorita: false, nota: 'geral', amor: 'no amor', acertos: 0, erros: 0 })
    expect(antes.duplas).toMatchObject([{ id, a: 2, b: 1, texto: 'mudou', categoria: '' }])
    const copia = m.exportar()
    dados.clear()
    const n = await abrir()
    expect(n.importar(copia)).toEqual({ ok: true })
    expect(n.lerEstado()).toEqual(antes)
  })

  it('abre dados antigos, sem os campos novos', async () => {
    const m = await abrir()
    m.acoes.anotar(3, 'antiga')
    const { duplas, metodos, ...velho } = JSON.parse(m.exportar())
    expect([duplas, metodos]).toEqual([[], []])
    dados.set(m.CHAVE, JSON.stringify(velho))
    const n = await abrir()
    expect(n.lerEstado()).toMatchObject({ duplas: [], metodos: [], progresso: { 3: { nota: 'antiga' } } })
  })

  it('apagar e desfazer devolve ao mesmo lugar', async () => {
    const { acoes, lerEstado } = await abrir()
    const ids = ['c', 'b', 'a'].map(nome => acoes.salvarMetodo({ nome, posicoes: [], como: '' }))
    const antes = lerEstado().metodos
    const desfazer = acoes.apagarMetodo(ids[1])
    expect(lerEstado().metodos.map(x => x.nome)).toEqual(['a', 'c'])
    desfazer()
    desfazer()
    expect(lerEstado().metodos).toEqual(antes)
  })

  it('recusa dupla com a mesma carta', async () => {
    const { acoes, lerEstado } = await abrir()
    expect(() => acoes.salvarDupla({ a: 4, b: 4, texto: '', categoria: '' })).toThrow()
    expect(lerEstado().duplas).toEqual([])
  })
})

describe('seletor', () => {
  it('mantém a referência quando o resultado é igual', async () => {
    const m = await abrir()
    const ler = m.memorizar(e => e.diario.map(r => r.id))
    const antes = ler()
    expect(ler()).toBe(antes)
    m.acoes.favoritar(1)
    expect(ler()).toBe(antes)
    m.acoes.salvarDia(1)
    expect(ler()).not.toBe(antes)
  })

  it('o hook aceita seletor que cria objetos', async () => {
    const m = await abrir()
    const Tela = () => createElement('p', null, m.useEstado(e => ({ n: e.diario.length })).n)
    expect(renderToString(createElement(Tela))).toBe('<p>0</p>')
  })
})
