import type { Carta, ComboCurado, LeituraPar, Tiragem } from '../types'
import { carta, ehCartaValida } from './cartas'
import { centro, espelhos, paresVizinhos } from './tiragens'

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const semPonto = (s: string) => s.trim().replace(/[.;,\s]+$/, '')

const semArtigo = (s: string) => s.replace(/^(os|as|o|a|uns|umas|um|uma) /i, '')
/** "A Chave" no meio da frase: "a Chave". */
const nome = (c: Carta) => c.nome.charAt(0).toLowerCase() + c.nome.slice(1)
/** Só junta "de" ao artigo definido: "de um ciclo" fica como está. */
const comDe = (s: string) => `de ${s}`.replace(/^de (os|as|o|a) /i, (_, artigo: string) => `d${artigo.toLowerCase()} `)
const verbo = (c: Carta, singular: string, plural: string) => /^(Os|As) /.test(c.nome) ? plural : singular

const opostas = (a: Carta, b: Carta) =>
  (a.polaridade === 'positiva' && b.polaridade === 'desafiadora') || (a.polaridade === 'desafiadora' && b.polaridade === 'positiva')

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

/** A primeira carta dá o assunto; a segunda, o tom. */
function assuntoETom(a: Carta, b: Carta, tema: 'amor' | 'trabalho'): string {
  const assunto = `${tema === 'amor' ? 'O tema' : 'A pauta'} é ${pecas(a)[tema]}`
  const contraste = opostas(a, b)
  const tom = `${verbo(b, contraste ? 'muda' : 'dá', contraste ? 'mudam' : 'dão')} o tom: ${pecas(b)[tema]}.`
  const acrescimo = `${verbo(b, 'traz', 'trazem')} ${pecas(b)[tema]}.`
  // Amor e trabalho aparecem juntos na tela: a ordem trocada evita a mesma construção nos dois.
  const final = variante(a.id, b.id, tema === 'amor' ? [tom, acrescimo] : [acrescimo, tom])
  return contraste ? `${assunto}, mas ${nome(b)} ${final}` : `${assunto}. ${b.nome} ${final}`
}

function conselhos(a: Carta, b: Carta): string {
  const primeiro = maiuscula(pecas(a).conselho)
  const segundo = pecas(b).conselho
  if (a.polaridade === 'positiva' && b.polaridade === 'desafiadora') return `${primeiro}, mas ${segundo}.`
  if (/ e /.test(primeiro)) return `${primeiro}. Ao mesmo tempo, ${segundo}.`
  return variante(a.id, b.id, [`${primeiro} e ${segundo}.`, `${primeiro}. Ao mesmo tempo, ${segundo}.`])
}

const tituloComposto = (a: Carta, b: Carta) => `${maiuscula(semArtigo(pecas(a).sujeito))} ${pecas(b).qualidade}`

const acao = (c: Carta) => `${nome(c)} ${pecas(c).desfecho}`

function assuntoEAcao(a: Carta, b: Carta): string {
  const { sujeito } = pecas(a)
  const assunto = variante(a.id, b.id, [`O assunto é ${sujeito}`, `A dupla trata ${comDe(sujeito)}`, `Tudo gira em torno ${comDe(sujeito)}`])
  return opostas(a, b) ? `${assunto}, mas ${acao(b)}.` : `${assunto}. ${maiuscula(acao(b))}.`
}

function sinteseComposta(a: Carta, b: Carta): string {
  const inversa = curada(b, a)
  return inversa
    ? `${assuntoEAcao(a, b)} Na ordem inversa, ${b.nomeCurto} e depois ${a.nomeCurto}, a tradição lê “${semPonto(inversa.titulo)}”.`
    : assuntoEAcao(a, b)
}

