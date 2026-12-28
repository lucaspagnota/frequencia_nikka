import { useEffect, useRef, useState } from 'react'
import type { RegistroDia } from '../types'
import { arte, carta } from '../lib/cartas'
import { acoes, hoje, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { sortear } from '../lib/sorteio'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Folha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import { FolhaDesenho, PetalasFlor } from '../ui/Motivos'
import { Instalar } from '../ui/Instalar'
import { SeletorCarta } from '../ui/SeletorCarta'
import { CampoSalvo } from './CampoSalvo'
import { useNoTopo } from './comum'
import './Hoje.css'

const GIRO = 720

/** Data local, atualizada quando o app volta à frente em outro dia. */
function useDia(): string {
  const [dia, setDia] = useState(() => hoje())
  useEffect(() => {
    const conferir = () => setDia(hoje())
    document.addEventListener('visibilitychange', conferir)
    const t = setInterval(conferir, 60_000)
    return () => { document.removeEventListener('visibilitychange', conferir); clearInterval(t) }
  }, [])
  return dia
}

function dataPorExtenso(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number)
  const texto = new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return texto[0].toUpperCase() + texto.slice(1)
}

/** Fechar a folha volta uma entrada no histórico e o navegador repõe a rolagem antiga; só depois dá para subir até a carta. */
function depoisDaFolha(f: () => void) {
  setTimeout(() => { scrollTo(0, 0); f() }, 160)
}

/** Espera a arte, mas não mais que um instante: sem ela a carta mostra a versão provisória. */
function arteChegar(id: number): Promise<unknown> {
  const img = new Image()
  img.src = arte(id, 'g')
  return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))])
}

export function Hoje() {
  const dia = useDia()
  return <DiaDeHoje key={dia} dia={dia} />
}

function DiaDeHoje({ dia }: { dia: string }) {
  useNoTopo()
  const registro = useEstado((e) => e.diario.find((r): r is RegistroDia => r.tipo === 'dia' && r.data === dia))
  // a carta na mesa: a do dia ou, antes de virar, uma já sorteada esperando debaixo do verso
  const [naMesa, setNaMesa] = useState(() => registro?.carta ?? sortear(1)[0])
  const [fechada, setFechada] = useState(!registro)
  const [recem, setRecem] = useState(false)
  const [escolhendo, setEscolhendo] = useState(false)
  const [trocando, setTrocando] = useState(false)
  const ocupado = useRef(false)
  const virouEm = useRef(-GIRO)
  const palco = useRef<HTMLDivElement>(null)
  const vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  // mudança vinda de fora (desfazer, outra aba, cópia importada)
  const salva = registro?.carta
  useEffect(() => {
    if (ocupado.current) return
    if (salva === undefined) setFechada(true)
    else { setNaMesa(salva); setFechada(false) }
  }, [salva])

  const virar = async (id: number) => {
    if (ocupado.current) return
    ocupado.current = true
    const jaAberta = !fechada
    const antes = registro
    acoes.salvarDia(id, antes?.reflexao, dia)
    setRecem(true)
    // o botão do convite some ao virar: o foco segue na carta
    if (document.activeElement?.closest('.hoje-convite')) palco.current?.querySelector('button')?.focus({ preventScroll: true })
    if (jaAberta) {
      setFechada(true)
      await Promise.all([arteChegar(id), new Promise((r) => setTimeout(r, GIRO))])
    }
    if (!vivo.current) return
    setNaMesa(id)
    if (!jaAberta) await arteChegar(id)
    if (!vivo.current) return
    // um quadro com a carta nova ainda fechada, para o giro não mostrar a anterior
    requestAnimationFrame(() => { setFechada(false); virouEm.current = performance.now(); ocupado.current = false })
    if (antes) {
      avisar(`Sua carta de hoje agora é ${carta(id).nome}.`, {
        desfazer: () => { acoes.atualizarDia(antes.id, { carta: antes.carta }) },
      })
    }
  }

  const tocar = () => {
    if (fechada) void virar(naMesa)
    // o segundo toque de um toque duplo chega com a carta ainda girando
    else if (!ocupado.current && performance.now() - virouEm.current > GIRO) ir(`carta-${naMesa}`)
  }

  const c = carta(naMesa)
  const aberta = !fechada

  return (
    <div className="pagina hoje" data-aberta={aberta || undefined} data-recem={recem || undefined}>
      <header className="hoje-cabeca">
        <p className="texto-suave">{dataPorExtenso(dia)}</p>
        <h1 className="titulo-1">Sua carta de hoje</h1>
      </header>

      <div className="hoje-palco">
        <Jardim />
        <div className="hoje-carta" ref={palco}>
          <CartaVisual id={naMesa} tamanho="g" virada={fechada}
            rotulo={aberta ? `${c.id}, ${c.nome}. Abrir a ficha` : 'Virar a carta do dia'}
            onClick={tocar} />
        </div>
      </div>

      {registro ? (
        <div className="hoje-texto" key={naMesa}>
          <h2 className="hoje-tema">{c.dia.tema}</h2>
          <p className="texto-grande hoje-observar">{c.dia.observar}</p>

          <section className="hoje-conselho">
            <h3 className="titulo-3">Conselho</h3>
            <p>{c.dia.conselho}</p>
          </section>

          <section className="hoje-horas">
            <Icone nome="tempo" tamanho={26} />
            <div>
              <h3 className="titulo-3">Próximas 24 horas</h3>
              <p>{c.dia.proximas24h}</p>
            </div>
          </section>

          <section className="hoje-reflexao">
            <CampoSalvo valor={registro.reflexao} placeholder="Escreva o que vier"
              rotulo={<span className="hoje-pergunta">{c.dia.pergunta}</span>}
              aoSalvar={(reflexao) => acoes.atualizarDia(registro.id, { reflexao })} />
          </section>

          <div className="hoje-acoes">
            <Botao icone="cartas" onClick={() => ir(`carta-${naMesa}`)}>Estudar {c.nome}</Botao>
            <Botao variante="texto" icone="trocar" onClick={() => setTrocando(true)}>Trocar a carta de hoje</Botao>
          </div>
        </div>
      ) : (
        <div className="hoje-convite">
          <p className="texto-grande">Respire, pense no seu dia e toque na carta.</p>
          <div className="hoje-acoes">
            <Botao icone="virar" onClick={() => void virar(naMesa)}>Virar a carta</Botao>
            <Botao variante="texto" onClick={() => setEscolhendo(true)}>Escolher a que saiu na mesa</Botao>
          </div>
        </div>
      )}

      <Instalar />

      <SeletorCarta aberta={escolhendo} aoFechar={() => setEscolhendo(false)} titulo="Qual carta saiu na mesa?"
        ocupadas={registro ? [registro.carta] : undefined}
        aoEscolher={(id) => { setEscolhendo(false); depoisDaFolha(() => void virar(id)) }} />

      <Folha aberta={trocando} aoFechar={() => setTrocando(false)} titulo="Trocar a carta de hoje?">
        <div className="pilha">
          <p>Outra carta entra no lugar de {c.nome} no seu diário. O que você escreveu continua guardado.</p>
          <div className="pilha hoje-troca">
            <Botao largo icone="embaralhar" onClick={() => {
              setTrocando(false)
              depoisDaFolha(() => void virar(sortear(2).find((id) => id !== naMesa)!))
            }}>Sortear outra carta</Botao>
            <Botao largo variante="suave" icone="cartas" onClick={() => { setTrocando(false); setEscolhendo(true) }}>Escolher a que saiu na mesa</Botao>
            <Botao largo variante="texto" onClick={() => setTrocando(false)}>Ficar com {c.nome}</Botao>
          </div>
        </div>
      </Folha>
    </div>
  )
}

