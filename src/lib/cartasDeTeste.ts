import type { Carta } from '../types'

/** Baralho fictício completo, só para os testes de lógica. */
export function cartaFicticia(id: number, combos: number[] = []): Carta {
  return {
    id, nome: `A Figura${id}`, nomeCurto: `Figura${id}`, outrosNomes: [`Apelido${id}`],
    naipe: { valor: String(id), simbolo: 'copas' }, polaridade: 'neutra', simNao: 'talvez', simNaoTexto: 't',
    palavrasChave: [`palavra${id}a`, `palavra${id}b`, `palavra${id}c`, 'comum'],
    essencia: `Essência ${id}.`, simbolo: 's',
    temas: { amor: 't', trabalho: 't', dinheiro: 't', saude: 't', espiritual: 't' },
    conselho: 'c', sombra: 's', tempo: 't', pessoa: 'p', variacoes: 'v',
    compor: {
      sujeito: `uma força${id} que chega`, qualidade: `que move${id}`, desfecho: `o fim${id}`,
      amor: `amor${id}`, trabalho: `trabalho${id}`, conselho: `faça${id}`,
    },
    dia: { tema: `Tema ${id}`, observar: 'o', conselho: 'c', proximas24h: 'p', pergunta: 'p' },
    combinacoes: combos.map(com => ({ com, titulo: `Dupla ${id} ${com}`, texto: `Texto ${id} ${com}.` })),
  }
}

export const BARALHO_FICTICIO: Carta[] = Array.from({ length: 36 }, (_, i) =>
  cartaFicticia(i + 1, [((i + 1) % 36) + 1, ((i + 4) % 36) + 1]))
