/** Ponte oferecida pelo APK (android/src/.../Principal.java). */
interface PonteAndroid {
  salvar(nome: string, tipo: string, conteudo: string): void
  cor(hex: string, clara: boolean): void
}
declare global {
  interface Window { NikkaAndroid?: PonteAndroid }
}

export type Aparelho = 'iphone' | 'android' | 'outro'

export function aparelho(): Aparelho {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return 'android'
  // o iPad se apresenta como Mac, mas tem toque
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  return 'outro'
}

export function instalado(): boolean {
  return !!window.NikkaAndroid
    || matchMedia('(display-mode: standalone)').matches
    || (navigator as { standalone?: boolean }).standalone === true
}

/** No iPhone só o Safari e alguns navegadores instalam; dentro do WhatsApp ou Instagram, não. */
export function navegadorEmbutido(): boolean {
  const ua = navigator.userAgent
  return aparelho() === 'iphone' && !/safari/i.test(ua)
}

export function baixar(nome: string, conteudo: string, tipo: string): void {
  if (window.NikkaAndroid) { window.NikkaAndroid.salvar(nome, tipo.split(';')[0], conteudo); return }
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/** Pinta as barras do sistema (tema do navegador e, no APK, as do Android). */
export function pintarBarras(cor: string): void {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cor)
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16))
  window.NikkaAndroid?.cor(cor, 0.299 * r + 0.587 * g + 0.114 * b > 150)
}
