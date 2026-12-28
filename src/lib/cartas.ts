import type { Carta } from '../types'

export const TOTAL_CARTAS = 36

const arquivos = import.meta.glob<Carta>('../data/cards/*.json', { eager: true, import: 'default' })

export const CARTAS: Carta[] = Object.values(arquivos).sort((a, b) => a.id - b.id)

const porId = new Map(CARTAS.map(c => [c.id, c]))

export function ehCartaValida(id: unknown): id is number {
  return typeof id === 'number' && Number.isInteger(id) && id >= 1 && id <= TOTAL_CARTAS
}

// Só aparece em desenvolvimento, enquanto o arquivo da carta não existe.
function provisoria(id: number): Carta {
  const nome = `Carta ${id}`
  const pendente = 'Texto em preparação.'
  return {
    id, nome, nomeCurto: nome, outrosNomes: [],
    naipe: { valor: '', simbolo: 'copas' },
    polaridade: 'neutra', simNao: 'talvez', simNaoTexto: pendente,
    palavrasChave: [`tema da carta ${id}`], essencia: pendente, simbolo: pendente,
    temas: { amor: pendente, trabalho: pendente, dinheiro: pendente, saude: pendente, espiritual: pendente },
    conselho: pendente, sombra: pendente, tempo: pendente, pessoa: pendente, variacoes: pendente,
    compor: {
      sujeito: `o tema da carta ${id}`, qualidade: `com a marca da carta ${id}`, desfecho: `um passo ligado à carta ${id}`,
      amor: `o tema da carta ${id}`, trabalho: `o tema da carta ${id}`, conselho: `observe a carta ${id}`,
    },
    dia: { tema: nome, observar: pendente, conselho: pendente, proximas24h: pendente, pergunta: pendente },
    combinacoes: [],
  }
}

/** Lança RangeError fora de 1..36; valide números vindos da rota com ehCartaValida. */
export function carta(id: number): Carta {
  if (!ehCartaValida(id)) throw new RangeError(`Carta inexistente: ${id}`)
  let c = porId.get(id)
  if (!c) porId.set(id, (c = provisoria(id)))
  return c
}

const sufixo = (tamanho: 'p' | 'g') => (tamanho === 'p' ? '-p' : '')

export function arte(id: number, tamanho: 'p' | 'g'): string {
  return `${import.meta.env.BASE_URL}cards/${String(id).padStart(2, '0')}${sufixo(tamanho)}.webp`
}

export function verso(tamanho: 'p' | 'g'): string {
  return `${import.meta.env.BASE_URL}cards/verso${sufixo(tamanho)}.webp`
}

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** Todos os termos precisam aparecer; quem casa pelo nome vem primeiro. */
export function buscar(texto: string, cartas: Carta[] = CARTAS): Carta[] {
  const termos = normalizar(texto).split(' ').filter(Boolean)
  if (termos.length === 0) return cartas
  const achadas: { c: Carta; peso: number }[] = []
  for (const c of cartas) {
    if (termos.length === 1 && /^\d+$/.test(termos[0])) {
      if (c.id === Number(termos[0])) achadas.push({ c, peso: 0 })
      continue
    }
    const nome = normalizar(c.nome)
    const tudo = normalizar([c.nome, ...c.outrosNomes, ...c.palavrasChave, c.dia.tema].join(' '))
    if (!termos.every(t => tudo.includes(t))) continue
    achadas.push({ c, peso: termos.every(t => nome.includes(t)) ? 0 : 1 })
  }
  return achadas.sort((a, b) => a.peso - b.peso).map(x => x.c)
}
