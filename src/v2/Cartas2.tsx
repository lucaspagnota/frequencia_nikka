import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Carta } from '../types'
import { buscar, carta, CARTAS, TOTAL_CARTAS } from '../lib/cartas'
import { PROGRESSO_VAZIO, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { calmo, limitar } from './movimento'
import { Gravura } from './gravuras'
import { BotaoRola, Gigante, useChegou } from './pecas'
import { abrirCarta } from './transicao'

type Modo = 'roda' | 'grade'
/** Onde a pessoa estava, para o voltar devolver ao mesmo ponto. */
const lembra: { modo: Modo; carta: number; y: number; texto: string; filtro: Filtro } = { modo: 'roda', carta: 1, y: 0, texto: '', filtro: 'todas' }

export function Cartas2() {
  const [modo, setModo] = useState<Modo>(lembra.modo)
  const mudar = (m: Modo) => { lembra.modo = m; lembra.y = 0; setModo(m); scrollTo(0, 0) }
  return (
    <div className="c2" data-modo={modo}>
      {modo === 'roda' ? <Roda aoVerGrade={() => mudar('grade')} /> : <Grade aoVerRoda={() => mudar('roda')} />}
    </div>
  )
}

/* Roda: as 36 cartas em arco, giradas com o dedo ---------------------------- */

function Roda({ aoVerGrade }: { aoVerGrade: () => void }) {
  const [atual, setAtual] = useState(lembra.carta)
  const palco = useRef<HTMLDivElement>(null)
  const motor = useRef({ pos: lembra.carta - 1 - (calmo() ? 0 : 5), alvo: lembra.carta - 1, q: 0, vel: 0, arrastando: false })
  const mexeu = useRef(false)
  // a arte grande entra ainda na lateral, antes de chegar ao centro
  const [grandes, setGrandes] = useState(() => new Set<number>([lembra.carta]))

  const pintar = () => {
    const m = motor.current
    const p = palco.current
    if (!p) return
    const passo = Math.min(p.clientWidth * 0.46, 330)
    for (let i = 0; i < p.children.length; i++) {
      const el = p.children[i] as HTMLElement
      const d = i - m.pos
      const longe = Math.abs(d)
      const some = longe > 4.2
      el.style.visibility = some ? 'hidden' : 'visible'
      if (some) continue
      const x = Math.sign(d) * passo * (Math.min(longe, 1) + Math.max(0, longe - 1) * 0.62)
      el.style.transform = `translate3d(${x}px,${longe * longe * (p.clientWidth > 900 ? 4 : 9)}px,${-Math.min(longe, 3) * 190}px) rotateY(${limitar(-d * 38, -56, 56)}deg) rotateZ(${limitar(d * 4, -14, 14)}deg)`
      el.style.zIndex = String(100 - Math.round(longe * 10))
    }
    const novo = limitar(Math.round(m.pos), 0, TOTAL_CARTAS - 1) + 1
    if (novo !== lembra.carta) { lembra.carta = novo; setAtual(novo) }
  }
  const andar = () => {
    const m = motor.current
    if (m.q) return
    const passo = () => {
      m.q = 0
      if (!m.arrastando) {
        m.vel = (m.vel + (m.alvo - m.pos) * 0.055) * 0.76
        m.pos += m.vel
        if (Math.abs(m.alvo - m.pos) < 0.001 && Math.abs(m.vel) < 0.001) m.pos = m.alvo
      }
      pintar()
      if (m.pos !== m.alvo || m.arrastando) m.q = requestAnimationFrame(passo)
    }
    m.q = requestAnimationFrame(passo)
  }
  const para = (i: number) => {
    const m = motor.current
    m.alvo = limitar(Math.round(i), 0, TOTAL_CARTAS - 1)
    if (calmo()) { m.pos = m.alvo; pintar() } else andar()
  }

  useLayoutEffect(() => {
    scrollTo(0, 0)
    const inicial = lembra.carta
    pintar()
    lembra.carta = inicial
    setAtual(inicial)
    andar()
    const m = motor.current
    const p = palco.current!
    const olho = new ResizeObserver(pintar)
    olho.observe(p)

    let ini = { x: 0, y: 0, pos: 0 }, id = -1, ultimoX = 0, ultimoT = 0, v = 0
    const baixar = (e: PointerEvent) => { id = e.pointerId; ini = { x: e.clientX, y: e.clientY, pos: m.pos }; ultimoX = e.clientX; ultimoT = e.timeStamp; v = 0; mexeu.current = false }
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - ini.x
      if (!m.arrastando) {
        if (Math.abs(dx) < 7) return
        m.arrastando = true
        mexeu.current = true
        p.setPointerCapture(id)
        andar()
      }
      const largura = Math.min(p.clientWidth * 0.46, 330)
      m.pos = limitar(ini.pos - dx / largura, -0.45, TOTAL_CARTAS - 0.55)
      const dt = Math.max(1, e.timeStamp - ultimoT)
      v = v * 0.6 + ((-(e.clientX - ultimoX) / largura / dt) * 16) * 0.4
      ultimoX = e.clientX; ultimoT = e.timeStamp
    }
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      if (!m.arrastando) return
      m.arrastando = false
      m.vel = v
      // um empurrão leve passa uma carta; um forte atravessa várias
      const longe = e.timeStamp - ultimoT > 90 ? 0 : v * 13
      let destino = Math.round(m.pos + longe)
      const inicio = Math.round(ini.pos)
      if (destino === inicio && Math.abs(m.pos - ini.pos) > 0.16) destino += Math.sign(m.pos - ini.pos)
      para(destino)
    }
    let roda = 0
    const girar = (e: WheelEvent) => {
      e.preventDefault()
      roda += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(roda) > 45) { para(m.alvo + Math.sign(roda)); roda = 0 }
    }
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('input, dialog')) return
      if (e.key === 'ArrowRight') para(m.alvo + 1)
      if (e.key === 'ArrowLeft') para(m.alvo - 1)
    }
    p.addEventListener('pointerdown', baixar); p.addEventListener('pointermove', mover)
    p.addEventListener('pointerup', soltar); p.addEventListener('pointercancel', soltar)
    p.addEventListener('wheel', girar, { passive: false })
    addEventListener('keydown', tecla)
    return () => {
      cancelAnimationFrame(m.q); m.q = 0; olho.disconnect()
      p.removeEventListener('pointerdown', baixar); p.removeEventListener('pointermove', mover)
      p.removeEventListener('pointerup', soltar); p.removeEventListener('pointercancel', soltar)
      p.removeEventListener('wheel', girar); removeEventListener('keydown', tecla)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setGrandes((g) => {
      const perto = [atual - 2, atual - 1, atual, atual + 1, atual + 2].filter((n) => n >= 1 && n <= TOTAL_CARTAS)
      return perto.every((n) => g.has(n)) ? g : new Set([...g, ...perto])
    })
  }, [atual])

  const c = carta(atual)
  return (
    <section className="roda" data-cor="carta" data-id={atual}>
      <h1 className="so-leitor">Cartas</h1>
      <Gigante key={atual} texto={c.nomeCurto} className="roda-nome" altura={0.26} />
      <div className="roda-halo"><Gravura nome="raios" /></div>
      <div className="roda-palco" ref={palco}>
        {CARTAS.map((x) => (
          <div key={x.id} className="roda-carta" inert={Math.abs(x.id - atual) > 1}>
            <CartaVisual id={x.id} tamanho={grandes.has(x.id) ? 'g' : 'p'}
              onClick={() => {
                if (mexeu.current) return
                if (x.id === atual) void abrirCarta(x.id, palco.current!.children[x.id - 1] as HTMLElement)
                else para(x.id - 1)
              }} />
          </div>
        ))}
      </div>
      <div className="roda-pe">
        <div className="roda-conta">
          <span className="roda-numero" aria-hidden="true"><span key={atual}>{String(atual).padStart(2, '0')}</span></span>
          <p key={atual} className="roda-palavras" aria-live="polite">{c.palavrasChave.slice(0, 3).join(', ')}</p>
        </div>
        <input className="roda-regua" type="range" style={{ '--fase': (atual - 1) / (TOTAL_CARTAS - 1) } as React.CSSProperties} min={1} max={TOTAL_CARTAS} value={atual} aria-label="Percorrer as cartas" aria-valuetext={c.nome}
          onChange={(e) => para(Number(e.target.value) - 1)} />
        <div className="v2-acoes roda-acoes">
          <BotaoRola onClick={() => void abrirCarta(atual, palco.current!.children[atual - 1] as HTMLElement)}>Abrir a carta</BotaoRola>
          <BotaoRola contorno onClick={aoVerGrade}>Ver todas</BotaoRola>
          <BotaoRola contorno onClick={() => ir('treino')}>Treinar</BotaoRola>
        </div>
      </div>
    </section>
  )
}