export function lerPar(a: number, b: number): LeituraPar {
  const ca = carta(a)
  const cb = carta(b)
  const combo = curada(ca, cb)
  return {
    a, b,
    titulo: combo?.titulo ?? tituloComposto(ca, cb),
    sintese: combo?.texto ?? sinteseComposta(ca, cb),
    amor: assuntoETom(ca, cb, 'amor'),
    trabalho: assuntoETom(ca, cb, 'trabalho'),
    conselho: conselhos(ca, cb),
    origem: combo ? 'tradicao' : 'composta',
  }
}

function citacoes(a: Carta, b: Carta, c: Carta): string {
  const [primeira, segunda] = [[a, b], [b, c]].flatMap(([x, y]) => {
    const combo = curada(x, y)
    return combo ? [{ dupla: `${x.nomeCurto} e ${y.nomeCurto}`, titulo: `“${semPonto(combo.titulo)}”` }] : []
  })
  if (!primeira) return ''
  const inicio = ` Na tradição, a dupla ${primeira.dupla} fala de ${primeira.titulo}`
  return segunda ? `${inicio}; já ${segunda.dupla}, de ${segunda.titulo}.` : `${inicio}.`
}

export function lerTrio(a: number, b: number, c: number): { sintese: string; amor: string; trabalho: string; conselho: string } {
  const [ca, cb, cc] = [carta(a), carta(b), carta(c)]
  const { sujeito } = pecas(ca)
  const fecho = (tema: 'amor' | 'trabalho') =>
    `${assuntoETom(ca, cb, tema)} Para fechar, ${nome(cc)} ${verbo(cc, 'acrescenta', 'acrescentam')} ${pecas(cc)[tema]}.`
  return {
    sintese: `O assunto é ${sujeito}${opostas(ca, cb) ? `, mas ${acao(cb)}` : `. ${maiuscula(acao(cb))}`}. `
      + `Por último, ${opostas(cb, cc) ? 'porém, ' : ''}${acao(cc)}.${citacoes(ca, cb, cc)}`,
    amor: fecho('amor'),
    trabalho: fecho('trabalho'),
    conselho: `${conselhos(ca, cb)} Por fim, ${pecas(cc).conselho}.`,
  }
}

function frase(t: Tiragem, cartas: number[]): string | null {
  if (t.id === 'tableau' || cartas.length < 2 || cartas.length < t.posicoes.length) return null
  const em = (i: number) => pecas(carta(cartas[i]))
  const fim = (i: number) => acao(carta(cartas[i]))
  const linhaDoTempo = (i: number) =>
    `No passado, ${em(i).sujeito}. No presente, ${em(i + 1).sujeito}. Daqui para a frente, ${fim(i + 2)}.`
  switch (t.id) {
    case 'duas': return `A situação fala ${comDe(em(0).sujeito)}. O conselho vem ${comDe(carta(cartas[1]).nome)}: ${em(1).conselho}.`
    case 'tres': return linhaDoTempo(0)
    case 'nove': return linhaDoTempo(3)
    case 'cruz': return `A favor, ${em(0).sujeito}. Contra, ${em(1).sujeito}. O conselho: ${em(2).conselho}. Seguindo por aí, ${fim(3)}.`
    case 'cinco': return `Na raiz, ${em(0).sujeito}. No centro, ${em(2).sujeito}. Como tendência, ${fim(4)}.`
    case 'piramide': return `Na base, ${em(0).sujeito}. No nó da situação, ${em(5).sujeito}. No topo, como síntese, ${fim(9)}.`
    default: {
      const ultima = cartas.length - 1
      const meio = ultima > 1 ? ` No centro, ${em(Math.floor(cartas.length / 2)).sujeito}.` : ''
      return `A história parte ${comDe(em(0).sujeito)}.${meio} Por último, ${fim(ultima)}.`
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
    { nome: `Ao redor ${comDe(carta(28).nome)}`, pares: vizinhanca(28) },
    { nome: `Ao redor ${comDe(carta(29).nome)}`, pares: vizinhanca(29) },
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
