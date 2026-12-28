import { useEffect, useRef, useState } from 'react'
import { Botao } from './Botao'
import { FaceVerso } from './Carta'
import './Corte.css'

type Lado = 'esquerda' | 'direita'
const LADOS: Lado[] = ['esquerda', 'direita']

/** O monte se divide ao toque; o lado escolhido passa por cima. `null` = tirar direto, sem cortar. */
export function Corte({ aoEscolher }: { aoEscolher: (lado: Lado | null) => void }) {
  const [dividido, setDividido] = useState(false)
  const [escolha, setEscolha] = useState<Lado | null>(null)
  const montes = useRef<Partial<Record<Lado, HTMLButtonElement | null>>>({})
  const avisar = useRef(aoEscolher)
  const feito = useRef(false)
  const chegou = useRef(0)
  useEffect(() => { chegou.current = performance.now() }, [])
  /** o segundo toque de quem pulou o embaralhar ainda não é um corte */
  const cedo = () => performance.now() - chegou.current < 300
  useEffect(() => { avisar.current = aoEscolher })

  const concluir = (lado: Lado | null) => {
    if (feito.current) return
    feito.current = true
    avisar.current(lado)
  }

  useEffect(() => {
    if (!escolha) return
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => concluir(escolha), calmo ? 160 : 860)
    return () => clearTimeout(t)
  }, [escolha])

  const tocar = (lado: Lado) => {
    if (escolha || cedo()) return
    if (dividido) setEscolha(lado)
    else {
      setDividido(true)
      montes.current.esquerda?.focus({ preventScroll: true })
    }
  }

  return (
    <div className="corte" data-fase={escolha ? 'une' : dividido ? 'dividido' : 'monte'} data-escolha={escolha ?? undefined}>
      <p className="corte-guia" aria-live="polite">
        {dividido ? 'Qual monte fica por cima?' : 'Toque no monte para cortar'}
      </p>
      <div className="corte-palco">
        {LADOS.map((lado) => (
          <button key={lado} type="button" className={`corte-monte corte-${lado}`} onClick={() => tocar(lado)}
            ref={(el) => { montes.current[lado] = el }}
            tabIndex={!dividido && lado === 'esquerda' ? -1 : undefined}
            aria-hidden={(!dividido && lado === 'esquerda') || undefined}
            aria-label={dividido ? `Monte da ${lado} por cima` : 'Cortar o monte'}>
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="corte-carta" style={{ transform: `translateY(${-i * 1.6}px)` }}><FaceVerso tamanho="p" /></span>
            ))}
          </button>
        ))}
      </div>
      <Botao variante="texto" disabled={!!escolha} onClick={() => { if (cedo()) return; setEscolha(null); concluir(null) }}>Tirar direto, sem cortar</Botao>
    </div>
  )
}
