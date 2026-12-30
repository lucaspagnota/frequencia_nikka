import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Navegador mínimo: pilha de histórico, hash e popstate. */
function navegador(hash: string) {
  const pilha: { state: unknown; hash: string }[] = [{ state: null, hash }]
  let i = 0
  let aoVoltar = () => {}
  const local = { get hash() { return pilha[i].hash } }
  const historico = {
    get state() { return pilha[i].state },
    pushState(state: unknown, _: string, url: string) {
      pilha.splice(++i, Infinity, { state, hash: url })
    },
    replaceState(state: unknown, _: string, url?: string) {
      pilha[i] = { state, hash: url ?? pilha[i].hash }
    },
    back() { if (i > 0) { i--; aoVoltar() } },
  }
  vi.stubGlobal('location', local)
  vi.stubGlobal('history', historico)
  vi.stubGlobal('window', { addEventListener: (_: string, f: () => void) => { aoVoltar = f } })
  return {
    local, historico, tamanho: () => pilha.length, indice: () => i,
    link(h: string) { pilha.splice(++i, Infinity, { state: null, hash: h }); aoVoltar() },
  }
}

const abrir = () => import('./rota')
beforeEach(() => vi.resetModules())

describe('rota', () => {
  it('ir empilha e voltar retorna à tela anterior', async () => {
    const n = navegador('')
    const { ir, voltar } = await abrir()
    ir('#cartas')
    ir('carta-12')
    ir('carta-13', { substituir: true })
    voltar()
    expect(n.local.hash).toBe('#cartas')
    voltar()
    expect(n.local.hash).toBe('')
  })

  it.each([['#carta-12', '#cartas'], ['#combinar-12-24', '#combinar'], ['#registro-ab-1', '#diario'], ['#treino', '#cartas'], ['#caderno-duplas', '#caderno']])(
    'entrada direta em %s volta para %s, inclusive pelo botão do Android', async (entrada, mae) => {
      const n = navegador(entrada)
      await abrir()
      expect(n.local.hash).toBe(entrada)
      n.historico.back()
      expect(n.local.hash).toBe(mae)
    })

  it('entrada direta em área principal volta para cartas sem sair do app', async () => {
    const n = navegador('#diario')
    const { voltar } = await abrir()
    voltar()
    expect(n.local.hash).toBe('#cartas')
    expect(n.indice()).toBe(0)
  })

  it('recarregar mantém o histórico interno', async () => {
    const n = navegador('#carta-5')
    await abrir()
    vi.resetModules()
    const { voltar } = await abrir()
    expect(n.tamanho()).toBe(2)
    voltar()
    expect(n.local.hash).toBe('#cartas')
  })

  it('links comuns contam como navegação interna e rota inválida vira o início', async () => {
    const n = navegador('#hoje')
    const { ir, voltar } = await abrir()
    n.link('#cartas')
    voltar()
    expect(n.local.hash).toBe('#hoje')
    ir('tirar')
    ir('javascript:alert(1)')
    expect(n.local.hash).toBe('#cartas')
  })
})
