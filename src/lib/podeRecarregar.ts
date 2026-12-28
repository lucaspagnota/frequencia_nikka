export interface Momento {
  escondido: boolean
  mexeu: boolean
  desdeQueAbriu: number
  abertura: number
  rota: string
  folhaAberta: boolean
}

/** O treino só existe na memória, e uma folha aberta pode ter texto por gravar: nesses casos a versão nova espera. */
export function podeRecarregar(m: Momento): boolean {
  if (m.rota === 'treino' || m.folhaAberta) return false
  return m.escondido || (!m.mexeu && m.desdeQueAbriu < m.abertura)
}
