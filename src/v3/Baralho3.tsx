import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { arte, carta, CARTAS, TOTAL_CARTAS } from '../lib/cartas'
import { temAnotacao } from '../lib/anotacoes'
import { useEstado } from '../lib/estado'
import { CartaVisual } from '../ui/Carta'
import { calmo, limitar } from '../v2/movimento'
import { alturaTela, cena, larga, larguraCena, margem } from './cena'
import { ceu } from './ceu'

export type Modo = 'orbita' | 'mapa' | 'aberta' | 'fora'
interface Pose { x: number; y: number; /** largura em px */ w: number; ry: number; rz: number; z: number; a: number; noite: number }

const N = TOTAL_CARTAS
const PROPORCAO = 1.59
const volta = (d: number) => ((((d + N / 2) % N) + N) % N) - N / 2
const mistura = (a: number, b: number, k: number) => a + (b - a) * k
const pousa = (t: number) => 1 - (1 - t) ** 4

/** Medidas da órbita: a lua no alto, a carta da frente embaixo, o texto e a barra depois dela. */
export function medidasOrbita() {
  const W = innerWidth, H = alturaTela(), { cima, baixo } = margem()
  const pe = document.querySelector<HTMLElement>('.o3-pe')?.offsetHeight ?? 150
  const topo = cima + 62
  const area = Math.max(200, H - topo - baixo - (larga() ? 108 : 84) - pe)
  const h = Math.min(area * 0.7, W * 0.56 * PROPORCAO, 460)
  const r = Math.min(W * 0.4, area * 0.37)
  return { W, H, area, topo, h, lua: { x: W / 2, y: topo + r * 1.02, r } }
}
export function medidasAberta() {
  const W = larguraCena(true), H = alturaTela(), topo = margem().cima + 60
  const livre = Math.max(150, H - topo - cena.folha)
  const h = Math.min(livre - 54, W * 0.72 * PROPORCAO, 640)
  return { W, H, h, passo: larga() ? innerWidth * 0.95 : Math.max(W * 0.92, h * 0.9), x: W / 2, y: topo + (livre - 46) / 2 }
}

