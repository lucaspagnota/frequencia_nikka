import { useCallback, useState } from 'react'

const CHAVE = 'frequencia-nikka:rascunho-'

/** Formulário que não se perde: se o iPhone fechar o app, ou ela sair no meio, o que escreveu volta ao abrir de novo. */
export function useRascunho<T extends object>(nome: string, inicial: T, /** ao editar: o rascunho só vale se o guardado não mudou desde então */ editando = false) {
  const [de] = useState(() => (editando ? JSON.stringify(inicial) : ''))
  const [comecou] = useState(inicial)
  const [dados, set] = useState<{ v: T; recuperado: boolean }>(() => {
    try {
      const lido = JSON.parse(localStorage.getItem(CHAVE + nome) ?? 'null') as { de?: string; v?: Partial<T> } | null
      if (lido?.v && lido.de === (editando ? JSON.stringify(inicial) : '')) return { v: { ...inicial, ...lido.v }, recuperado: true }
    } catch { /* sem rascunho */ }
    return { v: inicial, recuperado: false }
  })
  const mudar = useCallback((parte: Partial<T>) => set((d) => {
    const v = { ...d.v, ...parte }
    try { localStorage.setItem(CHAVE + nome, JSON.stringify({ de, v })) } catch { /* fica só na memória */ }
    return { v, recuperado: d.recuperado }
  }), [nome, de])
  const esquecer = useCallback(() => {
    try { localStorage.removeItem(CHAVE + nome) } catch { /* nada a limpar */ }
    set({ v: comecou, recuperado: false })
  }, [nome, comecou])
  return { v: dados.v, recuperado: dados.recuperado, mudar, esquecer }
}
