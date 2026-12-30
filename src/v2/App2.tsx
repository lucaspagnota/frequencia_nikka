import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { pintarBarras } from '../lib/aparelho'
import { useEstado } from '../lib/estado'
import { useRota } from '../lib/rota'
import { Ajustes } from '../screens/Ajustes'
import { useChegada } from '../screens/chegada'
import { Caderno } from '../screens/Caderno'
import { Combinar } from '../screens/Combinar'
import { Diario } from '../screens/Diario'
import { Registro } from '../screens/Registro'
import { Tirar } from '../screens/Tirar'
import { Treino } from '../screens/Treino'
import { useVoltarFecha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import { Cartas2 } from './Cartas2'
import { Ficha2 } from './Ficha2'
import { Hoje2 } from './Hoje2'
import { calmo, campoDe } from './movimento'
import { Ceu } from './Ceu'
import { Gravura, SolGravado } from './gravuras'
import { CortinaVisual, irDireto, nomeDaRota, useRotaComCortina, type Cortina } from './transicao'
import './v2.css'

function Tela2({ rota }: { rota: string }) {
  const [area, ...resto] = rota.split('-')
  switch (area) {
    case 'carta': return <Ficha2 id={Number(resto[0])} />
    case 'treino': return <Treino />
    case 'ajustes': return <Ajustes />
    case 'combinar': return <Combinar inicial={resto.map(Number)} />
    case 'tirar': return <Tirar />
    case 'diario': return <Diario />
    case 'registro': return <Registro id={resto.join('-')} />
    case 'caderno': return <Caderno parte={resto[0]} />
    case 'hoje': return <Hoje2 />
    default: return <Cartas2 />
  }
}

/** O fundo é um só e muda de cor conforme a seção que está no meio da tela: <section data-cor="carta" data-id="9">. */
function useCampo(vista: string, paleta: string) {
  useLayoutEffect(() => {
    const raiz = document.documentElement
    let q = 0
    let pintada = ''
    const conferir = () => {
      q = 0
      const secoes = [...document.querySelectorAll<HTMLElement>('#conteudo [data-cor]')]
      const s = secoes.findLast((x) => x.getBoundingClientRect().top < innerHeight * 0.55) ?? secoes[0]
      const cor = s?.dataset.cor ?? 'base'
      if (cor === 'carta' && s?.dataset.id) raiz.style.setProperty('--campo', campoDe(Number(s.dataset.id)))
      if (raiz.dataset.campo !== cor) raiz.dataset.campo = cor
      const barra = getComputedStyle(raiz).getPropertyValue(cor === 'carta' ? '--campo' : '--fundo').trim()
      if (barra !== pintada) { pintada = barra; pintarBarras(barra) }
    }
    const pedir = () => { q ||= requestAnimationFrame(conferir) }
    conferir()
    // a seção muda de cor sem rolagem (carta virada, outra carta na roda)
    const olho = new MutationObserver(pedir)
    olho.observe(document.getElementById('conteudo')!, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-cor', 'data-id'] })
    addEventListener('scroll', pedir, { passive: true })
    return () => { cancelAnimationFrame(q); olho.disconnect(); removeEventListener('scroll', pedir) }
  }, [vista, paleta])
  useEffect(() => () => { delete document.documentElement.dataset.campo }, [])
}

export function App2() {
  const rota = useRota()
  const cortina = useRef<Cortina>(null)
  const vista = useRotaComCortina(rota, cortina)
  const paleta = useEstado((e) => e.ajustes.paleta)
  const [menu, setMenu] = useState(false)
  useChegada(vista)
  useCampo(vista, paleta)
  return (
    <div className="v2">
      <div className="v2-fundo" />
      <Gravura nome="lua" className="v2-lua" />
      <Ceu />
      <header className="v2-topo">
        <a className="v2-marca" href="#cartas" aria-label="Frequência Nikka, início"><span>Frequência</span><strong>Nikka</strong></a>
        <a className="botao-icone v2-ajustes" href="#ajustes" aria-label="Ajustes" aria-current={vista === 'ajustes' ? 'page' : undefined}><Icone nome="ajustes" tamanho={24} /></a>
      </header>
      <main id="conteudo" key={vista.startsWith('combinar') ? 'combinar' : vista} className="v2-conteudo" data-area={vista.split('-')[0]}><Tela2 rota={vista} /></main>
      <button type="button" className="v2-doca" aria-expanded={menu} aria-haspopup="dialog" onClick={() => setMenu(true)}>
        <span className="v2-doca-nome"><span key={nomeDaRota(vista)}>{nomeDaRota(vista)}</span></span>
        <span className="v2-riscos" aria-hidden="true"><i /><i /></span>
        <span className="so-leitor">Abrir o menu</span>
      </button>
      <Menu aberto={menu} aoFechar={() => setMenu(false)} vista={vista} />
      <CortinaVisual ref={cortina} />
      <Abertura />
    </div>
  )
}

const ITENS = [
  { rota: 'cartas', nome: 'Cartas' }, { rota: 'caderno', nome: 'Caderno' }, { rota: 'combinar', nome: 'Combinar' }, { rota: 'tirar', nome: 'Tirar' },
  { rota: 'treino', nome: 'Treinar' }, { rota: 'diario', nome: 'Diário' }, { rota: 'hoje', nome: 'Hoje' },
]

function Menu({ aberto, aoFechar, vista }: { aberto: boolean; aoFechar: () => void; vista: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useVoltarFecha(aberto, aoFechar)
  useEffect(() => {
    const d = ref.current!
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])
  const ir = (rota: string) => { irDireto(rota); aoFechar() }
  const area = vista.split('-')[0]
  const link = (rota: string, nome: string, i: number) => (
    <a key={rota} href={`#${rota}`} style={{ '--i': i } as React.CSSProperties} aria-current={area === rota ? 'page' : undefined}
      onClick={(e) => { e.preventDefault(); ir(rota) }}>
      <span className="menu-janela"><span data-texto={nome}>{nome}</span></span>
    </a>
  )
  return (
    <dialog ref={ref} className="menu" aria-label="Menu" onCancel={(e) => { e.preventDefault(); aoFechar() }} onClose={() => { if (aberto) aoFechar() }}>
      <SolGravado className="menu-sol" />
      <Gravura nome="lirio" className="menu-lirio" />
      <nav className="menu-grandes">{ITENS.map((x, i) => link(x.rota, x.nome, i))}</nav>
      <nav className="menu-pequenos" aria-label="Mais">{link('ajustes', 'Ajustes e cores', 7)}</nav>
      <button type="button" className="v2-doca menu-fechar" onClick={aoFechar}>
        <span className="v2-doca-nome"><span>Fechar</span></span>
        <span className="v2-riscos" data-x aria-hidden="true"><i /><i /></span>
      </button>
    </dialog>
  )
}

/** Vinheta curta, uma vez por sessão; um toque pula. */
function Abertura() {
  const [fase, setFase] = useState<'mostra' | 'sai' | 'fim'>(() => {
    try {
      if (calmo() || sessionStorage.getItem('nikka-abertura')) return 'fim'
      sessionStorage.setItem('nikka-abertura', '1')
      return 'mostra'
    } catch { return 'fim' }
  })
  useEffect(() => {
    if (fase === 'fim') return
    const t = setTimeout(() => setFase(fase === 'mostra' ? 'sai' : 'fim'), fase === 'mostra' ? 1500 : 800)
    return () => clearTimeout(t)
  }, [fase])
  if (fase === 'fim') return null
  return (
    <div className="abertura" data-fase={fase} aria-hidden="true" onPointerDown={() => setFase('sai')}>
      <SolGravado className="abertura-sol" />
      <span className="abertura-nome">{[...'NIKKA'].map((c, i) => <span key={i} style={{ '--i': i } as React.CSSProperties}>{c}</span>)}</span>
      <Gravura nome="ornamento" className="abertura-ornamento" />
    </div>
  )
}