/* Grade: busca, filtros e todas as cartas de uma vez ------------------------ */

type Filtro = 'todas' | 'estudar' | 'favoritas' | Carta['polaridade']
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'todas', nome: 'Todas' }, { id: 'estudar', nome: 'A estudar' }, { id: 'favoritas', nome: 'Favoritas' },
  { id: 'positiva', nome: 'Positivas' }, { id: 'neutra', nome: 'Neutras' }, { id: 'desafiadora', nome: 'Desafiadoras' },
]

function Grade({ aoVerRoda }: { aoVerRoda: () => void }) {
  const progresso = useEstado((e) => e.progresso)
  const [texto, setTexto] = useState(lembra.texto)
  const [filtro, setFiltro] = useState<Filtro>(lembra.filtro)
  const busca = useDeferredValue(texto)
  useLayoutEffect(() => {
    const y = lembra.y
    scrollTo(0, y)
    const q = requestAnimationFrame(() => scrollTo(0, y))
    return () => cancelAnimationFrame(q)
  }, [])
  const cartas = useMemo(() => buscar(busca).filter((c) => {
    const p = progresso[c.id] ?? PROGRESSO_VAZIO
    if (filtro === 'todas') return true
    if (filtro === 'estudar') return !p.estudada
    if (filtro === 'favoritas') return p.favorita
    return c.polaridade === filtro
  }), [busca, filtro, progresso])
  const estudadas = CARTAS.filter((c) => progresso[c.id]?.estudada).length

  return (
    <section className="grade2" data-cor="base">
      <Gigante como="h1" texto="Cartas" />
      <div className="grade2-linha">
        <p><strong>{estudadas}</strong> de 36 estudadas</p>
        <BotaoRola className="grade2-treinar" onClick={() => ir('treino')}>Treinar</BotaoRola>
        <button type="button" className="v2-link" onClick={aoVerRoda}>Ver em roda</button>
      </div>
      <form className="campo-busca" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
        <Icone nome="busca" tamanho={21} />
        <input className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
          placeholder="Nome ou assunto" aria-label="Buscar carta" value={texto} onChange={(e) => { setTexto(e.target.value); lembra.texto = e.target.value }} />
      </form>
      <div className="fila-rolavel" role="group" aria-label="Filtrar cartas">
        {FILTROS.map((f) => <Chip key={f.id} ativo={f.id === filtro} onClick={() => { setFiltro(f.id); lembra.filtro = f.id }}>{f.nome}</Chip>)}
      </div>
      <p className="so-leitor" role="status">{cartas.length} cartas</p>
      {cartas.length
        ? <ul className="grade2-cartas">{cartas.map((c, i) => <Item key={c.id} id={c.id} coluna={i % 2} estudada={!!progresso[c.id]?.estudada} favorita={!!progresso[c.id]?.favorita} />)}</ul>
        : <p className="texto-grande">Nenhuma carta aqui. Mude o filtro ou a busca.</p>}
    </section>
  )
}