/** Dois ramos atrás da carta. Fechada, só botões; quando a carta vira, florescem. */
function Jardim() {
  const lado = (
    <>
      <path d="M182 398C120 380 62 322 46 232 38 186 44 138 66 92M60 290C36 278 22 258 18 232M47 214c22-10 36-28 40-52M96 356c-26 2-50-8-66-28" stroke="var(--linha)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {[[128, 378, 150, 1.5], [104, 362, -120, 1.5], [78, 328, 170, 1.4], [70, 316, -62, 1.4], [52, 266, -48, 1.4], [46, 226, 190, 1.3], [44, 182, -30, 1.2], [47, 156, -150, 1.2], [56, 116, -20, 1.1], [30, 262, 200, 1], [74, 200, 20, 1], [52, 350, 130, 1.1]].map(([x, y, g, e], i) => (
        <FolhaDesenho key={i} x={x} y={y} giro={g} escala={e} cor="var(--linha)" />
      ))}
      {[[68, 84, 1.75, 'var(--destaque)'], [17, 222, 1.25, 'var(--apoio)'], [90, 152, 1.05, 'var(--apoio)'], [25, 322, 1.5, 'var(--destaque)']].map(([x, y, e, cor], i) => (
        <g key={i} className="flor-do-dia" style={{ transformOrigin: `${x}px ${y}px`, transitionDelay: `${380 + i * 110}ms` }}>
          <PetalasFlor x={x as number} y={y as number} escala={e as number} cor={cor as string} miolo="var(--superficie)" giro={i * 23} />
        </g>
      ))}
    </>
  )
  return (
    <svg className="hoje-jardim" viewBox="0 0 400 420" aria-hidden="true">
      {lado}
      <g transform="matrix(-1 0 0 1 400 0)">{lado}</g>
    </svg>
  )
}