/** As 36 cartas são sempre as mesmas: elas voam de um arranjo para o outro e o dedo as gira. */
export function Baralho3({ modo, id, aoMudar, aoAbrir }: {
  modo: Modo
  /** a carta à frente (órbita) ou aberta */
  id: number
  aoMudar: (id: number) => void
  aoAbrir: (id: number) => void
}) {
  const progresso = useEstado((e) => e.progresso)
  const caixa = useRef<HTMLDivElement>(null)
  const anel = useRef<HTMLDivElement>(null)
  const [perto, setPerto] = useState(id)
  const p = useRef({ modo, id, progresso, aoMudar, aoAbrir })
  useLayoutEffect(() => { p.current = { modo, id, progresso, aoMudar, aoAbrir } })

  const m = useRef({
    pos: id - 1, v: 0, alvo: id - 1, q: 0, antes: 0, dedo: false, arrastou: false,
    de: [] as Pose[], agora: [] as Pose[], inicio: -1e9, parada: false, giro: 0,
    ix: 0, iy: 0, ax: 0, ay: 0, grande: 0, perto: id,
  })

  const pose = (i: number, t: number): Pose => {
    const f = m.current
    const d = volta(i - f.pos)
    const longe = Math.abs(d)
    switch (p.current.modo) {
      case 'orbita': {
        const o = medidas.current.orbita
        const ang = (Math.sign(d) * (70 * (1 - Math.exp(-longe * 0.6)) + longe * 6.11) * Math.PI) / 180
        const Z = Math.cos(ang)
        const s = 1 / (1 + (1 - Z) * 1.9)
        const frente = o.topo + o.area - o.h / 2 - 6
        const tras = o.lua.y - o.lua.r * 0.5
        return {
          x: o.W / 2 + Math.min(o.W * 0.455, o.h * 1.5) * Math.sin(ang), y: mistura(tras, frente, (Z + 1) / 2),
          w: (o.h / PROPORCAO) * s, ry: limitar(-d * 16, -42, 42), rz: limitar(d * 2.4, -9, 9), z: Z > -0.1 ? 60 + Math.round(Z * 100) : 20 + Math.round(Z * 10), a: 1,
          noite: limitar((1 - Z) * 0.3, 0, 0.55),
        }
      }
      case 'mapa': {
        const { W, H, topo } = medidas.current.orbita
        const alto = topo + 58, baixo = margem().baixo + 92
        const cols = W > 900 ? 9 : 6, lin = N / cols
        const cw = Math.min((W - 16) / cols, 130), ch = Math.min((H - alto - baixo) / lin, 200)
        const w = Math.min(cw - 7, (ch - 7) / PROPORCAO)
        const vx = Math.min(cw, w + 26)
        return {
          x: W / 2 + ((i % cols) - (cols - 1) / 2) * vx, y: alto + (Math.floor(i / cols) + 0.5) * ch, w, ry: 0, rz: 0, z: 60 + i, a: 1,
          noite: temAnotacao(p.current.progresso[i + 1]) ? 0 : 0.42,
        }
      }
      case 'aberta': {
        const o = medidas.current.aberta
        if (longe > 1.6) return { ...espalhada(i), a: 0 }
        const centro = 1 - Math.min(1, longe)
        const flutua = calmo() ? 0 : Math.sin(t / 1500)
        return {
          x: o.x + d * o.passo + f.ax * 7 * centro, y: o.y + d * d * 26 + flutua * 4 * centro - cena.sobe * o.h * 0.2,
          w: (o.h / PROPORCAO) * (1 - Math.min(1, longe) * 0.1) * (1 - cena.sobe * 0.25), ry: f.ax * 14 * centro - d * 24, rz: d * 7 + flutua * 0.9 * centro, z: 100 - Math.round(longe * 10),
          a: 1, noite: cena.sobe * 0.5,
        }
      }
      default: return espalhada(i)
    }
  }
  const espalhada = (i: number): Pose => {
    const { W, H } = medidas.current.orbita
    const a = i * 2.39996, r = Math.max(W, H) * (0.8 + (i % 5) * 0.06)
    return { x: W / 2 + Math.cos(a) * r, y: H * 0.4 + Math.sin(a) * r, w: 150, ry: 0, rz: (i * 47) % 50 - 25, z: 150 + i, a: 0, noite: 0 }
  }
  const medidas = useRef({ orbita: medidasOrbita(), aberta: medidasAberta() })

  const pintar = (t: number) => {
    const f = m.current
    const el = caixa.current
    if (!el) return false
    let voa = false
    for (let i = 0; i < N; i++) {
      let q = pose(i, t)
      const espera = Math.min(12, Math.abs(volta(i - f.pos))) * 16
      const k = limitar((t - f.inicio - espera) / 820, 0, 1)
      const de = f.de[i]
      if (k < 1 && de) {
        voa = true
        const e = pousa(k)
        q = {
          x: mistura(de.x, q.x, e), y: mistura(de.y, q.y, e), w: mistura(de.w, q.w, e), ry: mistura(de.ry, q.ry, e), rz: mistura(de.rz, q.rz, e),
          z: k < 0.3 ? de.z : q.z, a: mistura(de.a, q.a, Math.min(1, e * 1.3)), noite: mistura(de.noite, q.noite, e),
        }
      }
      f.agora[i] = q
      const c = el.children[i] as HTMLElement
      const some = q.a < 0.02 || q.x < -q.w || q.x > innerWidth + q.w
      c.style.visibility = some ? 'hidden' : 'visible'
      if (some) continue
      const base = c.dataset.g ? f.grande : f.grande * 0.42
      c.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) translate(-50%,-50%) perspective(900px) rotateY(${q.ry.toFixed(2)}deg) rotateZ(${q.rz.toFixed(2)}deg) scale(${(q.w / base).toFixed(4)})`
      c.style.zIndex = String(q.z)
      c.style.opacity = q.a > 0.99 ? '' : q.a.toFixed(2)
      const noite = String(Math.round(q.noite * 12) / 12)
      if (c.dataset.noite !== noite) { c.dataset.noite = noite; c.style.setProperty('--noite', noite) }
    }
    return voa
  }

  /** Palavras girando em volta da base da carta aberta, por trás e pela frente. */
  const girarPalavras = () => {
    const f = m.current
    const el = anel.current
    if (!el) return
    const { x, y, h, W } = medidas.current.aberta
    const some = p.current.modo !== 'aberta' ? 0 : limitar(1 - Math.abs(volta(p.current.id - 1 - f.pos)) * 3.2, 0, 1) * (1 - Math.min(1, cena.sobe * 2.5)) * limitar((performance.now() - f.inicio - 350) / 500, 0, 1)
    el.style.visibility = some ? 'visible' : 'hidden'
    if (!some) return
    const n = el.children.length
    for (let i = 0; i < n; i++) {
      const c = el.children[i] as HTMLElement
      const a = f.giro + (i / n) * Math.PI * 2
      const perto = Math.sin(a)
      const s = 0.86 + perto * 0.14
      const rx = Math.min(W / 2 - c.offsetWidth * 0.5 - 6, h * 0.62)
      c.style.transform = `translate3d(${(x + Math.cos(a) * rx).toFixed(1)}px,${(y + h * 0.5 + 6 + perto * 19).toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`
      c.style.zIndex = perto > 0 ? '180' : '55'
      c.style.opacity = (some * (0.55 + 0.45 * limitar(perto + 0.6, 0, 1))).toFixed(2)
    }
  }

  const andar = () => {
    const f = m.current
    f.parada = false
    if (!f.q) { f.antes = 0; f.q = requestAnimationFrame(quadro) }
  }
  const quadro = (t: number) => {
    const f = m.current
    f.q = 0
    const dt = Math.min(0.04, f.antes ? (t - f.antes) / 1000 : 0.016)
    f.antes = t
    if (!f.dedo) {
      for (let i = 0; i < 4; i++) {
        f.v += (150 * (f.alvo - f.pos) - 21 * f.v) * (dt / 4)
        f.pos += f.v * (dt / 4)
      }
      if (Math.abs(f.alvo - f.pos) < 0.0008 && Math.abs(f.v) < 0.004) { f.pos = f.alvo; f.v = 0 }
    }
    f.ax += (f.ix - f.ax) * 0.08
    f.ay += (f.iy - f.ay) * 0.08
    f.giro += dt * (0.42 + Math.min(4, Math.abs(f.v)))
    ceu.volta = f.pos
    ceu.deslizar(limitar(-f.v * 0.25, -1.4, 1.4))
    const voa = pintar(t)
    girarPalavras()
    const novo = ((Math.round(f.pos) % N) + N) % N + 1
    if (novo !== f.perto) { f.perto = novo; setPerto(novo); if (p.current.modo === 'orbita') p.current.aoMudar(novo) }
    const mexe = voa || f.dedo || f.pos !== f.alvo || (p.current.modo === 'aberta' && !calmo())
    if (mexe && !document.hidden) f.q = requestAnimationFrame(quadro)
  }
  const mover = (para: number) => { const f = m.current; f.alvo = Math.round(para); if (calmo()) { f.pos = f.alvo; f.v = 0 } andar() }

  const medir = () => {
    const f = m.current
    const o = medidasOrbita(), a = medidasAberta()
    medidas.current = { orbita: o, aberta: a }
    f.grande = Math.round(Math.max(o.h, a.h) / PROPORCAO)
    caixa.current?.style.setProperty('--g', `${f.grande}px`)
    andar()
  }

  // mudou o arranjo: cada carta parte de onde está
  const antes = useRef<Modo | null>(null)
  useLayoutEffect(() => {
    const f = m.current
    const mudou = antes.current !== modo
    if (mudou) {
      medidas.current = { orbita: medidasOrbita(), aberta: medidasAberta() }
      f.de = f.agora.length ? f.agora.map((x) => ({ ...x })) : CARTAS.map((_, i) => espalhada(i))
      f.inicio = calmo() ? -1e9 : performance.now()
      f.dedo = false
      // vindo de outro arranjo, a carta escolhida já é o centro
      if (antes.current !== 'aberta' || modo !== 'orbita') { f.pos = f.alvo = f.pos + volta(id - 1 - f.pos); f.v = 0; f.perto = id; setPerto(id) }
      antes.current = modo
    } else if (modo !== 'mapa' && (Math.round(volta(id - 1 - f.alvo)) !== 0) && !f.dedo && modo === 'aberta') f.alvo += Math.round(volta(id - 1 - f.alvo))
    medir()
  }, [modo, id]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { andar() }, [progresso]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const parar = cena.ouvir(() => {
      const a = medidas.current.aberta
      medidas.current.aberta = medidasAberta()
      if (a.h !== medidas.current.aberta.h) medir()
      else andar()
    })
    const vis = () => { if (!document.hidden) andar() }
    medir()
    addEventListener('resize', medir)
    document.addEventListener('visibilitychange', vis)
    return () => { parar(); removeEventListener('resize', medir); document.removeEventListener('visibilitychange', vis); cancelAnimationFrame(m.current.q); m.current.q = 0 }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (modo !== 'orbita' && modo !== 'aberta') return
    const f = m.current
    const raiz = caixa.current!.closest<HTMLElement>('.v3')!
    let dedo = -1, x0 = 0, y0 = 0, base = 0, ux = 0, ut = 0, v = 0
    const passo = () => (modo === 'orbita' ? Math.min(innerWidth * 0.34, 260) : medidas.current.aberta.passo * (larga() ? 0.5 : 1))
    const baixar = (e: PointerEvent) => {
      f.arrastou = false
      const alvo = e.target as Element
      // as bordas ficam livres para o "voltar" do aparelho
      if (!e.isPrimary || e.button || e.clientX < 20 || e.clientX > innerWidth - 20 || alvo.closest('textarea, input, dialog, header, nav, [data-rola-lado]')) return
      dedo = e.pointerId; x0 = ux = e.clientX; y0 = e.clientY; ut = e.timeStamp; v = 0
    }
    const mexer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.pointerId === dedo) { f.ix = (e.clientX / innerWidth) * 2 - 1; f.iy = (e.clientY / innerHeight) * 2 - 1 }
      if (e.pointerId !== dedo) return
      const dx = e.clientX - x0
      if (!f.dedo) {
        if (Math.abs(e.clientY - y0) > 12 && Math.abs(e.clientY - y0) > Math.abs(dx)) { dedo = -1; return }
        if (Math.abs(dx) < 8) return
        f.dedo = f.arrastou = true
        x0 = e.clientX; base = f.pos
        try { raiz.setPointerCapture(dedo) } catch { /* o toque já acabou */ }
        andar()
      }
      const dt = Math.max(1, e.timeStamp - ut)
      v = v * 0.5 + ((e.clientX - ux) / dt) * 500
      ux = e.clientX; ut = e.timeStamp
      f.pos = base - (e.clientX - x0) / passo()
    }
    const largar = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return
      dedo = -1
      f.ix = f.iy = 0
      if (!f.dedo) return
      f.dedo = false
      const vel = e.type === 'pointercancel' || e.timeStamp - ut > 90 ? 0 : limitar(-v / passo(), -14, 14)
      f.v = vel
      const partida = Math.round(base)
      let fim = Math.round(f.pos + vel * (modo === 'orbita' ? 0.34 : 0.14))
      if (fim === partida && Math.abs(f.pos - partida) > 0.2) fim += Math.sign(f.pos - partida)
      if (modo === 'aberta') {
        fim = limitar(fim, partida - 1, partida + 1)
        f.alvo = fim
        const n = ((fim % N) + N) % N + 1
        if (n !== p.current.id) p.current.aoMudar(n)
        andar()
      } else mover(fim)
    }
    const clique = (e: MouseEvent) => { if (f.arrastou && e.detail) { e.preventDefault(); e.stopPropagation(); f.arrastou = false } }
    let roda = 0, ultima = 0
    const girar = (e: WheelEvent) => {
      if (modo === 'aberta' && ((e.target as Element).closest('.f3') || Math.abs(e.deltaX) < Math.abs(e.deltaY))) return
      roda += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(roda) > 45 && e.timeStamp - ultima > (modo === 'aberta' ? 500 : 60)) { ultima = e.timeStamp; ir(Math.sign(roda)); roda = 0 }
    }
    const ir = (s: number) => {
      if (modo === 'orbita') mover(f.alvo + s)
      else p.current.aoMudar((((p.current.id - 1 + s) % N) + N) % N + 1)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.('input, textarea, dialog')) return
      if (e.key === 'ArrowRight') ir(1)
      if (e.key === 'ArrowLeft') ir(-1)
    }
    raiz.addEventListener('pointerdown', baixar); raiz.addEventListener('pointermove', mexer)
    raiz.addEventListener('pointerup', largar); raiz.addEventListener('pointercancel', largar)
    raiz.addEventListener('click', clique, true); raiz.addEventListener('wheel', girar, { passive: true })
    addEventListener('keydown', tecla)
    return () => {
      raiz.removeEventListener('pointerdown', baixar); raiz.removeEventListener('pointermove', mexer)
      raiz.removeEventListener('pointerup', largar); raiz.removeEventListener('pointercancel', largar)
      raiz.removeEventListener('click', clique, true); raiz.removeEventListener('wheel', girar)
      removeEventListener('keydown', tecla)
    }
  }, [modo]) // eslint-disable-line react-hooks/exhaustive-deps

  // a arte grande já espera do lado de fora
  useEffect(() => { for (let s = -3; s <= 3; s++) new Image().src = arte(((perto - 1 + s + N) % N) + 1, 'g') }, [perto])

  const tocar = (n: number) => {
    if (modo === 'orbita' && n !== perto) mover(m.current.alvo + volta(n - 1 - m.current.alvo))
    else aoAbrir(n)
  }
  return (
    <>
      <div className="b3" ref={caixa} data-modo={modo} inert={modo === 'aberta' || modo === 'fora'}>
        {CARTAS.map((c) => {
          const g = modo !== 'mapa' && Math.abs(volta(c.id - perto)) <= 2
          return (
            <div key={c.id} className="b3-carta" data-g={g || undefined} inert={modo === 'orbita' && Math.abs(volta(c.id - perto)) > 2}>
              <CartaVisual id={c.id} tamanho={g ? 'g' : 'p'} onClick={() => tocar(c.id)}
                rotulo={temAnotacao(progresso[c.id]) ? `${c.id}, ${c.nome}, anotada` : undefined} />
              <i className="b3-noite" aria-hidden="true" />
            </div>
          )
        })}
      </div>
      <div className="b3-anel" ref={anel} aria-hidden="true">
        {carta(id).palavrasChave.map((x) => <span key={x}>{x}</span>)}
      </div>
    </>
  )
}
