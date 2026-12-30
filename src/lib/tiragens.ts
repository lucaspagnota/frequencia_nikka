import type { PosicaoTiragem, RegistroTiragem, Tiragem, TiragemId } from '../types'

const p = (nome: string, dica: string): PosicaoTiragem => ({ nome, dica })

const fila = (inicio: number, n: number) => Array.from({ length: n }, (_, i) => inicio + i)

const LIVRE_PADRAO = 3
export const LIVRE_MAXIMO = 12
/** Numa tiragem feita com o baralho dela, na vida real, cabem todas as cartas. */
export const REAL_MAXIMO = 36

function livre(n: number, maximo = LIVRE_MAXIMO): Tiragem {
  if (!Number.isInteger(n) || n < 1 || n > maximo) throw new RangeError(`A tiragem livre vai de 1 a ${maximo} cartas`)
  const colunas = n === 4 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 6
  const desenho: number[][] = []
  for (let i = 0; i < n; i += colunas) desenho.push(fila(i, Math.min(colunas, n - i)))
  return {
    id: 'livre',
    nome: 'Tiragem livre',
    descricao: 'Você escolhe de 1 a 12 cartas e lê em sequência, sem posições fixas. Boa para treinar frases.',
    desenho,
    posicoes: fila(1, n).map(i => p(`Carta ${i}`, i === 1 ? 'Abre a frase: é o assunto.' : i === n ? 'Fecha a frase: mostra para onde ela vai.' : 'Continua a frase: qualifica a carta anterior.')),
  }
}

const COLUNAS_TABLEAU = ['o começo do assunto', 'o que ainda pesa', 'o que se aproxima', 'o centro, lado de dentro', 'o centro, lado de fora', 'o que se afasta', 'o que se prepara', 'o fim do trecho']
const LINHAS_TABLEAU = ['o que está na cabeça', 'o que acontece agora', 'o que sustenta a situação', 'o que está na base']

const posicoesTableau: PosicaoTiragem[] = [
  ...LINHAS_TABLEAU.flatMap((linha, l) =>
    COLUNAS_TABLEAU.map((coluna, c) => p(`Casa ${l * 8 + c + 1}`, `Linha ${l + 1}: ${linha}. Coluna ${c + 1}: ${coluna}.`))),
  ...fila(33, 4).map(n => p(`Casa ${n}`, 'Linha final: leia as quatro cartas juntas, como fecho da leitura.')),
]

export const TIRAGENS: Tiragem[] = [
  {
    id: 'uma', nome: 'Uma carta',
    descricao: 'Um foco só. Ideal para conhecer uma carta de cada vez.',
    desenho: [[0]],
    posicoes: [p('Mensagem', 'O ponto principal da pergunta. Leia a essência da carta e só depois o tema.')],
  },
  {
    id: 'duas', nome: 'Duas cartas',
    descricao: 'O que está acontecendo e o que fazer a respeito. A primeira combinação para treinar.',
    desenho: [[0, 1]],
    posicoes: [
      p('Situação', 'O que está em jogo agora.'),
      p('Conselho', 'A atitude que ajuda diante dessa situação.'),
    ],
  },
  {
    id: 'tres', nome: 'Três cartas',
    descricao: 'Uma linha do tempo curta. A carta do meio é o assunto, e as das pontas contam de onde vem e para onde vai.',
    desenho: [[0, 1, 2]],
    posicoes: [
      p('Passado', 'O que trouxe a situação até aqui.'),
      p('Presente', 'O coração do assunto, hoje.'),
      p('Futuro', 'A tendência, se tudo seguir como está.'),
    ],
  },
  {
    id: 'cruz', nome: 'Cruz de quatro',
    descricao: 'Compara o que ajuda e o que dificulta antes de chegar ao conselho e ao caminho.',
    desenho: [[null, 2, null], [0, null, 1], [null, 3, null]],
    posicoes: [
      p('A favor', 'O que ajuda e pode ser usado como apoio.'),
      p('Contra', 'O que dificulta ou pede cuidado.'),
      p('Conselho', 'Como agir diante das duas primeiras cartas.'),
      p('Caminho', 'Para onde a situação tende a ir.'),
    ],
  },
  {
    id: 'cinco', nome: 'Cinco em linha',
    descricao: 'Uma frase completa. Comece pelo centro, depois leia da esquerda para a direita.',
    desenho: [[0, 1, 2, 3, 4]],
    posicoes: [
      p('Raiz', 'A origem do assunto.'),
      p('Passado recente', 'O que acabou de influenciar a situação.'),
      p('Centro', 'O tema da leitura. As outras cartas falam dele.'),
      p('Próximo passo', 'O que está se formando.'),
      p('Desfecho', 'A tendência final da frase.'),
    ],
  },
  {
    id: 'nove', nome: 'Quadro de nove',
    descricao: 'Três linhas e três colunas em volta de um centro. As colunas falam do tempo e as linhas, da camada do assunto.',
    desenho: [[0, 1, 2], [3, 4, 5], [6, 7, 8]],
    posicoes: [
      p('Ideia antiga', 'Coluna do passado, linha dos pensamentos.'),
      p('Ideia atual', 'Coluna do presente, linha dos pensamentos.'),
      p('Ideia que nasce', 'Coluna do futuro, linha dos pensamentos.'),
      p('Fato passado', 'Coluna do passado, linha dos acontecimentos.'),
      p('Centro', 'O tema da leitura. Combine com cada carta ao redor.'),
      p('Fato próximo', 'Coluna do futuro, linha dos acontecimentos.'),
      p('Base antiga', 'Coluna do passado, linha do que sustenta.'),
      p('Base atual', 'Coluna do presente, linha do que sustenta.'),
      p('Base que se forma', 'Coluna do futuro, linha do que sustenta.'),
    ],
  },
  {
    id: 'piramide', nome: 'Pirâmide',
    descricao: 'Dez cartas lidas de baixo para cima: da base ampla até uma única carta de síntese.',
    desenho: [[9], [7, 8], [4, 5, 6], [0, 1, 2, 3]],
    posicoes: [
      p('Base 1', 'Fatos que sustentam a situação: o mais antigo.'),
      p('Base 2', 'Fatos que sustentam a situação: o que se repete.'),
      p('Base 3', 'Fatos que sustentam a situação: o que está à vista.'),
      p('Base 4', 'Fatos que sustentam a situação: o mais recente.'),
      p('Sentimento', 'O que você sente a respeito.'),
      p('Tensão', 'O nó que liga as cartas da base.'),
      p('Ambiente', 'A influência de pessoas e do lugar.'),
      p('Escolha', 'O que depende de você.'),
      p('Movimento', 'O que tende a acontecer por conta própria.'),
      p('Síntese', 'O topo: resume a leitura inteira em uma carta.'),
    ],
  },
  {
    id: 'tableau', nome: 'Grand Tableau',
    descricao: 'O baralho inteiro na mesa: quatro linhas de oito e uma de quatro. Comece pelo miolo, pelos cantos e pela vizinhança do Cigano e da Cigana.',
    desenho: [
      fila(0, 8), fila(8, 8), fila(16, 8), fila(24, 8),
      [null, null, 32, 33, 34, 35, null, null],
    ],
    posicoes: posicoesTableau,
  },
  livre(LIVRE_PADRAO),
]

