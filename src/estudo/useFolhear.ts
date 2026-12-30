import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { arte, TOTAL_CARTAS } from '../lib/cartas'

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const cartaAnterior = (id: number) => (id === 1 ? TOTAL_CARTAS : id - 1)
export const cartaSeguinte = (id: number) => (id === TOTAL_CARTAS ? 1 : id + 1)

/* mola quase sem rebote; a velocidade do dedo passa inteira para ela */
const FORCA = 260
const FREIO = 29

/**
 * Trocar de carta arrastando para os lados. O elemento recebe --arrasto (px) e --arrasto-k (-1 a 1)
 * e o CSS decide o que se move; a carta vizinha espera a --passo de distância.
 */
export function useFolhear(ref: RefObject<HTMLElement | null>, id: number, aoTrocar: (id: number) => void) {
  const trocar = useRef(aoTrocar)
  useEffect(() => { trocar.current = aoTrocar })
  const motor = useRef({ x: 0, v: 0, alvo: 0, q: 0, destino: 0, passo: 1 })

  const escrever = () => {
    const m = motor.current
    const el = ref.current
    el?.style.setProperty('--arrasto', `${m.x.toFixed(1)}px`)
    el?.style.setProperty('--arrasto-k', (m.x / m.passo).toFixed(4))
  }
  const concluir = () => {
    const m = motor.current
    cancelAnimationFrame(m.q)
    m.q = 0
    const { destino } = m
    if (destino) { m.destino = 0; trocar.current(destino) }
    else { m.x = m.v = 0; escrever(); ref.current?.removeAttribute('data-folheando') }
  }
  const soltar = (alvo: number, destino: number) => {
    const m = motor.current
    m.alvo = alvo
    m.destino = destino
    if (calmo()) { concluir(); return }
    ref.current?.setAttribute('data-folheando', '')
    let antes = performance.now()
    cancelAnimationFrame(m.q)
    const quadro = (t: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (t - antes) / 1000))
      antes = t
      for (let i = 0; i < 4; i++) {
        m.v += (FORCA * (m.alvo - m.x) - FREIO * m.v) * (dt / 4)
        m.x += m.v * (dt / 4)
      }
      escrever()
      const falta = Math.abs(m.alvo - m.x)
      if (falta < (m.destino ? 6 : 0.5) || (m.destino && Math.sign(m.alvo - m.x) !== Math.sign(m.alvo))) concluir()
      else m.q = requestAnimationFrame(quadro)
    }
    m.q = requestAnimationFrame(quadro)
  }
  const folhear = (para: 1 | -1) => {
    const m = motor.current
    if (m.destino) concluir()
    else soltar(-para * m.passo, para === 1 ? cartaSeguinte(id) : cartaAnterior(id))
  }
  const atual = useRef(folhear)
  useEffect(() => { atual.current = folhear })

  // carta nova na mesma tela: começa no centro
  useLayoutEffect(() => {
    const m = motor.current
    m.x = m.v = m.destino = 0
    escrever()
    ref.current?.removeAttribute('data-folheando')
    for (const v of [cartaSeguinte(id), cartaAnterior(id)]) new Image().src = arte(v, 'g')
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const m = motor.current
    const medir = () => { m.passo = Math.min(el.clientWidth, 1100); el.style.setProperty('--passo', `${m.passo}px`) }
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(el)

    let dedo = -1, x0 = 0, y0 = 0, base = 0, ultimoX = 0, ultimoT = 0, v = 0, arrastando = false, arrastou = false
    const baixar = (e: PointerEvent) => {
      arrastou = false
      const alvo = e.target as Element
      // as bordas ficam livres para o "voltar" do aparelho
      if (!e.isPrimary || e.button || e.clientX < 22 || e.clientX > innerWidth - 22 || alvo.closest('textarea, input, dialog, [data-rola-lado]')) return
      if (m.destino) { concluir(); return }
      cancelAnimationFrame(m.q)
      dedo = e.pointerId; x0 = ultimoX = e.clientX; y0 = e.clientY; ultimoT = e.timeStamp; base = m.x; v = 0; arrastando = false
    }
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return
      const dx = e.clientX - x0
      if (!arrastando) {
        if (Math.abs(e.clientY - y0) > 12 && Math.abs(e.clientY - y0) > Math.abs(dx)) { dedo = -1; if (m.x) soltar(0, 0); return }
        if (Math.abs(dx) < 9) return
        arrastando = arrastou = true
        x0 = e.clientX - Math.sign(dx) * 2
        try { el.setPointerCapture(dedo) } catch { /* o toque já acabou */ }
        el.setAttribute('data-folheando', '')
      }
      const dt = Math.max(1, e.timeStamp - ultimoT)
      v = v * 0.5 + ((e.clientX - ultimoX) / dt) * 500
      ultimoX = e.clientX; ultimoT = e.timeStamp
      m.x = base + e.clientX - x0
      escrever()
    }
    const largar = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return
      dedo = -1
      if (!arrastando) { if (m.x) soltar(0, 0); return }
      m.v = e.type === 'pointercancel' || e.timeStamp - ultimoT > 90 ? 0 : Math.max(-4000, Math.min(4000, v))
      const chegaria = m.x + m.v * 0.14
      if (Math.abs(chegaria) > m.passo * 0.26 && Math.sign(chegaria) === Math.sign(m.x)) {
        const para = m.x < 0 ? 1 : -1
        soltar(-para * m.passo, atualId(para))
      } else soltar(0, 0)
    }
    const atualId = (para: number) => (para === 1 ? cartaSeguinte(id) : cartaAnterior(id))
    // quem arrastou não tocou
    const clique = (e: MouseEvent) => { if (arrastou && e.detail) { e.preventDefault(); e.stopPropagation(); arrastou = false } }
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.('input, textarea, dialog')) return
      if (e.key === 'ArrowRight') atual.current(1)
      if (e.key === 'ArrowLeft') atual.current(-1)
    }
    el.addEventListener('pointerdown', baixar); el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', largar); el.addEventListener('pointercancel', largar)
    el.addEventListener('click', clique, true)
    addEventListener('keydown', tecla)
    return () => {
      cancelAnimationFrame(m.q); olho.disconnect()
      el.removeEventListener('pointerdown', baixar); el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', largar); el.removeEventListener('pointercancel', largar)
      el.removeEventListener('click', clique, true); removeEventListener('keydown', tecla)
    }
  }, [id, ref]) // eslint-disable-line react-hooks/exhaustive-deps

  return folhear
}
