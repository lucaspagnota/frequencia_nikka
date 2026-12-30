/* Medidas que a folha de anotação, o baralho e a lua dividem. Mudam a cada quadro, por isso ficam fora do React. */
type Ouvinte = () => void
const ouvintes = new Set<Ouvinte>()

export const cena = {
  /** altura da folha em repouso, em px: a carta aberta ocupa o que sobra */
  folha: 220,
  /** quanto a folha subiu além do repouso, de 0 a 1 */
  sobe: 0,
  mudar(parte: { folha?: number; sobe?: number }) {
    if ((parte.folha ?? cena.folha) === cena.folha && (parte.sobe ?? cena.sobe) === cena.sobe) return
    Object.assign(cena, parte)
    ouvintes.forEach((f) => f())
  },
  ouvir(f: Ouvinte) { ouvintes.add(f); return () => { ouvintes.delete(f) } },
}

export const larga = () => innerWidth >= 900
/** Largura livre para as cartas: no computador a folha mora à direita. */
export const larguraCena = (aberta: boolean) => (larga() && aberta ? innerWidth - 540 : innerWidth)
let seguro = { cima: 0, baixo: 0 }
export function medirSeguro() {
  const s = document.createElement('div')
  s.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'
  document.body.append(s)
  const c = getComputedStyle(s)
  seguro = { cima: parseFloat(c.paddingTop) || 0, baixo: parseFloat(c.paddingBottom) || 0 }
  s.remove()
  return seguro
}
export const margem = () => seguro
/** Altura da tela sem contar a barra do navegador que aparece e some. */
export const alturaTela = () => document.querySelector<HTMLElement>('.v3-regua')?.offsetHeight || innerHeight
