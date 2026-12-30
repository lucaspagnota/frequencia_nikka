import { acoes } from './estado'

const MARCA = 'frequencia-nikka:mistica'

/** Uma vez por aparelho, troca as cores guardadas pela paleta mística. Depois disso vale o que for escolhido em Ajustes. */
export function estrearMistica(): void {
  try {
    if (localStorage.getItem(MARCA)) return
    localStorage.setItem(MARCA, '1')
    acoes.ajustar({ paleta: 'mistica' })
  } catch { /* sem armazenamento, fica a paleta de sempre */ }
}
