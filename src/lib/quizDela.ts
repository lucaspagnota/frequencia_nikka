import type { CampoCarta, Dupla, Estado } from '../types'
import { CAMPOS } from './anotacoes'
import { carta, CARTAS, normalizar } from './cartas'
import { pesoDaCarta, TOTAL_OPCOES, type ModoQuiz, type Pergunta } from './quiz'
import { aleatorio, embaralhar } from './sorteio'

/** Perguntas tiradas do que ela escreveu: nas cartas e nas combinações. */
type Dados = Pick<Estado, 'progresso' | 'duplas'>
type Item = { chave: string; cartas: number[]; texto: string } & ({ campo: CampoCarta } | { dupla: Dupla })
export type ModoDela = ModoQuiz | 'misto'

const COM_ACENTO: Record<string, string> = { a: 'aáàâã', e: 'eéê', i: 'ií', o: 'oóôõ', u: 'uú', c: 'cç' }

/** O nome da carta no meio da frase entregaria a resposta. */
export function esconderNome(texto: string, id: number): string {
  const c = carta(id)
  const nomes = [c.nomeCurto, ...c.outrosNomes].map(n => normalizar(n).replace(/^(o|a|os|as) /, '').replace(/s$/, ''))
    .filter(n => n.length > 2).sort((a, b) => b.length - a.length)
    .map(n => [...n].map(l => (COM_ACENTO[l] ? `[${COM_ACENTO[l]}]` : l)).join(''))
  // sem lookbehind: os iPhones antigos não entendem
  return texto.normalize('NFC').replace(new RegExp(`(^|[^\\p{L}])(?:${nomes.join('|')})s?(?!\\p{L})`, 'giu'), '$1___')
}

