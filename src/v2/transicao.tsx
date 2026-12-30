import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref, type RefObject } from 'react'
import { carta, ehCartaValida } from '../lib/cartas'
import { ir } from '../lib/rota'
import { arteChegar } from '../screens/comum'
import { CartaVisual } from '../ui/Carta'
import { calmo, campoDe, esperar, proximoQuadro, suave } from './movimento'

/* Fundo ------------------------------------------------------------------- */

/** Pinta a tela inteira com a cor de uma carta (ou volta ao fundo da paleta), em círculo a partir de um ponto. */
export async function inundar(id: number | null, de?: { x: number; y: number }): Promise<void> {
  const raiz = document.documentElement
  const fundo = document.querySelector<HTMLElement>('.v2-fundo')
  const aplicar = () => {
    if (id !== null) raiz.style.setProperty('--campo', campoDe(id))
    raiz.dataset.campo = id === null ? 'base' : 'carta'
  }
  if (!fundo || !de || id === null || calmo()) { aplicar(); return }
  const mancha = document.createElement('div')
  mancha.className = 'v2-mancha'
  mancha.style.background = campoDe(id)
  fundo.append(mancha)
  const a = mancha.animate([
    { clipPath: `circle(0px at ${de.x}px ${de.y}px)` },
    { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${de.x}px ${de.y}px)` },
  ], { duration: 950, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' })
  setTimeout(aplicar, 260)
  await a.finished.catch(() => {})
  mancha.remove()
}

/* Cortina ------------------------------------------------------------------ */

export interface Cortina { fechar(cor: string, nome: string): Promise<void>; abrir(): Promise<void> }

function animar(ms: number, f: (t: number) => void): Promise<void> {
  return new Promise((fim) => {
    const inicio = performance.now()
    const passo = (agora: number) => {
      const t = Math.min(1, Math.max(0, (agora - inicio) / ms))
      f(t)
      if (t < 1) requestAnimationFrame(passo)
      else fim()
    }
    requestAnimationFrame(passo)
    // aba escondida não recebe quadros; a tela não pode ficar coberta
    setTimeout(() => { if (document.hidden) { f(1); fim() } }, ms + 100)
  })
}

export function CortinaVisual({ ref }: { ref: Ref<Cortina> }) {
  const caixa = useRef<HTMLDivElement>(null)
  const nome = useRef<HTMLSpanElement>(null)
  useImperativeHandle(ref, () => {
    const caminhos = () => caixa.current!.querySelectorAll('path')
    return {
      async fechar(cor, texto) {
        caixa.current!.style.setProperty('--cor-cortina', cor)
        nome.current!.textContent = texto
        caixa.current!.dataset.fase = 'fecha'
        const [frente, tras] = caminhos()
        await animar(560, (t) => {
          for (const [p, atraso] of [[tras, 0], [frente, 0.18]] as const) {
            const k = suave(Math.min(1, Math.max(0, (t - atraso) / 0.82)))
            const y = 100 * (1 - k)
            p.setAttribute('d', `M0 100V${y}Q50 ${y - 34 * Math.sin(Math.PI * k)} 100 ${y}V100Z`)
          }
        })
      },
      async abrir() {
        caixa.current!.dataset.fase = 'abre'
        const [frente, tras] = caminhos()
        await animar(620, (t) => {
          for (const [p, atraso] of [[frente, 0], [tras, 0.16]] as const) {
            const k = suave(Math.min(1, Math.max(0, (t - atraso) / 0.84)))
            const y = 100 * (1 - k)
            p.setAttribute('d', `M0 0V${y}Q50 ${y + 34 * Math.sin(Math.PI * k)} 100 ${y}V0Z`)
          }
        })
        delete caixa.current?.dataset.fase
        caminhos().forEach((p) => p.setAttribute('d', ''))
      },
    }
  }, [])
  return (
    <div className="cortina" ref={caixa} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="cortina-tras" /></svg>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="cortina-frente" /></svg>
      <span className="cortina-nome"><span ref={nome} /></span>
    </div>
  )
}

/* Rotas -------------------------------------------------------------------- */

const NOMES: Record<string, string> = { hoje: 'Hoje', cartas: 'Cartas', treino: 'Treino', combinar: 'Combinar', tirar: 'Tirar', diario: 'Diário', registro: 'Diário', ajustes: 'Ajustes', caderno: 'Caderno' }
const telaDe = (rota: string) => (rota.startsWith('combinar') ? 'combinar' : rota)
export const nomeDaRota = (rota: string) => {
  const [area, n] = rota.split('-')
  if (area === 'carta' && ehCartaValida(Number(n))) return carta(Number(n)).nomeCurto
  return NOMES[area] ?? 'Cartas'
}
const corDaRota = (rota: string) => {
  const [area, n] = rota.split('-')
  if (area === 'carta' && ehCartaValida(Number(n))) return campoDe(Number(n))
  return campoDe(Object.keys(NOMES).indexOf(area) + 6)
}

/** Quem já cobriu a tela por conta própria (carta voando, menu) dispensa a cortina na próxima troca. */
const salto = { ativo: false }
export function irDireto(rota: string, opcoes?: { substituir?: boolean }) {
  salto.ativo = true
  flushSync(() => ir(rota, opcoes))
  salto.ativo = false
}

/** Devolve a rota mostrada, que espera a cortina fechar para mudar. */
export function useRotaComCortina(rota: string, cortina: RefObject<Cortina | null>): string {
  const [vista, setVista] = useState(rota)
  const alvo = useRef(rota)
  const emCurso = useRef(false)
  useLayoutEffect(() => {
    alvo.current = rota
    if (emCurso.current) return
    if (telaDe(rota) === telaDe(vista)) { if (rota !== vista) setVista(rota); return }
    if (salto.ativo || calmo() || !cortina.current) { setVista(rota); return }
    emCurso.current = true
    const c = cortina.current
    void (async () => {
      await c.fechar(corDaRota(rota), nomeDaRota(rota))
      flushSync(() => setVista(alvo.current))
      await esperar(90)
      emCurso.current = false
      await c.abrir()
    })()
  }, [rota, vista, cortina])
  return vista
}

/* Carta que voa -------------------------------------------------------------- */

let voando = false

/** A carta tocada salta para o meio girando pelo verso, a cor dela toma a tela e ela pousa na ficha. */
export async function abrirCarta(id: number, origem: HTMLElement | null) {
  if (voando) return
  const corpo = origem?.querySelector<HTMLElement>('.carta-corpo') ?? null
  if (!corpo || calmo()) { ir(`carta-${id}`); return }
  voando = true
  const camada = document.createElement('div')
  camada.className = 'v2-voo'
  camada.setAttribute('aria-hidden', 'true')
  camada.innerHTML = '<div class="v2-voo-cor"></div><div class="v2-voo-carta"></div>'
  const [cor, voo] = camada.children as unknown as [HTMLElement, HTMLElement]
  cor.style.background = campoDe(id)
  document.body.append(camada)
  const raiz = createRoot(voo)
  const seguranca = setTimeout(() => { camada.remove(); voando = false }, 5000)
  try {
    await Promise.race([arteChegar(id), esperar(260)])
    flushSync(() => raiz.render(<CartaVisual id={id} tamanho="g" virada={false} />))
    const r = corpo.getBoundingClientRect()
    const alvo0 = voo.getBoundingClientRect()
    const mov = (caixa: DOMRect, extra = '') =>
      `translate(${caixa.left + caixa.width / 2 - alvo0.left - alvo0.width / 2}px, ${caixa.top + caixa.height / 2 - alvo0.top - alvo0.height / 2}px) ${extra} scale(${caixa.width / alvo0.width})`
    corpo.style.visibility = 'hidden'
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const fechada = !!corpo.closest('[data-virada]')
    const giro = voo.querySelector<HTMLElement>('.carta-giro')!
    const grau = (g: number) => `perspective(760cqi) rotateY(${g}deg)`
    giro.animate(fechada
      ? [{ transform: grau(-180), easing: 'cubic-bezier(.5,0,.2,1)' }, { transform: grau(-360) }]
      : [{ transform: grau(0), easing: 'cubic-bezier(.5,0,.6,1)' }, { transform: grau(-180), offset: 0.46, easing: 'cubic-bezier(.35,0,.15,1)' }, { transform: grau(-360) }],
    { duration: 1500, fill: 'both' })
    const enche = cor.animate([
      { clipPath: `circle(0px at ${cx}px ${cy}px)` },
      { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${cx}px ${cy}px)` },
    ], { duration: 720, delay: 60, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both' })
    const centro = 'translate(0, 0) rotate(-5deg) scale(1.1)'
    voo.animate([{ transform: mov(r, 'rotate(0deg)') }, { transform: centro }], { duration: 760, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' })
    await enche.finished

    document.documentElement.style.setProperty('--campo', campoDe(id))
    document.documentElement.dataset.campo = 'carta'
    document.documentElement.dataset.pousando = ''
    // de ficha em ficha o voltar leva de volta à lista, não à ficha anterior
    irDireto(`carta-${id}`, { substituir: location.hash.startsWith('#carta-') })
    await proximoQuadro()
    await proximoQuadro()
    cor.remove()
    const destino = document.querySelector<HTMLElement>('.f2-carta .carta-corpo')
    if (destino) {
      await voo.animate([{ transform: centro }, { transform: mov(destino.getBoundingClientRect(), 'rotate(0deg)') }],
        { duration: 760, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'both' }).finished
    }
  } finally {
    clearTimeout(seguranca)
    delete document.documentElement.dataset.pousando
    corpo.style.visibility = ''
    await proximoQuadro()
    camada.remove()
    raiz.unmount()
    voando = false
  }
}
