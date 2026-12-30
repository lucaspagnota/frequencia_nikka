import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { calmo, limitar } from '../v2/movimento'
import { alturaTela, cena, larga, margem } from './cena'

export type Nivel = 'repouso' | 'cheia'

/**
 * Folha que mora no pé da tela, como as do iPhone: segue o dedo, herda a velocidade dele e pousa no
 * nível mais próximo de onde chegaria. No computador vira um painel fixo ao lado.
 */
export function Folha3({ nivel, aoMudar, repouso, children, titulo }: {
  nivel: Nivel; aoMudar: (n: Nivel) => void
  /** 'conteudo': do tamanho do que há dentro; número: parte da tela */
  repouso: 'conteudo' | number
  titulo: ReactNode; children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const corpo = useRef<HTMLDivElement>(null)
  const m = useRef({ y: 9999, v: 0, alvo: 0, q: 0, cheia: 0, base: 0, dedo: false })
  const estado = useRef({ nivel, aoMudar })
  useLayoutEffect(() => { estado.current = { nivel, aoMudar } })

  const escrever = () => {
    const el = ref.current
    if (!el) return
    const { y, cheia, base } = m.current
    el.style.transform = larga() ? '' : `translate3d(0,${y.toFixed(1)}px,0)`
    cena.mudar({ sobe: larga() ? 0 : limitar((cheia - base - y) / Math.max(1, cheia - base), 0, 1) })
  }
  const andar = () => {
    const f = m.current
    if (f.q) return
    let antes = 0
    const quadro = (t: number) => {
      f.q = 0
      if (f.dedo) return
      const dt = Math.min(0.04, antes ? (t - antes) / 1000 : 0.016)
      antes = t
      for (let i = 0; i < 4; i++) { f.v += (330 * (f.alvo - f.y) - 31 * f.v) * (dt / 4); f.y += f.v * (dt / 4) }
      if (Math.abs(f.alvo - f.y) < 0.4 && Math.abs(f.v) < 8) {
        f.y = f.alvo; f.v = 0; escrever()
        // o texto que clareia confere de novo o que ficou à vista
        corpo.current?.dispatchEvent(new Event('scroll'))
        return
      }
      escrever()
      f.q = requestAnimationFrame(quadro)
    }
    f.q = requestAnimationFrame(quadro)
  }
  const mirar = () => {
    const f = m.current
    f.alvo = estado.current.nivel === 'cheia' ? 0 : f.cheia - f.base
    if (f.y === 9999) { f.y = calmo() ? f.alvo : f.cheia; f.v = 0 }
    if (calmo() || larga()) { f.y = f.alvo; escrever(); corpo.current?.dispatchEvent(new Event('scroll')) } else andar()
  }

  useLayoutEffect(() => {
    const el = ref.current!
    const medir = () => {
      const f = m.current
      const H = alturaTela()
      f.cheia = H - 66 - margem().cima
      el.style.setProperty('--cheia', `${f.cheia}px`)
      const dentro = el.querySelector<HTMLElement>('.f3-topo')!.offsetHeight + (corpo.current!.firstElementChild as HTMLElement).offsetHeight + margem().baixo + 10
      f.base = Math.min(f.cheia, repouso === 'conteudo' ? dentro : Math.min(H * repouso, dentro))
      cena.mudar({ folha: larga() ? 0 : f.base })
      mirar()
    }
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(corpo.current!.firstElementChild!)
    addEventListener('resize', medir)
    return () => { olho.disconnect(); removeEventListener('resize', medir) }
  }, [repouso]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (nivel === 'repouso' && corpo.current) corpo.current.scrollTop = 0
    if (m.current.cheia) mirar()
  }, [nivel]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = ref.current!
    const f = m.current
    let id = -1, y0 = 0, x0 = 0, base = 0, uy = 0, ut = 0, v = 0, puxou = false
    const baixar = (e: PointerEvent) => {
      puxou = false
      if (!e.isPrimary || e.button || larga()) return
      const alvo = e.target as Element
      if (alvo.closest('dialog, textarea, input')) return
      // folha cheia: o conteúdo rola e só o topo puxa
      if (estado.current.nivel === 'cheia' && !alvo.closest('.f3-topo')) return
      id = e.pointerId; y0 = uy = e.clientY; x0 = e.clientX; base = f.y; ut = e.timeStamp; v = 0
    }
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const dy = e.clientY - y0
      if (!puxou) {
        if (Math.abs(e.clientX - x0) > 10 && Math.abs(e.clientX - x0) > Math.abs(dy)) { id = -1; return }
        if (Math.abs(dy) < 7) return
        puxou = f.dedo = true
        base = f.y
        y0 = e.clientY
        try { el.setPointerCapture(id) } catch { /* o toque já acabou */ }
      }
      const dt = Math.max(1, e.timeStamp - ut)
      v = v * 0.5 + ((e.clientY - uy) / dt) * 500
      uy = e.clientY; ut = e.timeStamp
      let y = base + e.clientY - y0
      const fundo = f.cheia - f.base
      // além dos limites, resiste
      if (y < 0) y *= 0.25
      if (y > fundo) y = fundo + (y - fundo) * 0.25
      f.y = y
      escrever()
    }
    const largar = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      if (!puxou) return
      f.dedo = false
      f.v = e.timeStamp - ut > 90 ? 0 : limitar(v, -4500, 4500)
      const fundo = f.cheia - f.base
      const novo: Nivel = fundo > 20 && f.y + f.v * 0.16 < fundo / 2 ? 'cheia' : 'repouso'
      if (novo !== estado.current.nivel) estado.current.aoMudar(novo)
      else mirar()
    }
    const clique = (e: MouseEvent) => { if (puxou && e.detail) { e.preventDefault(); e.stopPropagation(); puxou = false } }
    el.addEventListener('pointerdown', baixar); el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', largar); el.addEventListener('pointercancel', largar)
    el.addEventListener('click', clique, true)
    return () => {
      cancelAnimationFrame(f.q); f.q = 0
      el.removeEventListener('pointerdown', baixar); el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', largar); el.removeEventListener('pointercancel', largar)
      el.removeEventListener('click', clique, true)
      cena.mudar({ sobe: 0 })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="f3" ref={ref} data-nivel={nivel}>
      <div className="f3-topo">
        <button type="button" className="f3-alca" aria-label={nivel === 'cheia' ? 'Abaixar' : 'Abrir inteira'} aria-expanded={nivel === 'cheia'} onClick={() => aoMudar(nivel === 'cheia' ? 'repouso' : 'cheia')} />
        {titulo}
      </div>
      <div className="f3-corpo" ref={corpo}><div className="f3-dentro">{children}</div></div>
    </section>
  )
}
