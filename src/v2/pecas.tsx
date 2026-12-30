import { createElement, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icone, type NomeIcone } from '../ui/Icone'
import { Gravura } from './gravuras'
import { limitar, rolagem, useQuadros, useRolagem } from './movimento'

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

/** Palavra que ocupa toda a largura. As letras sobem uma a uma. */
export function Gigante({ texto, como = 'p', className = '', altura = 0.3 }: { texto: string; como?: 'h1' | 'h2' | 'p'; className?: string; /** teto, em fração da altura da tela */ altura?: number }) {
  const [ref, chegou] = useChegou<HTMLElement>('0px')
  const linha = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    const l = linha.current
    if (!el || !l) return
    let vivo = true
    const medir = () => {
      if (!vivo) return
      l.style.cssText = `font-size:100px;transition:none;animation:none`
      const w = l.offsetWidth
      l.style.cssText = ''
      if (w) el.style.setProperty('--corpo', `${Math.min((el.clientWidth / w) * 100 * 0.985, innerHeight * altura)}px`)
    }
    medir()
    void document.fonts?.ready.then(medir)
    // a letra pode chegar depois da primeira medida
    document.fonts?.addEventListener('loadingdone', medir)
    const olho = new ResizeObserver(medir)
    olho.observe(el)
    return () => { vivo = false; olho.disconnect(); document.fonts?.removeEventListener('loadingdone', medir) }
  }, [ref, texto, altura])

  return createElement(como, {
    ref, className: `gigante ${className}`, 'data-chegou': chegou || undefined, 'aria-label': texto,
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
  const uma = (n: number) => palavras.map((p, i) => <span key={`${n}-${i}`}>{p}<Simbolo n={i + n} /></span>)
  return (
    <div className={`faixa ${className}`} ref={ref} aria-hidden="true">
      <div className="faixa-trilho">{[0, 1, 2, 3].map(uma)}</div>
    </div>
  )
}

/** Entre as palavras da faixa, revezam sol, lírio, lua e estrela. */
function Simbolo({ n }: { n: number }) {
  if (n % 4 === 1) return <Gravura nome="flor" />
  if (n % 4 === 2) return <svg className="sol" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M14 -44A45 45 0 1 0 14 44 36 36 0 1 1 14 -44ZM26 -19 31 -5 45 0 31 5 26 19 21 5 7 0 21 -5Z" /></svg>
  if (n % 4 === 3) return <Gravura nome="estrela" />
  return <Sol />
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
