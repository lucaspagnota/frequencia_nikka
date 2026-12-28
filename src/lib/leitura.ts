import type { Carta, ComboCurado, LeituraPar, Tiragem } from '../types'
import { carta, ehCartaValida } from './cartas'
import { centro, espelhos, paresVizinhos } from './tiragens'

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const semPonto = (s: string) => s.trim().replace(/[.;,\s]+$/, '')

function comA(sintagma: string): string {
  const m = /^(os|as|o|a) /.exec(sintagma)
  if (!m) return `a ${sintagma}`
  const contracao = { o: 'ao', os: 'aos', a: 'à', as: 'às' }[m[1] as 'o' | 'os' | 'a' | 'as']
  return `${contracao} ${sintagma.slice(m[0].length)}`
}

function qualificar(sujeito: string, qualidade: string): string {
  // "uma notícia que chega que traz calma" soa truncado: duas relativas seguidas pedem "e".
  const duasRelativas = /\bque\b/.test(sujeito) && /^que\b/.test(qualidade)
  return `${sujeito}${duasRelativas ? ' e' : ''} ${qualidade}`
}

function pecas(c: Carta) {
  const k = c.compor
  return {
    sujeito: semPonto(k.sujeito), qualidade: semPonto(k.qualidade), desfecho: semPonto(k.desfecho),
    amor: semPonto(k.amor), trabalho: semPonto(k.trabalho), conselho: semPonto(k.conselho),
  }
}

// O mesmo par sempre recebe a mesma frase; sortear faria o texto mudar a cada visita e atrapalharia o estudo.
const variante = <T>(a: number, b: number, opcoes: T[]): T => opcoes[(a * 7 + b * 11) % opcoes.length]

const curada = (a: Carta, b: Carta): ComboCurado | undefined => a.combinacoes.find(x => x.com === b.id)

function emSequencia(a: number, b: number, primeiro: string, segundo: string): string {
  return variante(a, b, [
    `Primeiro, ${primeiro}; em seguida, ${segundo}.`,
    `No começo, ${primeiro}; mais adiante, ${segundo}.`,
    `${maiuscula(primeiro)}. Depois disso, ${segundo}.`,
  ])
}

function conselhos(a: number, b: number, primeiro: string, segundo: string): string {
  return variante(a, b, [
    `${maiuscula(primeiro)}. Depois, ${segundo}.`,
    `${maiuscula(primeiro)}. Em seguida, ${segundo}.`,
    `${maiuscula(primeiro)}. Só então ${segundo}.`,
  ])
}

function tituloComposto(a: Carta, b: Carta): string {
  const x = a.palavrasChave[0] ?? a.nomeCurto
  const y = b.palavrasChave.find(k => k.toLowerCase() !== x.toLowerCase()) ?? b.nomeCurto
  return `${maiuscula(x)} e ${y}`
}

function sinteseComposta(a: Carta, b: Carta): string {
  const assunto = qualificar(pecas(a).sujeito, pecas(b).qualidade)
  const fim = pecas(b).desfecho
  const frase = variante(a.id, b.id, [
    `${maiuscula(assunto)}. O resultado tende a ser ${fim}.`,
    `${maiuscula(assunto)}, e isso leva ${comA(fim)}.`,
    `O assunto é ${assunto}. Daí pode surgir ${fim}.`,
    `${maiuscula(assunto)}. Mais adiante, aparece ${fim}.`,
  ])
  const inversa = curada(b, a)
  return inversa && a.id !== b.id
    ? `${frase} Na ordem inversa, ${b.nomeCurto} e depois ${a.nomeCurto}, a tradição lê “${semPonto(inversa.titulo)}”.`
    : frase
}

export function lerPar(a: number, b: number): LeituraPar {
  const ca = carta(a)
  const cb = carta(b)
  const pa = pecas(ca)
  const pb = pecas(cb)
  const combo = curada(ca, cb)
  return {
    a, b,
    titulo: combo?.titulo ?? tituloComposto(ca, cb),
    sintese: combo?.texto ?? sinteseComposta(ca, cb),
    amor: emSequencia(a, b, pa.amor, pb.amor),
    trabalho: emSequencia(b, a, pa.trabalho, pb.trabalho),
    conselho: conselhos(a, b, pa.conselho, pb.conselho),
    origem: combo ? 'tradicao' : 'composta',
  }
}

