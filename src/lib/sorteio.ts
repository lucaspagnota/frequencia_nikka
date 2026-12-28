/** Inteiro uniforme em [0, limite). */
export function aleatorio(limite: number): number {
  if (!Number.isInteger(limite) || limite < 1 || limite > 2 ** 32) throw new RangeError('limite inválido')
  // Descarta a sobra acima do maior múltiplo de `limite`; sem isso o resto da divisão favorece números baixos.
  const teto = 2 ** 32 - (2 ** 32 % limite)
  const buffer = new Uint32Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= teto)
  return buffer[0] % limite
}

export function embaralhar<T>(xs: readonly T[]): T[] {
  const r = [...xs]
  for (let i = r.length - 1; i > 0; i--) {
    const j = aleatorio(i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export const baralhoCompleto = (): number[] => Array.from({ length: 36 }, (_, i) => i + 1)

/** Sempre embaralha antes de tirar. Depois de embaralhar e cortar à mão, use baralho.slice(0, n). */
export function sortear(n: number, baralho: readonly number[] = baralhoCompleto()): number[] {
  if (!Number.isInteger(n) || n < 0 || n > baralho.length) throw new RangeError(`Não dá para tirar ${n} de ${baralho.length} cartas`)
  return embaralhar(baralho).slice(0, n)
}

/** O monte da esquerda são as primeiras `indice` cartas; o escolhido fica por cima (começo da lista). */
export function cortar<T>(baralho: readonly T[], indice: number, montePorCima: 'esquerda' | 'direita'): T[] {
  const i = Math.max(0, Math.min(baralho.length, Math.trunc(indice)))
  const esquerda = baralho.slice(0, i)
  const direita = baralho.slice(i)
  return montePorCima === 'esquerda' ? [...esquerda, ...direita] : [...direita, ...esquerda]
}
