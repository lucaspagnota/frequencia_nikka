import { useSyncExternalStore } from 'react'

const INICIO = 'cartas'
const FORMATO = /^[a-z0-9-]+$/i

const limpar = (rota: string) => {
  const r = rota.replace(/^#/, '')
  return FORMATO.test(r) ? r : INICIO
}

/** Área que contém a rota; áreas principais voltam para "cartas". */
export function areaMae(rota: string): string {
  if (/^carta-/.test(rota) || rota === 'treino') return 'cartas'
  if (/^combinar-/.test(rota)) return 'combinar'
  if (/^registro-/.test(rota)) return 'diario'
  if (/^caderno-/.test(rota)) return 'caderno'
  return INICIO
}

const ehInterna = (rota: string) => /^(carta|combinar|registro|caderno)-|^(treino|ajustes)$/.test(rota)

const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach(f => f())

// Quantas telas do próprio app existem atrás desta entrada do histórico.
let profundidade = 0
let iniciado = false

const lerProfundidade = (): number | null => {
  const v = (history.state as { nikka?: unknown } | null)?.nikka
  return typeof v === 'number' ? v : null
}

const atual = () => limpar(location.hash)

function aoNavegar() {
  const p = lerProfundidade()
  if (p === null) {
    // Entrada criada por um link <a href="#..."> comum, sem passar por ir().
    profundidade++
    history.replaceState({ nikka: profundidade }, '')
  } else profundidade = p
  avisar()
}

function iniciar() {
  if (iniciado || typeof window === 'undefined') return
  iniciado = true
  // cada tela decide a própria rolagem; a do navegador reporia a antiga depois do desenho
  history.scrollRestoration = 'manual'
  const p = lerProfundidade()
  if (p !== null) profundidade = p
  else {
    const rota = atual()
    if (ehInterna(rota)) {
      // Aberta direto numa tela interna: põe a área-mãe atrás, para o voltar do Android também funcionar.
      history.replaceState({ nikka: 0 }, '', `#${areaMae(rota)}`)
      history.pushState({ nikka: 1 }, '', `#${rota}`)
      profundidade = 1
    } else history.replaceState({ nikka: 0 }, '')
  }
  window.addEventListener('popstate', aoNavegar)
}

iniciar()

/** `substituir` troca a entrada atual (anterior/próxima na ficha, por exemplo) sem empilhar histórico. */
export function ir(rota: string, opcoes: { substituir?: boolean } = {}): void {
  const destino = limpar(rota)
  if (destino === atual() && location.hash) return
  if (opcoes.substituir) history.replaceState({ nikka: profundidade }, '', `#${destino}`)
  else history.pushState({ nikka: ++profundidade }, '', `#${destino}`)
  avisar()
}

export function voltar(): void {
  if (profundidade > 0) history.back()
  else ir(areaMae(atual()), { substituir: true })
}

/** Rota atual sem o "#"; vazia ou inválida vira "cartas". */
export function useRota(): string {
  return useSyncExternalStore(
    ouvinte => {
      ouvintes.add(ouvinte)
      return () => { ouvintes.delete(ouvinte) }
    },
    atual,
    () => INICIO,
  )
}
