import type { Ajustes, Dupla, Estado, Metodo, PaletaId, ProgressoCarta, Registro, Retorno, TiragemId } from '../types'
import { ehCartaValida } from './cartas'
import { horaValida } from './lembrete'
import { REAL_MAXIMO, TIRAGENS } from './tiragens'

const PALETAS: PaletaId[] = ['mistica', 'vinho', 'meia-noite', 'floresta', 'lavanda', 'rosa-cha', 'roxo-dourado']
const TEXTOS: Ajustes['texto'][] = ['normal', 'grande', 'maior']
const RETORNOS: Retorno[] = ['confirmou', 'parte', 'nao']
const EXTRAS = ['amor', 'trabalho', 'dinheiro'] as const

class Invalido extends Error {}

function exigir(condicao: unknown, onde: string): asserts condicao {
  if (!condicao) throw new Invalido(onde)
}

function objeto(v: unknown, onde: string): Record<string, unknown> {
  exigir(typeof v === 'object' && v !== null && !Array.isArray(v), onde)
  return v as Record<string, unknown>
}

const texto = (v: unknown, onde: string): string => {
  exigir(typeof v === 'string', onde)
  return v
}
const logico = (v: unknown, onde: string): boolean => {
  exigir(typeof v === 'boolean', onde)
  return v
}
const contagem = (v: unknown, onde: string): number => {
  exigir(typeof v === 'number' && Number.isSafeInteger(v) && v >= 0, onde)
  return v
}
const umDe = <T extends string>(v: unknown, opcoes: T[], onde: string): T => {
  exigir(opcoes.includes(v as T), onde)
  return v as T
}

export function dataValida(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [ano, mes, dia] = v.split('-').map(Number)
  const d = new Date(Date.UTC(ano, mes - 1, dia))
  return d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
}

function progressoDaCarta(v: unknown, onde: string): ProgressoCarta {
  const p = objeto(v, onde)
  // vazio não se guarda: cópias antigas nem têm estes campos
  const extras = Object.fromEntries(EXTRAS.flatMap(k => (p[k] === undefined || texto(p[k], onde) === '' ? [] : [[k, p[k] as string]])))
  return {
    ...extras,
    estudada: logico(p.estudada, onde), favorita: logico(p.favorita, onde), nota: texto(p.nota, onde),
    acertos: contagem(p.acertos, onde), erros: contagem(p.erros, onde),
  }
}

// O id entra em rotas, como #registro-<id>.
const identificacao = (v: unknown, onde: string): string => {
  exigir(typeof v === 'string' && /^[a-z0-9-]+$/i.test(v), `${onde}: identificação`)
  return v
}
const nomes = (v: unknown, onde: string): string[] => {
  exigir(Array.isArray(v) && v.length <= REAL_MAXIMO, onde)
  return v.map(x => texto(x, onde))
}

function dupla(v: unknown, onde: string): Dupla {
  const d = objeto(v, onde)
  exigir(ehCartaValida(d.a) && ehCartaValida(d.b) && d.a !== d.b, `${onde}: cartas`)
  return { id: identificacao(d.id, onde), a: d.a, b: d.b, texto: texto(d.texto, onde), categoria: texto(d.categoria, onde), criadoEm: contagem(d.criadoEm, onde) }
}

function metodo(v: unknown, onde: string): Metodo {
  const m = objeto(v, onde)
  return { id: identificacao(m.id, onde), nome: texto(m.nome, onde), posicoes: nomes(m.posicoes, onde), como: texto(m.como, onde), criadoEm: contagem(m.criadoEm, onde) }
}

/** Lista que as cópias antigas não têm. */
function lista<T extends { id: string }>(v: unknown, ler: (x: unknown, onde: string) => T, nome: string): T[] {
  if (v === undefined) return []
  exigir(Array.isArray(v), nome)
  const xs = v.map((x, i) => ler(x, `${nome} ${i + 1}`))
  exigir(new Set(xs.map(x => x.id)).size === xs.length, `${nome}: repetidos`)
  return xs
}