export const NOTA_TIRAGENS = 'Nomes e posições são uma convenção de estudo deste app. Cada escola tem a sua, e você pode adaptar.'

/** `n` só vale para 'livre' (1 a 12). */
export function tiragem(id: TiragemId, n?: number): Tiragem {
  if (id === 'livre') return livre(n ?? LIVRE_PADRAO)
  const t = TIRAGENS.find(x => x.id === id)
  if (!t) throw new RangeError(`Tiragem inexistente: ${id}`)
  return t
}

/** A tiragem de um registro, com os nomes do método dela quando houver. */
export function tiragemDe(r: Pick<RegistroTiragem, 'tiragem' | 'cartas' | 'metodo'>): Tiragem {
  if (r.tiragem !== 'livre') return tiragem(r.tiragem)
  const t = livre(r.cartas.length, REAL_MAXIMO)
  if (!r.metodo) return t
  const nomes = r.metodo.posicoes
  return { ...t, nome: r.metodo.nome, posicoes: t.posicoes.map((x, i) => (nomes[i] ? { nome: nomes[i], dica: '' } : x)) }
}

/** Vazio quando o desenho não tem centro (duas cartas, cruz, pirâmide). */
export function centro(t: Tiragem): number[] {
  switch (t.id) {
    case 'uma': return [0]
    case 'tres': return [1]
    case 'cinco': return [2]
    case 'nove': return [4]
    case 'tableau': return [11, 12, 19, 20]
    case 'livre': {
      const n = t.posicoes.length
      if (n === 2) return []
      return n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]
    }
    default: return []
  }
}

export function espelhos(t: Tiragem): [number, number][] {
  switch (t.id) {
    case 'tres': return [[0, 2]]
    case 'cruz': return [[0, 1], [2, 3]]
    case 'cinco': return [[0, 4], [1, 3]]
    case 'nove': return [[0, 8], [1, 7], [2, 6], [3, 5]]
    case 'piramide': return [[0, 3], [4, 6]]
    case 'tableau': return [[0, 31], [7, 24]]
    case 'livre': {
      // Cartas coladas já são lidas como par vizinho.
      const n = t.posicoes.length
      return fila(0, Math.floor(n / 2)).map((i): [number, number] => [i, n - 1 - i]).filter(([a, b]) => b - a > 1)
    }
    default: return []
  }
}

/** Vizinhas na ordem de leitura; nas tiragens em quadro, o par não atravessa de uma linha para outra. */
export function paresVizinhos(t: Tiragem): [number, number][] {
  const emLinhas = t.id === 'nove' || t.id === 'piramide' || t.id === 'tableau'
  const linhas = emLinhas
    ? t.desenho.map(l => l.filter(i => i !== null)).sort((a, b) => a[0] - b[0])
    : [fila(0, t.posicoes.length)]
  return linhas.flatMap(l => l.slice(1).map((b, i): [number, number] => [l[i], b]))
}