export function lerTrio(a: number, b: number, c: number): { sintese: string; amor: string; trabalho: string; conselho: string } {
  const [ca, cb, cc] = [carta(a), carta(b), carta(c)]
  const [pa, pb, pc] = [pecas(ca), pecas(cb), pecas(cc)]
  const citacoes = [[ca, cb], [cb, cc]].flatMap(([x, y]) => {
    const combo = curada(x, y)
    return combo ? [` Na tradição, a dupla ${x.nomeCurto} e ${y.nomeCurto} fala de “${semPonto(combo.titulo)}”.`] : []
  })
  const trilha = (x: string, y: string, z: string) => `Primeiro, ${x}; no meio, ${y}; por fim, ${z}.`
  return {
    sintese: `${maiuscula(qualificar(pa.sujeito, pb.qualidade))}. Isso abre espaço para ${pc.sujeito}, e o resultado tende a ser ${pc.desfecho}.${citacoes.join('')}`,
    amor: trilha(pa.amor, pb.amor, pc.amor),
    trabalho: trilha(pa.trabalho, pb.trabalho, pc.trabalho),
    conselho: `${maiuscula(pa.conselho)}. Depois, ${pb.conselho}. Por fim, ${pc.conselho}.`,
  }
}

function frase(t: Tiragem, cartas: number[]): string | null {
  if (t.id === 'tableau' || cartas.length < 2 || cartas.length < t.posicoes.length) return null
  const em = (i: number) => pecas(carta(cartas[i]))
  const linhaDoTempo = (i: number) =>
    `No passado, ${em(i).sujeito}. No presente, ${em(i + 1).sujeito}. Daqui para a frente, ${em(i + 2).desfecho}.`
  switch (t.id) {
    case 'duas': return `A situação mostra ${em(0).sujeito}. O conselho é claro: ${em(1).conselho}.`
    case 'tres': return linhaDoTempo(0)
    case 'nove': return linhaDoTempo(3)
    case 'cruz': return `A favor, ${em(0).sujeito}. Contra, ${em(1).sujeito}. O conselho: ${em(2).conselho}. O caminho leva ${comA(em(3).desfecho)}.`
    case 'cinco': return `Na raiz, ${em(0).sujeito}. No centro, ${em(2).sujeito}. A tendência é ${em(4).desfecho}.`
    case 'piramide': return `Na base, ${em(0).sujeito}. No nó da situação, ${em(5).sujeito}. No topo, como síntese, ${em(9).desfecho}.`
    default: {
      const ultima = cartas.length - 1
      const meio = ultima > 1 ? ` No meio, ${em(Math.floor(cartas.length / 2)).sujeito}.` : ''
      return `Tudo começa com ${em(0).sujeito}.${meio} No fim, ${em(ultima).desfecho}.`
    }
  }
}

export interface GrupoTableau { nome: string; pares: LeituraPar[] }

/** As leituras-chave do Grand Tableau separadas por assunto; um grupo pode repetir par de outro. */
export function gruposTableau(cartas: number[]): GrupoTableau[] {
  const ler = (indices: number[][]) =>
    indices.filter(([i, j]) => ehCartaValida(cartas[i]) && ehCartaValida(cartas[j])).map(([i, j]) => lerPar(cartas[i], cartas[j]))
  const vizinhanca = (id: number) => {
    const i = cartas.indexOf(id)
    if (i < 0) return []
    // As 32 primeiras casas têm linhas de 8; as 4 últimas formam a linha centrada.
    const inicio = i < 32 ? i - (i % 8) : 32
    const fim = i < 32 ? inicio + 7 : 35
    return ler([[i - 1, i], [i, i + 1]].filter(([x, y]) => x >= inicio && y <= fim))
  }
  return [
    { nome: 'Miolo da mesa', pares: ler([[11, 12], [19, 20]]) },
    { nome: 'Quatro cantos', pares: ler([[0, 7], [24, 31]]) },
    { nome: `Ao redor de ${carta(28).nome}`, pares: vizinhanca(28) },
    { nome: `Ao redor de ${carta(29).nome}`, pares: vizinhanca(29) },
  ]
}

/** `centro` é o número da carta central (não o índice); null quando não há uma única carta no centro. */
export function lerTiragem(t: Tiragem, cartas: number[]): { pares: LeituraPar[]; centro: number | null; espelhos: LeituraPar[]; frase: string | null } {
  const ler = (indices: [number, number][]) =>
    indices.filter(([i, j]) => ehCartaValida(cartas[i]) && ehCartaValida(cartas[j])).map(([i, j]) => lerPar(cartas[i], cartas[j]))
  const meio = centro(t)
  const pares = t.id === 'tableau' ? gruposTableau(cartas).flatMap(g => g.pares) : ler(paresVizinhos(t))
  return {
    pares: pares.filter((x, i) => pares.findIndex(y => y.a === x.a && y.b === x.b) === i),
    centro: meio.length === 1 ? cartas[meio[0]] ?? null : null,
    espelhos: ler(espelhos(t)),
    frase: frase(t, cartas),
  }
}
