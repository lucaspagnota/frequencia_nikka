import { useEffect, useRef } from 'react'
import { verso } from '../lib/cartas'
import { FaceVerso } from './Carta'
import './Embaralhar.css'

const N = 14
const METADE = N / 2
const TOTAL = 2800

interface Pose { t: number; x: number; y: number; z: number; g?: number; ex?: number; e?: number; curva?: string }
const SAI = 'cubic-bezier(.22,1,.36,1)'
const MEIO = 'cubic-bezier(.65,0,.35,1)'
const SOBE = 'cubic-bezier(.3,.6,.5,1)'
const CAI = 'cubic-bezier(.5,0,.75,.55)'

/** Coreografia de uma carta; z (planos paralelos) decide quem fica por cima, sem mexer em z-index. L e H: largura e altura da carta em px. */
function poses(i: number, L: number, H: number): Pose[] {
  const esquerda = i < METADE
  const k = esquerda ? i : i - METADE
  const lado = esquerda ? -1 : 1
  const pousa = 2 * k + (esquerda ? 0 : 1) // ordem na cascata: uma de cada lado
  const final = (pousa + METADE) % N // depois do corte
  const deCima = pousa >= METADE
  const pilha = (n: number) => -n * 0.8

  // leque
  const f = (i / (N - 1)) * 2 - 1
  const ang = f * 33
  const raio = L * 1.85
  const fx = raio * Math.sin((ang * Math.PI) / 180)
  const fy = raio * (1 - Math.cos((ang * Math.PI) / 180)) - H * 0.08

  const abre = 270 + i * 13
  const fecha = 850 + (esquerda ? k : METADE - 1 - k) * 8
  const voa = 1110 + pousa * 42
  const mx = lado * L * 1.02

  return [
    { t: 0, x: 0, y: pilha(i), z: i, curva: MEIO },
    { t: 140, x: 0, y: pilha(i) * 3.4 - H * 0.03, z: i, e: 1.03, curva: MEIO }, // o monte respira
    { t: abre, x: 0, y: pilha(i), z: i, curva: SAI },
    { t: abre + 400, x: fx * 1.04, y: fy, z: i, g: ang * 1.05, curva: MEIO },
    { t: fecha, x: fx, y: fy, z: i, g: ang, curva: MEIO },
    { t: 1100, x: mx, y: H * 0.1 + pilha(k), z: k, g: lado * 9, curva: MEIO },
    { t: voa, x: mx, y: H * 0.1 + pilha(k), z: k, g: lado * 9, curva: SOBE },
    // arco da cascata
    { t: voa + 150, x: lado * L * 0.52, y: -H * 0.46, z: 55 + pousa * 5, g: lado * -7, ex: 0.84, e: 1.04, curva: CAI },
    { t: voa + 300, x: lado * 1.5, y: pilha(pousa), z: pousa, g: ((pousa * 37) % 5) - 2, curva: MEIO },
    { t: 1985, x: 0, y: pilha(pousa), z: pousa, curva: MEIO },
    // corte
    { t: 2150, x: deCima ? L * 0.86 : -L * 0.3, y: (deCima ? H * 0.05 : -H * 0.07) + pilha(pousa), z: deCima ? pousa : 60 + pousa, g: deCima ? 7 : -4, curva: MEIO },
    { t: 2400, x: 0, y: pilha(final) - (deCima ? 0 : H * 0.05), z: deCima ? final : 60 + final, curva: CAI },
    // assenta
    { t: 2510, x: 0, y: pilha(final) * 0.7, z: final, e: 0.985, curva: SAI },
    { t: TOTAL, x: 0, y: pilha(final), z: final },
  ]
}

const css = (p: Pose) =>
  `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z}px) rotateZ(${(p.g ?? 0).toFixed(1)}deg) scale(${((p.ex ?? 1) * (p.e ?? 1)).toFixed(3)},${p.e ?? 1})`

export function Embaralhar({ aoTerminar }: { aoTerminar: () => void }) {
  const palco = useRef<HTMLButtonElement>(null)
  const avisar = useRef(aoTerminar)
  const pular = useRef<() => void>(() => {})
  useEffect(() => { avisar.current = aoTerminar })

  useEffect(() => {
    const el = palco.current
    if (!el) return
    let vivo = true
    let feito = false
    let animacoes: Animation[] = []
    const terminar = () => {
      if (!vivo || feito) return
      feito = true
      avisar.current()
    }
    pular.current = () => {
      animacoes.forEach((a) => a.finish())
      terminar()
    }

    const comecar = () => {
      if (!vivo || feito) return
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animacoes = [el.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })]
      } else {
        const cartas = [...el.querySelectorAll<HTMLElement>('.emb-carta')]
        const L = cartas[0].offsetWidth
        const H = cartas[0].offsetHeight
        animacoes = cartas.map((c, i) =>
          c.animate(poses(i, L, H).map((p) => ({ offset: p.t / TOTAL, transform: css(p), easing: p.curva })), { duration: TOTAL, fill: 'both' }))
        const sombra = el.querySelector('.emb-sombra')
        if (sombra) animacoes.push(sombra.animate([
          { offset: 0, transform: 'scale(1)', opacity: 0.9 },
          { offset: 0.1, transform: 'scale(1)', opacity: 0.9, easing: SAI },
          { offset: 0.25, transform: 'scale(2.7,1.1)', opacity: 0.45 },
          { offset: 0.39, transform: 'scale(2.8,1)', opacity: 0.6, easing: MEIO },
          { offset: 0.7, transform: 'scale(1.05)', opacity: 0.9 },
          { offset: 0.77, transform: 'scale(2,1)', opacity: 0.6 },
          { offset: 0.9, transform: 'scale(1)', opacity: 0.95 },
          { offset: 1, transform: 'scale(1)', opacity: 0.9 },
        ], { duration: TOTAL, fill: 'both' }))
      }
      Promise.all(animacoes.map((a) => a.finished)).then(terminar, () => {})
    }

    // espera o verso (no máximo 400 ms) para o espetáculo não começar com cartas lisas
    const img = new Image()
    img.src = verso('p')
    const limite = new Promise((r) => setTimeout(r, 400))
    Promise.race([img.decode?.().catch(() => {}), limite]).then(comecar)

    return () => {
      vivo = false
      animacoes.forEach((a) => a.cancel())
    }
  }, [])

  return (
    <div className="emb">
      <button type="button" className="emb-palco" ref={palco} onClick={() => pular.current()} aria-label="Embaralhando as cartas. Toque para pular.">
        <span className="emb-sombra" />
        <span className="emb-mesa">{Array.from({ length: N }, (_, i) => (
          <span key={i} className="emb-carta" style={{ transform: `translate3d(0,${-i * 0.8}px,${i}px)` }}><FaceVerso tamanho="p" /></span>
        ))}</span>
      </button>
      <p className="emb-dica" aria-hidden="true">Toque para pular</p>
    </div>
  )
}
