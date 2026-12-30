import { useEffect, type RefObject } from 'react'

/** O teclado não muda a altura da página no iPhone: a tela de escrever segue a parte visível (--altura e --topo). */
export function useSegueTeclado(ref: RefObject<HTMLElement | null>, aberta: boolean) {
  useEffect(() => {
    const v = visualViewport
    if (!aberta || !v) return
    const medir = () => {
      ref.current?.style.setProperty('--altura', `${v.height}px`)
      ref.current?.style.setProperty('--topo', `${v.offsetTop}px`)
    }
    medir()
    v.addEventListener('resize', medir)
    v.addEventListener('scroll', medir)
    return () => { v.removeEventListener('resize', medir); v.removeEventListener('scroll', medir) }
  }, [ref, aberta])
}
