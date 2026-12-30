import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { pintarBarras } from '../lib/aparelho'
import { carta, CARTAS, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { temAnotacao } from '../lib/anotacoes'
import { useEstado } from '../lib/estado'
import { ir, useRota } from '../lib/rota'
import { Ajustes } from '../screens/Ajustes'
import { useChegada } from '../screens/chegada'
import { Caderno } from '../screens/Caderno'
import { Combinar } from '../screens/Combinar'
import { Diario } from '../screens/Diario'
import { Registro } from '../screens/Registro'
import { Tirar } from '../screens/Tirar'
import { Treino } from '../screens/Treino'
import { Icone, type NomeIcone } from '../ui/Icone'
import { Instalar } from '../ui/Instalar'
import { TrocaVersao } from '../ui/TrocaVersao'
import { calmo } from '../v2/movimento'
import { Baralho3, medidasAberta, medidasOrbita, type Modo } from './Baralho3'
import { alturaTela, cena, larga, medirSeguro } from './cena'
import { ceu, type PoseLua } from './ceu'
import { Ficha3 } from './Ficha3'
import { Hoje3 } from './Hoje3'
import '../estudo/estudo.css'
import './v3.css'

/** Onde ela estava, para o voltar devolver ao mesmo ponto. */
const lembra = { carta: 1, mapa: false }
const AREAS = ['carta', 'treino', 'ajustes', 'combinar', 'tirar', 'diario', 'registro', 'hoje', 'caderno']

export function App3() {
  const rota = useRota()
  const [area0, ...resto] = rota.split('-')
  const area = AREAS.includes(area0) ? area0 : 'cartas'
  const n = Number(resto[0])
  const aberta = area === 'carta' && ehCartaValida(n)
  const [frente, setFrente] = useState(lembra.carta)
  const [mapa, setMapa] = useState(lembra.mapa)
  const id = aberta ? n : frente
  const modo: Modo = aberta ? 'aberta' : area !== 'cartas' ? 'fora' : mapa ? 'mapa' : 'orbita'
  const paleta = useEstado((e) => e.ajustes.paleta)
  const anotadas = useEstado((e) => CARTAS.filter((c) => temAnotacao(e.progresso[c.id])).length)
  const estrelas = useRef<HTMLCanvasElement>(null)
  const lua = useRef<HTMLCanvasElement>(null)
  useChegada(rota)

  // a carta aberta por último fica à frente na volta
  if (aberta && frente !== n) setFrente(n)
  useEffect(() => { lembra.carta = frente; lembra.mapa = mapa }, [frente, mapa])

  useLayoutEffect(() => { medirSeguro() ; return ceu.ligar(estrelas.current!, lua.current!) }, [])
  useLayoutEffect(() => {
    // antes do App, que só troca a paleta depois de desenhar
    document.documentElement.dataset.paleta = paleta
    ceu.pintar()
    pintarBarras(getComputedStyle(document.documentElement).getPropertyValue('--fundo').trim())
  }, [paleta])
  const antes = useRef(anotadas)
  useEffect(() => {
    if (anotadas > antes.current) ceu.impulso(0.9)
    antes.current = anotadas
    ceu.encher(anotadas / TOTAL_CARTAS)
  }, [anotadas])

  // a letra definitiva chega depois da primeira pintura e muda as medidas do texto
  useEffect(() => {
    const medir = () => dispatchEvent(new Event('resize'))
    document.fonts.addEventListener('loadingdone', medir)
    void document.fonts.ready.then(medir)
    return () => document.fonts.removeEventListener('loadingdone', medir)
  }, [])

  const cena3 = modo === 'fora' ? area : modo
  const nasceu = useRef(false)
  useLayoutEffect(() => {
    const posar = (ja = false) => ceu.lua(poseDaLua(cena3), ja)
    if (!nasceu.current && !calmo()) {
      const p = poseDaLua(cena3)
      ceu.lua({ ...p, y: alturaTela() + p.r * 1.4, alfa: 0 }, true)
    } else ceu.impulso(modo === 'aberta' ? 1 : 0.7)
    nasceu.current = true
    posar()
    const rolou = () => posar(true)
    const mediu = () => { medirSeguro(); posar() }
    const mudou = () => posar()
    const parar = cena.ouvir(mudou)
    if (['orbita', 'mapa', 'aberta', 'hoje'].indexOf(cena3) < 0) addEventListener('scroll', rolou, { passive: true })
    addEventListener('resize', mediu)
    return () => { parar(); removeEventListener('scroll', rolou); removeEventListener('resize', mediu) }
  }, [cena3]) // eslint-disable-line react-hooks/exhaustive-deps

  const mudar = useCallback((x: number) => {
    if (location.hash.startsWith('#carta-')) ir(`carta-${x}`, { substituir: true })
    else setFrente(x)
  }, [])
  const abrir = useCallback((x: number) => { setFrente(x); ir(`carta-${x}`) }, [])

  return (
    <div className="v3" data-modo={modo}>
      <div className="v3-regua" aria-hidden="true" />
      <div className="v3-cena">
        <canvas ref={estrelas} className="v3-estrelas" aria-hidden="true" />
        <canvas ref={lua} className="v3-lua" aria-hidden="true" />
        <Baralho3 modo={modo} id={id} aoMudar={mudar} aoAbrir={abrir} />
      </div>
      <header className="v3-topo">
        <a className="v3-marca" href="#cartas" aria-label="Frequência Nikka, início">Nikka</a>
        <TrocaVersao />
        <a className="botao-icone v3-ajustes" href="#ajustes" aria-label="Ajustes" aria-current={area === 'ajustes' ? 'page' : undefined}><Icone nome="ajustes" /></a>
      </header>
      <main id="conteudo" className="v3-conteudo" data-area={area} key={area === 'registro' || area === 'caderno' ? rota : area}>
        {area === 'cartas' ? <Cartas3 id={frente} mapa={mapa} anotadas={anotadas} aoMapa={setMapa} aoAbrir={abrir} />
          : area === 'carta' ? <Ficha3 id={n} />
          : area === 'hoje' ? <><Hoje3 /></>
          : area === 'combinar' ? <Combinar inicial={resto.map(Number)} />
          : area === 'tirar' ? <Tirar />
          : area === 'diario' ? <Diario />
          : area === 'registro' ? <Registro id={resto.join('-')} />
          : area === 'caderno' ? <Caderno parte={resto[0]} />
          : area === 'treino' ? <Treino />
          : <><Ajustes /><div className="pagina"><Instalar /></div></>}
      </main>
      <Barra area={area} />
    </div>
  )
}

/** A lua é a mesma em todas as telas e viaja entre elas. */
function poseDaLua(cena3: string): PoseLua {
  const W = innerWidth, H = alturaTela()
  const o = medidasOrbita()
  if (cena3 === 'orbita') return { ...o.lua, alfa: 1 }
  if (cena3 === 'mapa') return { x: W / 2, y: H * 0.5, r: Math.max(W * 0.62, H * 0.36), alfa: 0.3 }
  if (cena3 === 'aberta') {
    const a = medidasAberta()
    return { x: a.x + a.h * 0.16, y: a.y - a.h * 0.14 - cena.sobe * a.h * 0.3, r: a.h * 0.5, alfa: 1 }
  }
  if (cena3 === 'hoje') {
    if (!document.querySelector('.h3[data-aberta]')) return { x: W / 2, y: H * 0.47, r: Math.min(W * 0.44, H * 0.24), alfa: 1 }
    return larga() ? { x: (W - 520) / 2 + 60, y: H * 0.42, r: H * 0.32, alfa: 1 } : { x: W / 2 + 30, y: H * 0.29 - cena.sobe * 80, r: Math.min(W * 0.44, H * 0.22), alfa: 1 }
  }
  // nas telas de ler, no canto, e sobe junto com a página
  const r = Math.min(W * 0.2, 130)
  return { x: W - r * 0.4, y: r * 0.24 - scrollY, r, alfa: 0.6 }
}

function Cartas3({ id, mapa, anotadas, aoMapa, aoAbrir }: { id: number; mapa: boolean; anotadas: number; aoMapa: (m: boolean) => void; aoAbrir: (id: number) => void }) {
  const c = carta(id)
  const conta = anotadas === TOTAL_CARTAS ? 'Lua cheia: as 36 anotadas' : `${anotadas} de ${TOTAL_CARTAS} anotadas`
  if (mapa) {
    return (
      <section className="o3-mapa" data-fixa>
        <h1 className="so-leitor">Todas as cartas</h1>
        <div className="o3-mapa-topo">
          <p aria-label={conta}>{anotadas}/{TOTAL_CARTAS} anotadas</p>
          <a className="b3-botao b3-botao-menor" href="#treino">Treinar</a>
          <button type="button" className="b3-botao b3-botao-menor b3-botao-vazio" onClick={() => aoMapa(false)}>Em órbita</button>
        </div>
      </section>
    )
  }
  return (
    <section className="o3" data-fixa>
      <h1 className="so-leitor">Cartas</h1>
      <div className="o3-pe">
        <div className="o3-nome" key={id} aria-live="polite">
          <p className="o3-titulo"><span className="numeros">{id}</span> {c.nomeCurto}</p>
          <p className="o3-palavras">{c.palavrasChave.slice(0, 3).join(', ')}</p>
        </div>
        <div className="o3-acoes">
          <button type="button" className="b3-botao" onClick={() => aoAbrir(id)}>Abrir a carta</button>
          <button type="button" className="b3-botao b3-botao-vazio" onClick={() => aoMapa(true)}>Ver todas</button>
          <a className="b3-botao b3-botao-vazio" href="#treino">Treinar</a>
        </div>
        <p className="o3-conta"><i style={{ '--parte': anotadas / TOTAL_CARTAS } as React.CSSProperties} />{conta}</p>
      </div>
    </section>
  )
}

const ITENS: { rota: string; nome: string; icone: NomeIcone; dentro: string[] }[] = [
  { rota: 'cartas', nome: 'Cartas', icone: 'cartas', dentro: ['carta', 'treino'] },
  { rota: 'caderno', nome: 'Caderno', icone: 'caderno', dentro: [] },
  { rota: 'combinar', nome: 'Combinar', icone: 'combinar', dentro: [] },
  { rota: 'tirar', nome: 'Tirar', icone: 'tirar', dentro: [] },
  { rota: 'diario', nome: 'Diário', icone: 'diario', dentro: ['registro', 'hoje'] },
]

/** Barra em arco: uma lua pequena corre pela curva até a área aberta. */
function Barra({ area }: { area: string }) {
  const i = ITENS.findIndex((x) => x.rota === area || x.dentro.includes(area))
  return (
    <nav className="v3-barra" aria-label="Principal" inert={area === 'carta'} style={{ '--i': i } as React.CSSProperties} data-nenhum={i < 0 || undefined}>
      <span className="v3-barra-lua" aria-hidden="true" />
      {ITENS.map((x, k) => (
        <a key={x.rota} href={`#${x.rota}`} aria-current={k === i ? 'page' : undefined} style={{ '--k': k } as React.CSSProperties}>
          <Icone nome={x.icone} tamanho={24} /><span>{x.nome}</span>
        </a>
      ))}
    </nav>
  )
}
