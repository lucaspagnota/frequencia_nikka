import { useEffect, useRef, type RefObject } from 'react'

export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const limitar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
export const suave = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
export const proximoQuadro = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
export const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Cada carta tem uma cor de campo, tirada da paleta em uso; sobre ela o texto é sempre --sobre-destaque. */
const CAMPOS = ['--destaque', '--apoio', '--tema-trabalho', '--tema-saude', '--tema-espiritual', '--tema-amor']
export const campoDe = (id: number) => `var(${CAMPOS[id % CAMPOS.length]})`

/** Velocidade da rolagem em px por quadro, já amortecida; movimenta as ondas e as faixas de palavras. */
export const rolagem = { velocidade: 0 }
if (typeof window !== 'undefined') {
  let ultimo = 0
  let ligado = false
  const passo = () => {
    const y = scrollY
    rolagem.velocidade += (limitar(y - ultimo, -90, 90) - rolagem.velocidade) * 0.18
    ultimo = y
    if (Math.abs(rolagem.velocidade) > 0.05) requestAnimationFrame(passo)
    else { rolagem.velocidade = 0; ligado = false }
  }
  addEventListener('scroll', () => { if (!ligado) { ligado = true; requestAnimationFrame(passo) } }, { passive: true })
}

/** Chama `f` a cada quadro só enquanto o elemento está à vista. */
export function useQuadros(ref: RefObject<HTMLElement | null>, f: (t: number, dt: number) => void) {
  const atual = useRef(f)
  useEffect(() => { atual.current = f })
  useEffect(() => {
    const el = ref.current
    if (!el || calmo()) return
    let q = 0
    let antes = 0
    const passo = (t: number) => {
      atual.current(t, Math.min(50, antes ? t - antes : 16))
      antes = t
      q = requestAnimationFrame(passo)
    }
    const olho = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(q)
      if (e.isIntersecting) { antes = 0; q = requestAnimationFrame(passo) }
    }, { rootMargin: '10% 0px' })
    olho.observe(el)
    return () => { olho.disconnect(); cancelAnimationFrame(q) }
  }, [ref])
}

/** Progresso da passagem do elemento pela tela: 0 ao entrar por baixo, 1 ao sair por cima. */
export function useRolagem(ref: RefObject<HTMLElement | null>, f: (p: number, caixa: DOMRect) => void) {
  const atual = useRef(f)
  useEffect(() => { atual.current = f })
  useEffect(() => {
    const el = ref.current
    if (!el || calmo()) return
    let q = 0
    const medir = () => {
      q = 0
      const r = el.getBoundingClientRect()
      atual.current(limitar((innerHeight - r.top) / (innerHeight + r.height), 0, 1), r)
    }
    const pedir = () => { q ||= requestAnimationFrame(medir) }
    const olho = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir) }
      else { removeEventListener('scroll', pedir); removeEventListener('resize', pedir) }
      pedir()
    })
    olho.observe(el)
    return () => { olho.disconnect(); cancelAnimationFrame(q); removeEventListener('scroll', pedir); removeEventListener('resize', pedir) }
  }, [ref])
}

/** A carta acompanha o dedo, o mouse ou a inclinação do celular: escreve --ix e --iy (-1 a 1) no elemento. */
export function useInclinar(ref: RefObject<HTMLElement | null>) {
  const alvo = useRef({ x: 0, y: 0 })
  const agora = useRef({ x: 0, y: 0 })
  useEffect(() => {
    if (calmo()) return
    const mover = (e: PointerEvent) => { alvo.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 } }
    const soltar = (e: PointerEvent) => { if (e.pointerType !== 'mouse') alvo.current = { x: 0, y: 0 } }
    let base: number | null = null
    const inclinar = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      base ??= e.beta
      base += (e.beta - base) * 0.01
      alvo.current = { x: limitar(e.gamma / 28, -1, 1), y: limitar((e.beta - base) / 24, -1, 1) }
    }
    addEventListener('pointermove', mover, { passive: true })
    addEventListener('pointerup', soltar)
    addEventListener('pointercancel', soltar)
    addEventListener('deviceorientation', inclinar)
    return () => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar)
      removeEventListener('pointercancel', soltar); removeEventListener('deviceorientation', inclinar)
    }
  }, [])
  useQuadros(ref, () => {
    const a = agora.current
    a.x += (alvo.current.x - a.x) * 0.07
    a.y += (alvo.current.y - a.y) * 0.07
    ref.current?.style.setProperty('--ix', a.x.toFixed(3))
    ref.current?.style.setProperty('--iy', a.y.toFixed(3))
  })
}
