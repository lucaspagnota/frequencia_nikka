import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { Ajustes, CampoCarta, Dupla, Estado, Metodo, ProgressoCarta, Registro, RegistroDia, RegistroTiragem } from '../types'
import { horaValida } from './lembrete'
import { validarEstado } from './validarEstado'

export const CHAVE = 'frequencia-nikka:v1'
export const CHAVE_CORROMPIDO = 'frequencia-nikka:corrompido'

export const PROGRESSO_VAZIO: Readonly<ProgressoCarta> = Object.freeze({ estudada: false, favorita: false, nota: '', acertos: 0, erros: 0 })

const estadoInicial = (): Estado => ({
  versao: 1,
  ajustes: { paleta: 'vinho', texto: 'normal', horaLembrete: '09:00', visual: 1 },
  progresso: {},
  diario: [],
  duplas: [],
  metodos: [],
})

// Acessar localStorage pode lançar (modo restrito, cookies bloqueados), por isso tudo passa por aqui.
function lerBruto(): string | null {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

function escrever(chave: string, valor: string): boolean {
  try {
    localStorage.setItem(chave, valor)
    return true
  } catch {
    return false
  }
}

/** Devolve null se o conteúdo não presta, depois de guardar uma cópia dele à parte. */
function interpretar(bruto: string): Estado | null {
  let dados: unknown
  try {
    dados = JSON.parse(bruto)
  } catch {
    dados = null
  }
  const r = validarEstado(dados)
  if (r.ok) return r.estado
  escrever(CHAVE_CORROMPIDO, bruto)
  return null
}

let brutoConhecido = lerBruto()
let estado = (brutoConhecido !== null && interpretar(brutoConhecido)) || estadoInicial()
let gravacaoFalhou = false

const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach(f => f())
const assinar = (f: () => void) => {
  ouvintes.add(f)
  return () => { ouvintes.delete(f) }
}

export const lerEstado = (): Estado => estado

function recarregarSeMudou(): boolean {
  const bruto = lerBruto()
  if (bruto === brutoConhecido) return false
  brutoConhecido = bruto
  // Chave apagada em outra aba ou leitura negada: o que está na memória vale mais do que recomeçar do zero.
  if (bruto === null) return false
  const lido = interpretar(bruto)
  if (!lido) return false
  estado = lido
  return true
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if ((e.key === CHAVE || e.key === null) && recarregarSeMudou()) avisar()
  })
}

function gravar(novo: Estado): boolean {
  const bruto = JSON.stringify(novo)
  if (!escrever(CHAVE, bruto)) return false
  brutoConhecido = bruto
  return true
}

function mudar(f: (e: Estado) => Estado): void {
  // Uma aba congelada pode acordar antes de receber o evento storage e apagaria o que a outra gravou.
  recarregarSeMudou()
  const novo = f(estado)
  if (novo === estado) {
    avisar()
    return
  }
  // Um estado inválido gravado seria descartado na próxima abertura; melhor recusar a mudança agora.
  const r = validarEstado(novo)
  if (!r.ok) throw new Error(`Mudança recusada: ${r.erro}`)
  estado = novo
  gravacaoFalhou = !gravar(novo)
  avisar()
}