function registro(v: unknown, onde: string): Registro {
  const r = objeto(v, onde)
  const id = identificacao(r.id, onde)
  const criadoEm = contagem(r.criadoEm, `${onde}: horário`)
  if (r.tipo === 'dia') {
    exigir(dataValida(r.data), `${onde}: data`)
    exigir(ehCartaValida(r.carta), `${onde}: carta`)
    return { tipo: 'dia', id, data: r.data, carta: r.carta, reflexao: texto(r.reflexao, `${onde}: reflexão`), criadoEm }
  }
  exigir(r.tipo === 'tiragem', `${onde}: tipo`)
  const tiragem = umDe<TiragemId>(r.tiragem, TIRAGENS.map(t => t.id), `${onde}: tiragem`)
  exigir(Array.isArray(r.cartas) && r.cartas.every(ehCartaValida), `${onde}: cartas`)
  const cartas = [...r.cartas] as number[]
  exigir(new Set(cartas).size === cartas.length, `${onde}: carta repetida`)
  const quantidadeCerta = tiragem === 'livre'
    ? cartas.length >= 1 && cartas.length <= REAL_MAXIMO
    : cartas.length === TIRAGENS.find(t => t.id === tiragem)!.posicoes.length
  exigir(quantidadeCerta, `${onde}: quantidade de cartas`)
  exigir(r.data === undefined || dataValida(r.data), `${onde}: data`)
  const m = r.metodo === undefined ? undefined : objeto(r.metodo, `${onde}: método`)
  return {
    ...(r.data !== undefined && { data: r.data }),
    ...(m && { metodo: { nome: texto(m.nome, `${onde}: método`), posicoes: nomes(m.posicoes, `${onde}: método`) } }),
    tipo: 'tiragem', id, tiragem, cartas, criadoEm,
    pergunta: texto(r.pergunta, `${onde}: pergunta`), externa: logico(r.externa, `${onde}: origem`),
    notas: texto(r.notas, `${onde}: notas`),
    retorno: r.retorno === null ? null : umDe(r.retorno, RETORNOS, `${onde}: retorno`),
    retornoTexto: texto(r.retornoTexto, `${onde}: retorno`),
  }
}

/** Reconstrói o estado só com campos conhecidos, ou diz onde está o primeiro problema. */
export function validarEstado(v: unknown): { ok: true; estado: Estado } | { ok: false; erro: string } {
  try {
    const e = objeto(v, 'formato do arquivo')
    exigir(e.versao === 1, 'versão da cópia')
    const a = objeto(e.ajustes, 'ajustes')
    exigir(horaValida(a.horaLembrete), 'hora do lembrete')
    const progresso: Record<number, ProgressoCarta> = {}
    for (const [chave, valor] of Object.entries(objeto(e.progresso, 'progresso'))) {
      exigir(/^\d{1,2}$/.test(chave) && ehCartaValida(Number(chave)), 'número de carta no progresso')
      progresso[Number(chave)] = progressoDaCarta(valor, `progresso da carta ${chave}`)
    }
    exigir(Array.isArray(e.diario), 'diário')
    const diario = e.diario.map((r, i) => registro(r, `registro ${i + 1} do diário`))
    exigir(new Set(diario.map(r => r.id)).size === diario.length, 'registros repetidos no diário')
    const datas = diario.flatMap(r => (r.tipo === 'dia' ? [r.data] : []))
    exigir(new Set(datas).size === datas.length, 'duas cartas do dia na mesma data')
    return {
      ok: true,
      estado: {
        versao: 1,
        ajustes: { paleta: umDe(a.paleta, PALETAS, 'paleta'), texto: umDe(a.texto, TEXTOS, 'tamanho do texto'), horaLembrete: a.horaLembrete, visual: a.visual === 2 || a.visual === 3 ? a.visual : 1 },
        progresso, diario,
        duplas: lista(e.duplas, dupla, 'combinação'), metodos: lista(e.metodos, metodo, 'método'),
      },
    }
  } catch (erro) {
    if (erro instanceof Invalido) return { ok: false, erro: erro.message }
    throw erro
  }
}
