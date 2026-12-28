import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Tiragem } from '../types'
import { carta } from '../lib/cartas'
import { ir } from '../lib/rota'
import { Botao } from './Botao'
import { CartaVisual } from './Carta'
import { Folha } from './Folha'
import './Mesa.css'

const GIRO = 720
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * As cartas de uma tiragem no desenho dela. Tocar numa fechada chama aoVirar; numa aberta, mostra o resumo dela na posição.
 * Com aoEscolher (registro da mesa), qualquer toque escolhe a carta da posição.
 */
export function Mesa({ tiragem, cartas, abertas, aoVirar, distribuir, aoEscolher, atual, caber }: {
  tiragem: Tiragem
  cartas: (number | null)[]
  /** ausente = todas abertas */
  abertas?: boolean[]
  aoVirar?: (i: number) => void
  /** ao montar, as cartas voam do monte até o lugar */
  distribuir?: boolean
  aoEscolher?: (i: number) => void
  /** posição em destaque ao escolher */
  atual?: number | null
  /** a tiragem inteira cabe entre o topo e o botão fixo (.tirar-topo e .tirar-barra), em vez de rolar */
  caber?: boolean
}) {
  const quadro = useRef<HTMLDivElement>(null)
  const mesa = useRef<HTMLDivElement>(null)
  const [vendo, setVendo] = useState<number | null>(null)
  const muitas = cartas.length > 12

  // "Virar todas" vira em cascata: o que aparece alcança o que já está decidido, uma carta por vez.
  const alvo = cartas.map((_, i) => abertas?.[i] ?? true)
  const [vistas, setVistas] = useState(alvo)
  const viradas = useRef<Record<number, number>>({})
  const falta = alvo.findIndex((x, i) => x && !vistas[i])
  const primeiraDaVez = useRef(true)
  useEffect(() => {
    if (falta < 0) { primeiraDaVez.current = true; return }
    const t = setTimeout(() => { viradas.current[falta] = performance.now(); setVistas((v) => v.with(falta, true)) }, primeiraDaVez.current || calmo() ? 0 : muitas ? 45 : 130)
    primeiraDaVez.current = false
    return () => clearTimeout(t)
  }, [falta, muitas])

  // altura que sobra para cada fileira, já sem os nomes das posições; antes da distribuição, que mede os lugares
  const ajusta = !!caber && !muitas
  useLayoutEffect(() => {
    const el = mesa.current!
    const topo = document.querySelector('.tirar-topo')
    if (!ajusta || !topo) return
    const caixa = el.closest('.tirar-mesa')
    let barra = 0
    const medir = () => {
      const base = topo.getBoundingClientRect().bottom
      const y = el.getBoundingClientRect().top
      // no computador a mesa gruda ao rolar: conta a partir do topo, que não gruda
      const inicio = base + scrollY + (caixa ? y - caixa.getBoundingClientRect().top : y - base)
      const b = document.querySelector<HTMLElement>('.tirar-barra')
      if (b?.offsetHeight) barra = b.offsetHeight + parseFloat(getComputedStyle(b).marginTop)
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-altura')) || 0
      const livre = innerHeight - inicio - nav - barra
      const linhas = [...el.querySelectorAll<HTMLElement>('.mesa-linha')]
      const nomes = linhas.reduce((s, l) => s + Math.max(...[...l.querySelectorAll<HTMLElement>('.carta-legenda')].map((x) => x.offsetHeight + 5)), 0)
      const vaos = (linhas.length - 1) * parseFloat(getComputedStyle(linhas[0].parentElement!).rowGap)
      el.style.setProperty('--livre', `${livre}px`)
      el.style.setProperty('--fileira', `${(livre - nomes - vaos) / linhas.length}px`)
    }
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(topo)
    // a letra chega depois e muda a altura do botão e dos nomes
    el.querySelectorAll('.carta-legenda').forEach((x) => olho.observe(x))
    const fixa = document.querySelector('.tirar-barra')
    if (fixa) olho.observe(fixa)
    addEventListener('resize', medir)
    return () => { olho.disconnect(); removeEventListener('resize', medir) }
  }, [ajusta, tiragem.id, cartas.length])

  const comeca = useRef(distribuir)
  useLayoutEffect(() => {
    const el = quadro.current
    if (!comeca.current || !el) return
    const casas = [...el.querySelectorAll<HTMLElement>('.mesa-casa')].sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i))
    if (calmo()) {
      const a = el.animate([{ opacity: 0 }, { opacity: 1 }], 300)
      return () => a.cancel()
    }
    const area = el.parentElement!.getBoundingClientRect()
    const passo = muitas ? 45 : 150
    const animacoes = casas.flatMap((casa, i) => {
      const r = casa.getBoundingClientRect()
      const dx = area.left + area.width / 2 - (r.left + r.width / 2)
      // o monte fica no meio da parte visível da mesa
      const dy = area.top + Math.min(area.height, innerHeight - area.top - 170) / 2 - (r.top + r.height / 2) + Math.min(i, 10) * 0.7
      const giro = ((i * 53) % 13) - 6
      const tempo = { duration: 560, delay: 260 + i * passo, easing: 'cubic-bezier(.25,.7,.25,1)', fill: 'backwards' as const }
      casa.style.zIndex = String(cartas.length - i)
      const voo = casa.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${giro / 3}deg)` },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.4 - 16}px) rotate(${giro}deg) scale(1.07)`, offset: 0.5 },
        { transform: 'none' },
      ], tempo)
      const legenda = casa.querySelector('.carta-legenda')?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], tempo)
      voo.finished.then(() => { casa.style.zIndex = '' }, () => {})
      return legenda ? [voo, legenda] : [voo]
    })
    return () => animacoes.forEach((a) => a.cancel())
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const tocar = (i: number) => {
    if (aoEscolher) aoEscolher(i)
    else if (!alvo[i]) aoVirar?.(i)
    // o segundo toque de um toque duplo chega com a carta ainda girando
    else if (vistas[i] && performance.now() - (viradas.current[i] ?? -GIRO) >= GIRO) setVendo(i)
  }
  const colunas = Math.max(...tiragem.desenho.map((f) => f.length))
  const estilo = { '--colunas': colunas, '--linhas': tiragem.desenho.length } as CSSProperties
  const mudar = (passo: number) => {
    if (vendo === null) return
    const n = cartas.length
    for (let k = 1; k < n; k++) {
      const j = (vendo + passo * k + n * k) % n
      if (alvo[j]) return setVendo(j)
    }
  }
  const outras = alvo.filter(Boolean).length > 1

  return (
    <div className="mesa" ref={mesa} data-caber={ajusta || undefined} data-tiragem={tiragem.id} data-n={cartas.length} style={estilo}>
      <div className="mesa-quadro" ref={quadro}>
        {tiragem.desenho.map((fila, l) => (
          <div className="mesa-linha" key={l}>
            {fila.map((i, k) => {
              if (i === null) return <span key={`v${k}`} className="mesa-vao" />
              const id = cartas[i]
              const nome = tiragem.posicoes[i].nome
              return (
                <div className="mesa-casa" key={i} data-i={i}>
                  {id === null || id === undefined ? (
                    <button type="button" className="mesa-vazia" data-atual={atual === i || undefined} onClick={() => tocar(i)} aria-label={`${nome}: escolher carta`}>
                      <span className="mesa-vazia-corpo">{i + 1}</span>
                      {!muitas && <span className="carta-legenda">{nome}</span>}
                    </button>
                  ) : (
                    <CartaVisual id={id} virada={!vistas[i]} onClick={() => tocar(i)}
                      tamanho={cartas.length === 1 ? 'g' : 'p'} legenda={muitas ? undefined : nome}
                      rotulo={muitas ? `${nome}: ${vistas[i] ? carta(id).nome : 'carta fechada'}` : undefined} />
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <Folha aberta={vendo !== null} aoFechar={() => setVendo(null)} titulo={vendo === null ? '' : tiragem.posicoes[vendo].nome}
        rodape={outras && (
          <div className="mesa-passos">
            <Botao variante="suave" icone="voltar" onClick={() => mudar(-1)}>Anterior</Botao>
            <Botao variante="suave" icone="avancar" className="mesa-proxima" onClick={() => mudar(1)}>Próxima</Botao>
          </div>
        )}>
        {vendo !== null && cartas[vendo] !== null && <Resumo id={cartas[vendo]!} dica={tiragem.posicoes[vendo].dica} />}
      </Folha>
    </div>
  )
}

function Resumo({ id, dica }: { id: number; dica: string }) {
  const c = carta(id)
  return (
    <div className="mesa-resumo" key={id}>
      <p className="texto-suave">{dica}</p>
      <div className="mesa-resumo-topo">
        <CartaVisual id={id} tamanho="g" />
        <div>
          <h3 className="titulo-2">{c.nome}</h3>
          <ul>{c.palavrasChave.slice(0, 4).map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </div>
      <p className="texto-grande">{c.essencia}</p>
      <p><strong>Conselho.</strong> {c.conselho}</p>
      <Botao variante="texto" icone="cartas" onClick={() => ir(`carta-${id}`)}>Abrir a ficha completa</Botao>
    </div>
  )
}
