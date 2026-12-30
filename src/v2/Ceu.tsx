import { useEffect, useRef } from 'react'
import { calmo, rolagem } from './movimento'

interface Estrela { x: number; y: number; r: number; fase: number; ritmo: number; ponta: boolean }

/** Constelações desenhadas em fração da tela: pontos e as ligações entre eles. */
const CONSTELACOES: { p: [number, number][]; l: [number, number][] }[] = [
  { p: [[0.06, 0.14], [0.15, 0.19], [0.25, 0.16], [0.33, 0.22], [0.31, 0.3], [0.45, 0.32], [0.49, 0.24]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { p: [[0.72, 0.4], [0.82, 0.44], [0.93, 0.39], [0.86, 0.52], [0.79, 0.58]], l: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  { p: [[0.05, 0.62], [0.13, 0.7], [0.08, 0.79], [0.2, 0.83], [0.29, 0.77]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { p: [[0.64, 0.82], [0.73, 0.87], [0.85, 0.83], [0.95, 0.9]], l: [[0, 1], [1, 2], [2, 3]] },
]

/** O céu ao fundo: estrelas que cintilam, constelações e estrela cadente. Perto do dedo, as estrelas se ligam. */
export function Ceu() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const tela = ref.current!
    const ctx = tela.getContext('2d')
    if (!ctx) return
    let w = 0, h = 0, q = 0, n = 0, antes = 0, cor = '', desce = 0
    let estrelas: Estrela[] = []
    const dedo = { x: -999, y: -999, f: 0, alvo: 0 }
    let cadente = { x: 0, y: 0, nasceu: -1, proxima: 2600 }
    // sempre o mesmo céu, para não pular quando a tela muda de tamanho
    const semear = () => {
      let s = 7
      const sorte = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
      estrelas = Array.from({ length: Math.min(190, Math.round((w * h) / 4200)) }, () => {
        const g = sorte()
        return { x: sorte() * w, y: sorte() * h, r: 0.5 + g ** 4 * 1.7, fase: sorte() * 6.3, ritmo: 0.5 + sorte() * 1.6, ponta: g > 0.93 }
      })
    }
    const medir = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      w = tela.clientWidth; h = tela.clientHeight
      tela.width = w * d; tela.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      semear()
    }
    const brilho = (x: number, y: number, r: number) => {
      ctx.beginPath()
      ctx.moveTo(x, y - r)
      ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r)
      ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r)
      ctx.fill()
    }
    const desenhar = (t: number) => {
      if (n++ % 6 === 0) cor = getComputedStyle(tela).color
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = ctx.strokeStyle = cor
      dedo.f += (dedo.alvo - dedo.f) * 0.08
      ctx.lineWidth = 0.8
      ctx.globalAlpha = 0.34
      ctx.setLineDash([2, 5])
      for (const c of CONSTELACOES) {
        ctx.beginPath()
        for (const [a, b] of c.l) { ctx.moveTo(c.p[a][0] * w, c.p[a][1] * h); ctx.lineTo(c.p[b][0] * w, c.p[b][1] * h) }
        ctx.stroke()
      }
      ctx.setLineDash([])
      CONSTELACOES.forEach((c, i) => c.p.forEach(([x, y], j) => {
        ctx.globalAlpha = 0.6 + 0.35 * Math.sin(t / 900 + i * 2 + j)
        brilho(x * w, y * h, j % 3 ? 3.6 : 5.6)
      }))
      const perto: { x: number; y: number }[] = []
      for (const e of estrelas) {
        const y = (((e.y - desce * e.r * 0.5) % h) + h) % h
        ctx.globalAlpha = 0.5 + 0.42 * Math.sin((t / 1000) * e.ritmo + e.fase)
        if (e.ponta) brilho(e.x, y, 4.5 + e.r * 1.6)
        else { ctx.beginPath(); ctx.arc(e.x, y, e.r, 0, 6.3); ctx.fill() }
        if (dedo.f > 0.03 && Math.hypot(e.x - dedo.x, y - dedo.y) < 130) perto.push({ x: e.x, y })
      }
      for (const e of perto) {
        ctx.globalAlpha = dedo.f * 0.75 * (1 - Math.hypot(e.x - dedo.x, e.y - dedo.y) / 130)
        ctx.beginPath(); ctx.moveTo(dedo.x, dedo.y); ctx.lineTo(e.x, e.y); ctx.stroke()
      }
      if (cadente.nasceu >= 0) {
        const k = (t - cadente.nasceu) / 900
        if (k >= 1) cadente = { ...cadente, nasceu: -1, proxima: t + 7000 + Math.random() * 6000 }
        else {
          const x = cadente.x + k * w * 0.5, y = cadente.y + k * h * 0.2, c = 90 * Math.sin(Math.PI * k)
          const risco = ctx.createLinearGradient(x, y, x - c, y - c * 0.4 * (h / w))
          risco.addColorStop(0, cor); risco.addColorStop(1, 'transparent')
          ctx.globalAlpha = Math.sin(Math.PI * k); ctx.strokeStyle = risco; ctx.lineWidth = 1.6
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - c, y - c * 0.4 * (h / w)); ctx.stroke()
        }
      } else if (cadente.proxima && t > cadente.proxima) {
        cadente = { x: Math.random() * w * 0.6, y: Math.random() * h * 0.45, nasceu: t, proxima: 0 }
      }
      ctx.globalAlpha = 1
    }
    const quadro = (t: number) => {
      q = requestAnimationFrame(quadro)
      if (t - antes < 30) return
      antes = t
      desce += rolagem.velocidade * 0.5
      desenhar(t)
    }
    const mover = (e: PointerEvent) => { dedo.x = e.clientX; dedo.y = e.clientY; dedo.alvo = 1 }
    const soltar = () => { dedo.alvo = 0 }
    medir()
    desenhar(0)
    const olho = new ResizeObserver(() => { medir(); desenhar(antes) })
    olho.observe(tela)
    // parado, o céu só precisa acompanhar a cor da seção
    const raiz = new MutationObserver(() => { n = 0; desenhar(0) })
    if (calmo()) raiz.observe(document.documentElement, { attributes: true, attributeFilter: ['data-campo', 'data-paleta'] })
    else {
      q = requestAnimationFrame((t) => { cadente.proxima += t; quadro(t) })
      addEventListener('pointermove', mover, { passive: true })
      addEventListener('pointerdown', mover, { passive: true })
      for (const s of ['pointerup', 'pointercancel']) addEventListener(s, soltar)
    }
    return () => {
      cancelAnimationFrame(q); olho.disconnect(); raiz.disconnect()
      removeEventListener('pointermove', mover); removeEventListener('pointerdown', mover)
      for (const s of ['pointerup', 'pointercancel']) removeEventListener(s, soltar)
    }
  }, [])
  return <canvas ref={ref} className="v2-ceu" aria-hidden="true" />
}