const letras = (s: string) => s.replace(/[^\p{L}]/gu, '').length
const cortar = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`)

/** Frases da anotação; as curtas demais seguem junto da vizinha. */
export function frases(texto: string): string[] {
  const partes: string[] = []
  for (const f of texto.replace(/([.!?;])\s+/g, '$1\n').split(/\n+/).map(x => x.trim()).filter(Boolean)) {
    const ultima = partes.length - 1
    if (ultima >= 0 && letras(partes[ultima]) < 18) partes[ultima] += ` ${f}`
    else partes.push(f)
  }
  if (partes.length > 1 && letras(partes[partes.length - 1]) < 18) { const fim = partes.pop()!; partes[partes.length - 1] += ` ${fim}` }
  return partes
}

function trecho(texto: string, esconder: number[], max: number): string {
  const xs = frases(texto).map(f => esconder.reduce(esconderNome, f)).filter(f => letras(f) >= 3)
  return xs.length ? cortar(xs[aleatorio(xs.length)], max) : ''
}

function itens({ progresso, duplas }: Dados): Item[] {
  const deCartas = CARTAS.flatMap(c => CAMPOS.flatMap(({ id: campo }): Item[] => {
    const texto = progresso[c.id]?.[campo]?.trim() ?? ''
    return trecho(texto, [c.id], 999) ? [{ chave: `${campo}-${c.id}`, cartas: [c.id], texto, campo }] : []
  }))
  const deDuplas = duplas.flatMap((d): Item[] => (trecho(d.texto, [d.a, d.b], 999) ? [{ chave: `dupla-${d.id}`, cartas: [d.a, d.b], texto: d.texto.trim(), dupla: d }] : []))
  return [...deCartas, ...deDuplas]
}

const doMesmoCampo = (xs: Item[], campo: CampoCarta) => xs.filter(x => 'campo' in x && x.campo === campo)
const distintos = (xs: Item[]) => new Set(xs.map(x => normalizar(x.texto))).size

function modosDe(x: Item, todos: Item[]): ModoQuiz[] {
  if ('dupla' in x) return ['combinacao']
  return distintos(doMesmoCampo(todos, x.campo)) >= TOTAL_OPCOES ? ['carta', 'significado'] : ['significado']
}
const servem = (dados: Dados, modo: ModoDela) => {
  const todos = itens(dados)
  return { todos, xs: todos.filter(x => modo === 'misto' || modosDe(x, todos).includes(modo)) }
}

/** Quantas perguntas diferentes dá para fazer com o que ela já escreveu. */
export const quantasDela = (dados: Dados, modo: ModoDela): number => servem(dados, modo).xs.length

const NO_CAMPO: Record<CampoCarta, string> = { nota: '', amor: ' no amor', trabalho: ' no trabalho', dinheiro: ' no financeiro' }

/** As outras alternativas: textos dela, diferentes do certo e entre si. */
function comTextos(certo: Item, outros: Item[]): Pergunta['opcoes'] | null {
  const usados = new Set<string>()
  const opcoes: Pergunta['opcoes'] = []
  const todosIds = certo.cartas
  for (const x of [certo, ...embaralhar(outros)]) {
    // o nome da carta certa também sai das erradas, senão elas se entregam
    const texto = trecho(x.texto, [...new Set([...x.cartas, ...todosIds])], 95)
    if (!texto || usados.has(normalizar(texto))) continue
    usados.add(normalizar(texto))
    opcoes.push({ id: opcoes.length, texto })
    if (opcoes.length === TOTAL_OPCOES) return embaralhar(opcoes)
  }
  return null
}

const comCartas = (certa: number, fora: (id: number) => boolean): Pergunta['opcoes'] =>
  embaralhar([certa, ...embaralhar(CARTAS.map(c => c.id).filter(id => id !== certa && !fora(id))).slice(0, TOTAL_OPCOES - 1)]).map(id => ({ id, texto: carta(id).nome }))

/** `feitas` guarda as chaves já usadas nesta rodada; null quando não sobra nenhuma. */
export function gerarPerguntaDela(dados: Dados, modo: ModoDela, feitas: ReadonlySet<string> = new Set()): Pergunta | null {
  const { todos, xs } = servem(dados, modo)
  const livres = xs.filter(x => !feitas.has(x.chave))
  if (!livres.length) return null
  const pesos = livres.map(x => x.cartas.reduce((s, id) => s + pesoDaCarta(dados.progresso[id]), 0) / x.cartas.length)
  let alvo = (aleatorio(2 ** 32) / 2 ** 32) * pesos.reduce((s, p) => s + p, 0)
  const i = pesos.findIndex(p => (alvo -= p) < 0)
  const x = livres[i < 0 ? livres.length - 1 : i]
  const base = { chave: x.chave, cartas: x.cartas, explicacao: cortar(x.texto, 420) }

  if ('dupla' in x) {
    const [a, b] = x.cartas
    const mesma = (y: Item) => y.cartas.includes(a) && y.cartas.includes(b)
    const opcoes = aleatorio(2) ? comTextos(x, todos.filter(y => 'dupla' in y && !mesma(y))) : null
    if (opcoes) return { ...base, modo: 'combinacao', enunciado: `O que você anotou para ${carta(a).nomeCurto} e ${carta(b).nomeCurto}?`, opcoes, certa: 0 }
    const pista = trecho(x.texto, [b], 110)
    const igual = (id: number) => id === a || dados.duplas.some(d => d.a === a && d.b === id && normalizar(d.texto) === normalizar(x.texto))
    return { ...base, modo: 'combinacao', porCarta: true, enunciado: `${carta(a).nomeCurto} com qual carta? “${pista}”`, opcoes: comCartas(b, igual), certa: b }
  }

  const [id] = x.cartas
  const possiveis = modosDe(x, todos)
  const escolhido = modo === 'misto' || modo === 'combinacao' ? possiveis[aleatorio(possiveis.length)] : modo
  if (escolhido === 'carta') {
    const opcoes = comTextos(x, doMesmoCampo(todos, x.campo).filter(y => y !== x))
    if (opcoes) return { ...base, modo: 'carta', enunciado: `O que você anotou sobre ${carta(id).nome}${NO_CAMPO[x.campo]}?`, opcoes, certa: 0 }
  }
  const pista = trecho(x.texto, [id], 110)
  const igual = (n: number) => normalizar(dados.progresso[n]?.[x.campo] ?? '') === normalizar(x.texto)
  return { ...base, modo: 'significado', porCarta: true, enunciado: `De qual carta você escreveu${NO_CAMPO[x.campo]}: “${pista}”`, opcoes: comCartas(id, igual), certa: id }
}
