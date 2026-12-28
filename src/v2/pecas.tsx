import { createElement, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icone, type NomeIcone } from '../ui/Icone'
import { calmo, limitar, rolagem, useQuadros, useRolagem } from './movimento'

/** Uma vez à vista, fica à vista. */
export function useChegou<T extends HTMLElement>(margem = '0px 0px -12% 0px') {
  const ref = useRef<T>(null)
  const [chegou, setChegou] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || chegou) return
    const olho = new IntersectionObserver(([e]) => { if (e.isIntersecting) setChegou(true) }, { rootMargin: margem })
    olho.observe(el)
    return () => olho.disconnect()
  }, [chegou, margem])
  return [ref, chegou] as const
}

/** Entra subindo quando a pessoa chega nele. */
export function Surge({ children, className = '', atraso = 0, style }: { children: ReactNode; className?: string; atraso?: number; style?: CSSProperties }) {
  const [ref, chegou] = useChegou<HTMLDivElement>()
  return <div ref={ref} className={`surge ${className}`} data-chegou={chegou || undefined} style={{ ...style, '--atraso': `${atraso}ms` } as CSSProperties}>{children}</div>
}

/** Largura da letra conforme o tamanho da palavra: as curtas esticam, as longas condensam, e todas enchem a tela. */
const larguraDe = (n: number) => (n <= 3 ? 150 : n <= 5 ? 125 : n <= 7 ? 100 : n <= 9 ? 80 : 60)

/** Palavra que ocupa toda a largura. As letras sobem uma a uma, condensadas, e se abrem até a medida final. */
export function Gigante({ texto, como = 'p', className = '', altura = 0.3 }: { texto: string; como?: 'h1' | 'h2' | 'p'; className?: string; /** teto, em fração da altura da tela */ altura?: number }) {
  const [ref, chegou] = useChegou<HTMLElement>('0px')
  const linha = useRef<HTMLSpanElement>(null)
  const largura = larguraDe(texto.length)

  useLayoutEffect(() => {
    const el = ref.current
    const l = linha.current
    if (!el || !l) return
    let vivo = true
    const medir = () => {
      if (!vivo) return
      // mede na largura final, sem a animação da letra
      l.style.cssText = `font-size:100px;transition:none;animation:none;font-stretch:${largura}%`
      const w = l.offsetWidth
      l.style.cssText = ''
      if (w) el.style.setProperty('--corpo', `${Math.min((el.clientWidth / w) * 100 * 0.985, innerHeight * altura)}px`)
    }
    medir()
    void document.fonts?.ready.then(medir)
    const olho = new ResizeObserver(medir)
    olho.observe(el)
    return () => { vivo = false; olho.disconnect() }
  }, [ref, texto, largura, altura])

  return createElement(como, {
    ref, className: `gigante ${className}`, 'data-chegou': chegou || undefined, 'aria-label': texto, style: { '--largura': `${largura}%` } as CSSProperties,
  }, (
    <span ref={linha} className="gigante-linha" aria-hidden="true" key={texto}>
      {[...texto].map((c, i) => <span key={i} className="gigante-letra"><span style={{ '--i': i } as CSSProperties}>{c === ' ' ? '\u00a0' : c}</span></span>)}
    </span>
  ))
}

/** As palavras acendem conforme a rolagem. */
export function Acende({ texto, como = 'p', className = '' }: { texto: string; como?: 'h2' | 'p'; className?: string }) {
  const ref = useRef<HTMLElement>(null)
  useRolagem(ref, (_, r) => {
    const p = limitar((innerHeight * 0.88 - r.top) / (r.height + innerHeight * 0.34), 0, 1)
    const palavras = ref.current!.children
    const ate = Math.ceil(p * palavras.length)
    for (let i = 0; i < palavras.length; i++) palavras[i].toggleAttribute('data-aceso', i < ate)
  })
  return createElement(como, { ref, className: `acende ${className}` }, texto.split(' ').flatMap((p, i) => [<span key={i}>{p}</span>, ' ']))
}