/** Chega de costas e vira quando entra na tela. */
function Item({ id, coluna, estudada, favorita }: { id: number; coluna: number; estudada: boolean; favorita: boolean }) {
  const [ref, chegou] = useChegou<HTMLLIElement>('0px 0px -8% 0px')
  const [virada, setVirada] = useState(!calmo())
  useEffect(() => {
    if (!chegou) return
    const t = setTimeout(() => setVirada(false), 90 + coluna * 130)
    return () => clearTimeout(t)
  }, [chegou, coluna])
  const c = carta(id)
  return (
    <li ref={ref} className="grade2-item" data-chegou={chegou || undefined} style={{ '--atraso': `${coluna * 110}ms` } as React.CSSProperties}>
      <CartaVisual id={id} virada={virada} rotulo={[`${id}, ${c.nome}`, estudada && 'estudada', favorita && 'favorita'].filter(Boolean).join(', ')}
        onClick={() => { lembra.y = scrollY; lembra.carta = id; void abrirCarta(id, ref.current) }} />
      {(estudada || favorita) && (
        <span className="grade2-marcas" aria-hidden="true">{favorita && <Icone nome="estrelaCheia" tamanho={17} />}{estudada && <Icone nome="certo" tamanho={17} />}</span>
      )}
    </li>
  )
}
