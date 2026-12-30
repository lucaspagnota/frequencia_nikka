import { Fragment, useEffect, useRef } from 'react'

/**
 * O texto dela, com as quebras de linha que ela deu. As palavras clareiam uma a uma até onde os olhos
 * já chegaram, e o resto acompanha a rolagem. `rolador`: seletor da caixa que rola, se não for a página.
 */
export function TextoQueAcende({ texto, className = '', rolador }: { texto: string; className?: string; rolador?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const palavras = [...el.children] as HTMLElement[]
    const caixa = rolador ? el.closest<HTMLElement>(rolador) : null
    const fonte: HTMLElement | Window = caixa ?? window
    let q = 0, acesas = 0, antes = 0
    const alcance = () => {
      const r = caixa?.getBoundingClientRect()
      const topo = r ? r.top : 0
      const fundo = r ? Math.min(r.bottom, innerHeight) : innerHeight
      const rola = caixa ?? document.documentElement
      // no fim do texto não há mais o que rolar: tudo aceso
      if ((!r || r.bottom <= innerHeight + 2) && rola.scrollTop + (caixa ? caixa.clientHeight : innerHeight) >= rola.scrollHeight - 40) return Infinity
      return topo + (fundo - topo) * 0.7
    }
    const passo = (t: number) => {
      q = 0
      if (t - antes < 34) { q = requestAnimationFrame(passo); return }
      antes = t
      const limite = alcance()
      // textos longos não podem demorar: o ritmo cresce com o tamanho
      const porVez = Math.max(1, Math.ceil(palavras.length / 60))
      let andou = false
      for (let i = 0; i < porVez && acesas < palavras.length; i++) {
        if (palavras[acesas].getBoundingClientRect().top > limite) break
        palavras[acesas++].dataset.aceso = ''
        andou = true
      }
      if (andou) q = requestAnimationFrame(passo)
    }
    const pedir = () => { q ||= requestAnimationFrame(passo) }
    const t = setTimeout(pedir, 260)
    fonte.addEventListener('scroll', pedir, { passive: true })
    addEventListener('resize', pedir)
    return () => { clearTimeout(t); cancelAnimationFrame(q); fonte.removeEventListener('scroll', pedir); removeEventListener('resize', pedir) }
  }, [texto, rolador])
  return (
    <p ref={ref} className={`acende-dela ${className}`} key={texto}>
      {texto.split(/(\s+)/).map((p, i) => (/^\s*$/.test(p) ? <Fragment key={i}>{p}</Fragment> : <span key={i}>{p}</span>))}
    </p>
  )
}
