import type { Carta, ProgressoCarta } from '../types'
import { CARTAS, normalizar } from './cartas'
import { aleatorio, embaralhar } from './sorteio'

export type ModoQuiz = 'carta' | 'significado' | 'combinacao'
export interface Pergunta {
  modo: ModoQuiz
  enunciado: string
  cartas: number[]
  /** id: número da carta; em 'combinacao', primeira * 100 + segunda */
  opcoes: { id: number; texto: string }[]
  /** id da opção correta */
  certa: number
  explicacao: string
  /** as alternativas são cartas, não textos */
  porCarta?: boolean
  /** o que foi perguntado, para não repetir na mesma rodada */
  chave: string
}

export const TOTAL_OPCOES = 4

/** Errar aumenta a chance de a carta voltar; acertar diminui, sem nunca zerar. */
export function pesoDaCarta(p?: Pick<ProgressoCarta, 'acertos' | 'erros'>): number {
  return (1 + 3 * (p?.erros ?? 0)) / (1 + (p?.acertos ?? 0))
}

let ultimaCarta = 0

function escolherCarta(candidatas: Carta[], progresso: Record<number, ProgressoCarta>): Carta {
  const semRepetir = candidatas.filter(c => c.id !== ultimaCarta)
  const lista = semRepetir.length ? semRepetir : candidatas
  const pesos = lista.map(c => pesoDaCarta(progresso[c.id]))
  let alvo = (aleatorio(2 ** 32) / 2 ** 32) * pesos.reduce((s, p) => s + p, 0)
  const i = pesos.findIndex(p => (alvo -= p) < 0)
  const escolhida = lista[i < 0 ? lista.length - 1 : i]
  ultimaCarta = escolhida.id
  return escolhida
}

function pistas(c: Carta): string[] {
  // Uma palavra-chave com o nome da carta entregaria a resposta.
  const nome = normalizar(c.nomeCurto)
  const boas = c.palavrasChave.filter(k => !normalizar(k).includes(nome))
  return (boas.length ? boas : c.palavrasChave).slice(0, 3)
}

const significado = (c: Carta) => pistas(c).join(', ')

function distratoras(certa: Carta): Carta[] {
  const daCerta = new Set(certa.palavrasChave.map(normalizar))
  const compartilhadas = (c: Carta) => c.palavrasChave.filter(k => daCerta.has(normalizar(k))).length
  // Embaralhar antes de ordenar mantém o acaso entre as igualmente boas; com 36 cartas, sobram muitas sem palavra em comum.
  return embaralhar(CARTAS.filter(c => c.id !== certa.id))
    .sort((a, b) => compartilhadas(a) - compartilhadas(b))
    .filter((c, i, xs) => {
      const texto = normalizar(significado(c))
      return texto !== normalizar(significado(certa)) && xs.findIndex(x => normalizar(significado(x)) === texto) === i
    })
    .slice(0, TOTAL_OPCOES - 1)
}

function perguntaCombinacao(progresso: Record<number, ProgressoCarta>): Pergunta | null {
  const comCombos = CARTAS.filter(c => c.combinacoes.some(x => CARTAS.some(y => y.id === x.com)))
  if (!comCombos.length) return null
  const a = escolherCarta(comCombos, progresso)
  const possiveis = a.combinacoes.filter(x => CARTAS.some(y => y.id === x.com))
  const combo = possiveis[aleatorio(possiveis.length)]
  const b = CARTAS.find(c => c.id === combo.com)!
  const usados = new Set([normalizar(combo.titulo)])
  const opcoes = [{ id: a.id * 100 + b.id, texto: combo.titulo }]
  // Combinações com uma das duas cartas teriam sentido parecido demais para servir de alternativa errada.
  const outras = CARTAS.filter(c => c.id !== a.id && c.id !== b.id)
    .flatMap(c => c.combinacoes.filter(x => x.com !== a.id && x.com !== b.id).map(x => ({ id: c.id * 100 + x.com, texto: x.titulo })))
  for (const o of embaralhar(outras)) {
    if (opcoes.length === TOTAL_OPCOES) break
    const chave = normalizar(o.texto)
    if (usados.has(chave)) continue
    usados.add(chave)
    opcoes.push(o)
  }
  if (opcoes.length < TOTAL_OPCOES) return null
  return {
    modo: 'combinacao',
    chave: `combinacao-${a.id * 100 + b.id}`,
    enunciado: `O que costuma indicar a dupla ${a.nomeCurto} e ${b.nomeCurto}, nesta ordem?`,
    cartas: [a.id, b.id],
    opcoes: embaralhar(opcoes),
    certa: a.id * 100 + b.id,
    explicacao: `${combo.titulo}: ${combo.texto}`,
  }
}

const MODOS: ModoQuiz[] = ['carta', 'significado', 'combinacao']

export function gerarPergunta(progresso: Record<number, ProgressoCarta>, modo: ModoQuiz = MODOS[aleatorio(MODOS.length)]): Pergunta {
  if (CARTAS.length < TOTAL_OPCOES) throw new Error('O treino precisa de pelo menos 4 cartas com conteúdo')
  if (modo === 'combinacao') {
    const p = perguntaCombinacao(progresso)
    if (p) return p
    modo = 'carta'
  }
  const certa = escolherCarta(CARTAS, progresso)
  const texto = modo === 'carta' ? significado : (c: Carta) => c.nome
  return {
    modo,
    chave: `${modo}-${certa.id}`,
    porCarta: modo === 'significado',
    enunciado: modo === 'carta' ? `O que significa ${certa.nome}?` : `Qual carta fala de ${significado(certa)}?`,
    cartas: [certa.id],
    opcoes: embaralhar([certa, ...distratoras(certa)].map(c => ({ id: c.id, texto: texto(c) }))),
    certa: certa.id,
    explicacao: certa.essencia,
  }
}