function iguaisRaso(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const simples = (x: object) => Array.isArray(x) || Object.getPrototypeOf(x) === Object.prototype
  // Map, Set e Date não têm chaves próprias e pareceriam sempre iguais.
  if (!simples(a) || !simples(b) || Array.isArray(a) !== Array.isArray(b)) return false
  const chaves = Object.keys(a)
  return chaves.length === Object.keys(b).length &&
    chaves.every(k => Object.hasOwn(b, k) && Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

/**
 * Lê o estado por um seletor que só recalcula quando o estado muda e que devolve a referência
 * anterior quando o resultado é igual (comparação rasa).
 */
export function memorizar<T>(seletor: (e: Estado) => T, anterior?: { valor: T }): () => T {
  let ultimo = anterior
  let base: Estado | undefined
  return () => {
    if (ultimo && base === estado) return ultimo.valor
    base = estado
    const valor = seletor(estado)
    if (!ultimo || !iguaisRaso(ultimo.valor, valor)) ultimo = { valor }
    return ultimo.valor
  }
}

/**
 * O seletor pode devolver objetos ou listas novas: useSyncExternalStore entraria em laço com
 * referências sempre diferentes, e memorizar() garante uma referência estável por estado.
 */
export function useEstado<T>(seletor: (e: Estado) => T): T {
  const guardado = useRef<{ valor: T } | undefined>(undefined)
  const ler = useMemo(() => memorizar(seletor, guardado.current), [seletor])
  const valor = useSyncExternalStore(assinar, ler, ler)
  useEffect(() => { guardado.current = { valor } }, [valor])
  return valor
}

/** true quando a última mudança ficou só na memória (sem espaço ou armazenamento bloqueado). */
export function useGravacaoFalhou(): boolean {
  return useSyncExternalStore(assinar, () => gravacaoFalhou, () => false)
}

export function progressoDe(e: Estado, id: number): Readonly<ProgressoCarta> {
  return e.progresso[id] ?? PROGRESSO_VAZIO
}

/** Data local do aparelho; toISOString daria o dia seguinte à noite no Brasil. */
export function hoje(d: Date = new Date()): string {
  return `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// crypto.randomUUID não existe fora de HTTPS, como ao abrir pelo IP da rede local.
function novoId(): string {
  const acaso = crypto.getRandomValues(new Uint32Array(2))
  return `${Date.now().toString(36)}-${acaso[0].toString(36)}${acaso[1].toString(36)}`
}

function mudarProgresso(ids: number[], f: (p: ProgressoCarta) => ProgressoCarta): void {
  mudar(e => {
    const progresso = { ...e.progresso }
    for (const id of new Set(ids)) progresso[id] = f({ ...PROGRESSO_VAZIO, ...progresso[id] })
    return { ...e, progresso }
  })
}

function atualizarRegistro<T extends Registro['tipo']>(tipo: T, id: string, parte: Partial<Registro>): void {
  mudar(e => {
    if (!e.diario.some(r => r.id === id && r.tipo === tipo)) return e
    return { ...e, diario: e.diario.map(r => (r.id === id ? ({ ...r, ...parte } as Registro) : r)) }
  })
}

type Listas = { duplas: Dupla; metodos: Metodo }

function salvarNaLista<K extends keyof Listas>(chave: K, item: Omit<Listas[K], 'id' | 'criadoEm'> & { id?: string }): string {
  const id = item.id ?? novoId()
  mudar(e => {
    const xs = e[chave] as Listas[K][]
    const existe = xs.some(x => x.id === id)
    // apagado em outra aba enquanto ela escrevia: guarda como novo, para o texto não se perder
    const novos = existe ? xs.map(x => (x.id === id ? { ...x, ...item } : x)) : [{ ...item, id, criadoEm: Date.now() } as unknown as Listas[K], ...xs]
    return { ...e, [chave]: novos }
  })
  return id
}

function apagarDaLista(chave: keyof Listas, id: string): () => void {
  let apagado: Dupla | Metodo | undefined
  let posicao = 0
  mudar(e => {
    const xs = e[chave] as (Dupla | Metodo)[]
    posicao = xs.findIndex(x => x.id === id)
    apagado = xs[posicao]
    return apagado ? { ...e, [chave]: xs.filter(x => x.id !== id) } : e
  })
  return () => {
    const x = apagado
    apagado = undefined
    if (x) mudar(e => ((e[chave] as { id: string }[]).some(y => y.id === x.id) ? e : { ...e, [chave]: (e[chave] as (Dupla | Metodo)[]).toSpliced(posicao, 0, x) }))
  }
}

type NovaTiragem = Pick<RegistroTiragem, 'tiragem' | 'cartas'> &
  Partial<Pick<RegistroTiragem, 'pergunta' | 'externa' | 'notas' | 'retorno' | 'retornoTexto' | 'data' | 'metodo'>>

export const acoes = {
  /** Uma hora incompleta (campo de hora sendo editado) é ignorada. */
  ajustar(parte: Partial<Ajustes>): void {
    const { horaLembrete, ...resto } = parte
    mudar(e => ({ ...e, ajustes: { ...e.ajustes, ...resto, ...(horaValida(horaLembrete) && { horaLembrete }) } }))
  },

  /** Sem `valor`, alterna. */
  marcarEstudada(id: number, valor?: boolean): void {
    mudarProgresso([id], p => ({ ...p, estudada: valor ?? !p.estudada }))
  },

  /** Sem `valor`, alterna. */
  favoritar(id: number, valor?: boolean): void {
    mudarProgresso([id], p => ({ ...p, favorita: valor ?? !p.favorita }))
  },

  anotar(id: number, texto: string, campo: CampoCarta = 'nota'): void {
    mudarProgresso([id], ({ ...p }) => {
      if (texto || campo === 'nota') p[campo] = texto
      else delete p[campo]
      return p
    })
  },

  /** Com id, muda a que existe; sem, cria. */
  salvarDupla(d: Omit<Dupla, 'id' | 'criadoEm'> & { id?: string }): string {
    return salvarNaLista('duplas', d)
  },
  apagarDupla: (id: string): (() => void) => apagarDaLista('duplas', id),

  salvarMetodo(m: Omit<Metodo, 'id' | 'criadoEm'> & { id?: string }): string {
    return salvarNaLista('metodos', m)
  },
  apagarMetodo: (id: string): (() => void) => apagarDaLista('metodos', id),

  /** Aceita Pergunta.cartas direto. */
  responderQuiz(cartas: number | number[], acertou: boolean): void {
    mudarProgresso([cartas].flat(), p => (acertou ? { ...p, acertos: p.acertos + 1 } : { ...p, erros: p.erros + 1 }))
  },

  /** Substitui a carta da mesma data mantendo o id. Sem `reflexao`, só a preserva se a carta for a mesma. */
  salvarDia(carta: number, reflexao?: string, data: string = hoje()): RegistroDia {
    let salvo!: RegistroDia
    mudar(e => {
      const antigo = e.diario.find((r): r is RegistroDia => r.tipo === 'dia' && r.data === data)
      salvo = {
        tipo: 'dia', id: antigo?.id ?? novoId(), data, carta,
        reflexao: reflexao ?? (antigo?.carta === carta ? antigo.reflexao : ''),
        criadoEm: antigo?.criadoEm ?? Date.now(),
      }
      return { ...e, diario: antigo ? e.diario.map(r => (r === antigo ? salvo : r)) : [salvo, ...e.diario] }
    })
    return salvo
  },

  atualizarDia(id: string, parte: Partial<Pick<RegistroDia, 'carta' | 'reflexao'>>): void {
    atualizarRegistro('dia', id, parte)
  },

  salvarTiragem(nova: NovaTiragem): RegistroTiragem {
    const salva: RegistroTiragem = {
      tipo: 'tiragem', id: novoId(), tiragem: nova.tiragem, cartas: [...nova.cartas],
      pergunta: nova.pergunta ?? '', externa: nova.externa ?? false, notas: nova.notas ?? '',
      retorno: nova.retorno ?? null, retornoTexto: nova.retornoTexto ?? '', criadoEm: Date.now(),
      ...(nova.data && { data: nova.data }), ...(nova.metodo && { metodo: nova.metodo }),
    }
    mudar(e => ({ ...e, diario: [salva, ...e.diario] }))
    return salva
  },

  atualizarTiragem(id: string, parte: Partial<Omit<RegistroTiragem, 'tipo' | 'id' | 'criadoEm' | 'externa'>>): void {
    atualizarRegistro('tiragem', id, parte)
  },

  /** Devolve a função que desfaz. Se já houver outra carta do dia na mesma data, desfazer não a sobrescreve. */
  apagarRegistro(id: string): () => void {
    let apagado: Registro | undefined
    let posicao = 0
    mudar(e => {
      posicao = e.diario.findIndex(r => r.id === id)
      apagado = e.diario[posicao]
      return apagado ? { ...e, diario: e.diario.filter(r => r.id !== id) } : e
    })
    return () => {
      const r = apagado
      if (!r) return
      apagado = undefined
      mudar(e => {
        const ocupado = e.diario.some(x => x.id === r.id || (r.tipo === 'dia' && x.tipo === 'dia' && x.data === r.data))
        // Itens novos entram no começo da lista; a posição antiga ainda é boa aproximação.
        return ocupado ? e : { ...e, diario: e.diario.toSpliced(posicao, 0, r) }
      })
    }
  },
}

export function exportar(): string {
  recarregarSeMudou()
  return JSON.stringify(estado, null, 2)
}

/** Substitui todos os dados. Em qualquer falha, nada muda. */
export function importar(json: string): { ok: true } | { ok: false; erro: string } {
  let dados: unknown
  try {
    dados = JSON.parse(json.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, erro: 'Este arquivo não é uma cópia do app ou está incompleto.' }
  }
  const r = validarEstado(dados)
  if (!r.ok) return { ok: false, erro: `Não deu para usar esta cópia. Problema em: ${r.erro}.` }
  if (!gravar(r.estado)) return { ok: false, erro: 'O aparelho não deixou gravar. Libere espaço e tente de novo.' }
  estado = r.estado
  gravacaoFalhou = false
  avisar()
  return { ok: true }
}