/** Faixa de palavras que corre sozinha e acelera com a rolagem. */
export function Faixa({ palavras, inversa, className = '' }: { palavras: string[]; inversa?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useRef(0)
  useQuadros(ref, (_, dt) => {
    const trilho = ref.current!.firstElementChild as HTMLElement
    const metade = trilho.scrollWidth / 2
    if (!metade) return
    x.current = (x.current + (dt * 0.055 + Math.abs(rolagem.velocidade) * 0.9)) % metade
    const v = inversa ? x.current - metade : -x.current
    trilho.style.transform = `translate3d(${v}px,0,0) skewX(${limitar(rolagem.velocidade * (inversa ? 0.3 : -0.3), -14, 14)}deg)`
  })
  const uma = (n: number) => palavras.map((p, i) => <span key={`${n}-${i}`}>{p}<Sol /></span>)
  return (
    <div className={`faixa ${className}`} ref={ref} aria-hidden="true">
      <div className="faixa-trilho">{[0, 1, 2, 3].map(uma)}</div>
    </div>
  )
}

/** O sol do verso do baralho, em traço. */
export function Sol({ className = '' }: { className?: string }) {
  return (
    <svg className={`sol ${className}`} viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 2 ? 'M-3 -24 0 -40 3 -24Z' : 'M-5 -24 0 -50 5 -24Z'} transform={`rotate(${i * 30})`} />)}
      <path d="M0 -20A20 20 0 1 0 0 20 20 20 0 0 1 0 -20Z" />
      <path d="M4 -19.600A20 20 0 0 1 4 19.600 24 24 0 0 0 4 -19.600Z" />
    </svg>
  )
}

/** Botão cujo texto rola para dar lugar a uma cópia. */
export function BotaoRola({ children, icone, onClick, className = '', contorno, ...resto }: { children: string; icone?: NomeIcone; onClick?: () => void; className?: string; contorno?: boolean; 'aria-pressed'?: boolean }) {
  return (
    <button type="button" className={`rola ${contorno ? 'rola-contorno' : ''} ${className}`} onClick={onClick} {...resto}>
      {icone && <Icone nome={icone} tamanho={21} />}
      <span className="rola-janela"><span data-texto={children}>{children}</span></span>
    </button>
  )
}

/** Linhas de frequência ao fundo: respiram sozinhas, agitam com a rolagem e abrem espaço em volta do dedo. */
export function Ondas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const tela = ref.current!
    const ctx = tela.getContext('2d')
    if (!ctx) return
    let w = 0, h = 0, q = 0, n = 0, fase = 0, agito = 0, cor = '', antes = 0
    const dedo = { x: -999, y: -999, f: 0, alvo: 0 }
    const medir = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5)
      w = tela.clientWidth; h = tela.clientHeight
      tela.width = w * d; tela.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.lineWidth = 1.3
    }
    const desenhar = () => {
      if (n++ % 6 === 0) cor = getComputedStyle(tela).color
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = cor
      const linhas = 17
      const passo = w > 900 ? 22 : 13
      dedo.f += (dedo.alvo - dedo.f) * 0.06
      for (let l = 0; l < linhas; l++) {
        const base = (h * (l + 0.5)) / linhas
        ctx.beginPath()
        for (let x = -passo; x <= w + passo; x += passo) {
          const u = x / w
          const envelope = Math.sin(Math.PI * limitar(u, 0, 1)) ** 1.4
          let y = base + envelope * (16 + agito * 1.5) * (Math.sin(u * 7 + fase + l * 0.42) + 0.55 * Math.sin(u * 17 - fase * 1.7 + l * 0.9))
          const dx = x - dedo.x, dy = base - dedo.y
          const f = Math.exp(-(dx * dx + dy * dy) / 15000) * dedo.f
          y += f * (dy >= 0 ? 62 : -62)
          if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }
    const quadro = (t: number) => {
      q = requestAnimationFrame(quadro)
      if (t - antes < 30) return
      antes = t
      agito += (Math.abs(rolagem.velocidade) - agito) * 0.12
      fase += 0.011 + agito * 0.0022
      desenhar()
    }
    const mover = (e: PointerEvent) => { dedo.x = e.clientX; dedo.y = e.clientY; dedo.alvo = 1 }
    const soltar = () => { dedo.alvo = 0 }
    medir()
    desenhar()
    const olho = new ResizeObserver(() => { medir(); desenhar() })
    olho.observe(tela)
    if (!calmo()) {
      q = requestAnimationFrame(quadro)
      addEventListener('pointermove', mover, { passive: true })
      addEventListener('pointerdown', mover, { passive: true })
      for (const s of ['pointerup', 'pointercancel']) addEventListener(s, soltar)
    }
    return () => {
      cancelAnimationFrame(q); olho.disconnect()
      removeEventListener('pointermove', mover); removeEventListener('pointerdown', mover)
      for (const s of ['pointerup', 'pointercancel']) removeEventListener(s, soltar)
    }
  }, [])
  return <canvas ref={ref} className="v2-ondas" aria-hidden="true" />
}
