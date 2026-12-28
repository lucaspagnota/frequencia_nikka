import { useEffect, useRef, useState } from 'react'
import type { ProgressoCarta } from '../types'
import { arte, carta, CARTAS } from '../lib/cartas'
import { acoes, lerEstado } from '../lib/estado'
import { gerarPergunta, pesoDaCarta, type ModoQuiz, type Pergunta } from '../lib/quiz'
import { ir, voltar } from '../lib/rota'
import { Botao } from '../ui/Botao'
import { CartaVisual, Verso } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { Ramo, Sol } from '../ui/Motivos'
import { Progresso } from '../ui/Progresso'
import { useFocoNoTitulo, useNoTopo } from './comum'
import './Treino.css'

const TOTAL = 10
type Modo = 'misto' | ModoQuiz | 'memoria'
interface Resultado { cartas: number[]; acertou: boolean }
interface Sessao { modo: Modo; resultados: Resultado[] }

/** Resumo deixado para olhar uma carta; volta quando a pessoa volta. */
let resumoAberto: Sessao | null = null

/* A sessão empilha uma entrada com o mesmo endereço, marcada em history.state.treino:
   o voltar do Android tira a entrada e leva à escolha do treino, igual ao X. */
const marcada = () => Boolean((history.state as { treino?: boolean } | null)?.treino)

export function Treino() {
  const [sessao, setSessao] = useState<Sessao | null>(resumoAberto)
  const [rodada, setRodada] = useState(0)
  useEffect(() => { resumoAberto = null }, [])
  useFocoNoTitulo(sessao && rodada)

  const emSessao = useRef(!!sessao)
  useEffect(() => { emSessao.current = !!sessao }, [sessao])
  useEffect(() => {
    const conferir = () => {
      if (!marcada()) setSessao(null)
      // entrada de uma sessão que já não existe (página recarregada, avançar): não gasta um "voltar" à toa
      else if (!emSessao.current) history.back()
    }
    // adiado: o ciclo duplo do StrictMode não volta duas vezes
    const t = setTimeout(() => { if (marcada()) conferir() })
    addEventListener('popstate', conferir)
    return () => { clearTimeout(t); removeEventListener('popstate', conferir) }
  }, [])

  const sair = () => { if (marcada()) history.back(); else setSessao(null) }
  const comecar = (modo: Modo) => {
    if (!marcada()) history.pushState({ ...(history.state as object | null), treino: true }, '')
    setSessao({ modo, resultados: [] }); setRodada((n) => n + 1)
  }
  const responder = (r: Resultado) => {
    acoes.responderQuiz(r.cartas, r.acertou)
    setSessao((s) => s && { ...s, resultados: [...s.resultados, r] })
  }

  if (!sessao) return <Entrada comecar={comecar} />
  return sessao.modo === 'memoria'
    ? <Memoria key={rodada} sessao={sessao} responder={responder} sair={sair} comecar={comecar} />
    : <Quiz key={rodada} sessao={sessao} responder={responder} sair={sair} comecar={comecar} />
}

interface Props { sessao: Sessao; responder: (r: Resultado) => void; sair: () => void; comecar: (m: Modo) => void }

/* Entrada --------------------------------------------------------------- */
const FOCOS: { modo: Modo; nome: string }[] = [
  { modo: 'carta', nome: 'Da carta ao significado' },
  { modo: 'significado', nome: 'Do significado à carta' },
  { modo: 'combinacao', nome: 'Só combinações' },
]

function Entrada({ comecar }: { comecar: (m: Modo) => void }) {
  useNoTopo()
  const [vitrine] = useState(() => sorteioComPeso(lerEstado().progresso, 3))
  return (
    <div className="treino">
      <Barra aoFechar={voltar} rotulo="Sair do treino" />
      <div className="treino-entrada">
        <header>
          <h1 className="titulo-1">Treino</h1>
          <p className="texto-grande">São {TOTAL} por vez. As cartas que você erra voltam mais.</p>
        </header>
        <button type="button" className="treino-opcao treino-opcao-quiz" onClick={() => comecar('misto')}>
          <span className="treino-leque" aria-hidden="true">{vitrine.map((id) => <CartaVisual key={id} id={id} />)}</span>
          <span className="treino-opcao-texto">
            <span className="titulo-2">Responder perguntas</span>
            <span>Quatro alternativas, com a explicação na hora.</span>
          </span>
        </button>
        <button type="button" className="treino-opcao treino-opcao-memoria" onClick={() => comecar('memoria')}>
          <span className="treino-par" aria-hidden="true"><Verso /><CartaVisual id={vitrine[1]} /></span>
          <span className="treino-opcao-texto">
            <span className="titulo-2">Virar cartões</span>
            <span>Veja a carta, tente lembrar e vire para conferir.</span>
          </span>
        </button>
        <section className="treino-focos">
          <h2 className="titulo-3">Perguntas de um tipo só</h2>
          <div>
            {FOCOS.map((f) => <Botao key={f.modo} variante="suave" onClick={() => comecar(f.modo)}>{f.nome}</Botao>)}
          </div>
        </section>
      </div>
    </div>
  )
}

function Barra({ aoFechar, rotulo, feitas, numero }: { aoFechar: () => void; rotulo: string; feitas?: number; numero?: number }) {
  return (
    <div className="treino-barra">
      <button type="button" className="botao-icone" aria-label={rotulo} onClick={aoFechar}><Icone nome={feitas === undefined ? 'voltar' : 'fechar'} /></button>
      {feitas !== undefined && (
        <>
          <Progresso valor={feitas} total={TOTAL} unidade="respondidas" />
          <span className="numeros texto-suave">{numero} de {TOTAL}</span>
        </>
      )}
    </div>
  )
}

/** Cartas distintas; quem tem mais erros tem mais chance (Efraimidis e Spirakis). */
function sorteioComPeso(progresso: Record<number, ProgressoCarta>, n: number): number[] {
  const acaso = crypto.getRandomValues(new Uint32Array(CARTAS.length))
  return CARTAS.map((c, i) => ({ id: c.id, chave: ((acaso[i] + 1) / 2 ** 32) ** (1 / pesoDaCarta(progresso[c.id])) }))
    .sort((a, b) => b.chave - a.chave).slice(0, n).map((x) => x.id)
}

/* Perguntas ------------------------------------------------------------- */
function novaPergunta(modo: Modo, feitas: Set<string>): Pergunta {
  let p!: Pergunta
  for (let i = 0; i < 25; i++) {
    p = gerarPergunta(lerEstado().progresso, modo === 'misto' || modo === 'memoria' ? undefined : modo)
    if (!feitas.has(`${p.modo}-${p.certa}`)) break
  }
  feitas.add(`${p.modo}-${p.certa}`)
  return p
}

function Quiz({ sessao, responder, sair, comecar }: Props) {
  const vistas = useRef(new Set<string>())
  const [pergunta, setPergunta] = useState(() => novaPergunta(sessao.modo, vistas.current))
  const [escolha, setEscolha] = useState<number | null>(null)
  const [fim, setFim] = useState(sessao.resultados.length >= TOTAL)
  const retorno = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const n = sessao.resultados.length
  useNoTopo(fim ? 'fim' : pergunta)
  useFocoNoTitulo(fim)

  useEffect(() => {
    if (escolha === null) return
    const caixa = retorno.current!
    caixa.focus({ preventScroll: true })
    // a explicação vem depois das alternativas: sobe até caber, sem tirar a certa da vista
    const t = setTimeout(() => {
      const certa = document.querySelector('[data-situacao="certa"]')?.getBoundingClientRect().top ?? 0
      const passo = Math.min(caixa.getBoundingClientRect().bottom - innerHeight, certa - 12)
      if (passo > 1) scrollBy({ top: passo, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, 380) // a carta encolhe em 360 ms
    return () => clearTimeout(t)
  }, [escolha])

  if (fim) return <Resumo sessao={sessao} sair={sair} comecar={comecar} />

  const respondida = escolha !== null
  const acertou = escolha === pergunta.certa
  const escolher = (id: number) => {
    if (respondida) return
    setEscolha(id)
    responder({ cartas: pergunta.cartas, acertou: id === pergunta.certa })
  }
  const seguir = () => {
    if (n >= TOTAL) { setFim(true); return }
    setEscolha(null)
    setPergunta(novaPergunta(sessao.modo, vistas.current))
    requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true }))
  }
  const situacao = (id: number) => (!respondida ? undefined : id === pergunta.certa ? 'certa' : id === escolha ? 'errada' : 'fora')
  const certa = pergunta.opcoes.find((o) => o.id === pergunta.certa)!
  const porCarta = pergunta.modo === 'significado'

  return (
    <div className="treino" data-respondida={respondida || undefined}>
      <Barra aoFechar={sair} rotulo="Encerrar este treino" feitas={n} numero={respondida ? n : n + 1} />
      <div className="treino-pergunta" data-modo={pergunta.modo} key={`${pergunta.modo}-${pergunta.certa}-${vistas.current.size}`}>
        {!porCarta && (
          <div className="treino-mesa">
            {pergunta.cartas.map((id) => <CartaVisual key={id} id={id} tamanho="g" />)}
          </div>
        )}
        <div className="treino-lado">
          <h1 ref={titulo} tabIndex={-1} className="treino-enunciado">{pergunta.enunciado}</h1>
          <div className={porCarta ? 'treino-cartas' : 'treino-opcoes'} role="group" aria-label="Alternativas">
            {pergunta.opcoes.map((o) => {
              const s = situacao(o.id)
              const fala = s === 'certa' ? ', resposta certa' : s === 'errada' ? ', sua resposta' : ''
              return porCarta ? (
                <div key={o.id} className="treino-alternativa" data-situacao={s}>
                  <CartaVisual id={o.id} onClick={() => escolher(o.id)} rotulo={`${o.texto}${fala}`} />
                  <Selo situacao={s} />
                </div>
              ) : (
                <button key={o.id} type="button" className="treino-alternativa" data-situacao={s} aria-disabled={respondida} aria-label={`${o.texto}${fala}`} onClick={() => escolher(o.id)}>
                  <span>{o.texto}</span><Selo situacao={s} />
                </button>
              )
            })}
          </div>
        </div>
      </div>
      {respondida && (
        <div className="treino-retorno" ref={retorno} tabIndex={-1} role="status" data-acertou={acertou || undefined}>
          <div>
            <h2 className="titulo-2">{acertou ? 'Isso mesmo' : porCarta ? `A resposta é ${certa.texto}` : 'Ainda não'}</h2>
            <p>{pergunta.explicacao}</p>
          </div>
          <Botao onClick={seguir}>{n >= TOTAL ? 'Ver o resumo' : 'Próxima pergunta'}</Botao>
        </div>
      )}
    </div>
  )
}

function Selo({ situacao }: { situacao?: string }) {
  if (situacao !== 'certa' && situacao !== 'errada') return null
  return <span className="treino-selo"><Icone nome={situacao === 'certa' ? 'certo' : 'errado'} tamanho={22} /></span>
}

/* Cartões --------------------------------------------------------------- */
function Memoria({ sessao, responder, sair, comecar }: Props) {
  const [baralho] = useState(() => sorteioComPeso(lerEstado().progresso, TOTAL))
  const n = sessao.resultados.length
  const [verso, setVerso] = useState(false)
  const cartao = useRef<HTMLButtonElement>(null)
  useNoTopo(n >= TOTAL)
  useFocoNoTitulo(n >= TOTAL)
  useEffect(() => { if (n + 1 < TOTAL) new Image().src = arte(baralho[n + 1], 'g') }, [n, baralho])

  if (n >= TOTAL) return <Resumo sessao={sessao} sair={sair} comecar={comecar} />
  const c = carta(baralho[n])
  const responderEssa = (acertou: boolean) => {
    responder({ cartas: [c.id], acertou })
    setVerso(false)
    requestAnimationFrame(() => cartao.current?.focus({ preventScroll: true }))
  }
  return (
    <div className="treino">
      <Barra aoFechar={sair} rotulo="Encerrar este treino" feitas={n} numero={n + 1} />
      <h1 className="so-leitor">Virar cartões</h1>
      <div className="treino-memoria" key={c.id}>
        <button ref={cartao} type="button" className="cartao" data-verso={verso || undefined} onClick={() => setVerso(!verso)}
          aria-label={verso ? `${c.nome}: ${c.palavrasChave.join(', ')}. ${c.essencia} Virar de volta` : `${c.nome}. Virar para ver o significado`}>
          <span className="cartao-giro">
            <span className="cartao-face"><CartaVisual id={c.id} tamanho="g" /></span>
            <span className="cartao-face cartao-tras">
              <span className="cartao-nome">{c.nome}</span>
              <span className="cartao-palavras">{c.palavrasChave.map((p) => <span key={p}>{p}</span>)}</span>
              <span className="cartao-essencia">{c.essencia}</span>
            </span>
          </span>
        </button>
        <div className="treino-memoria-acoes">
          {verso ? (
            <>
              <p>Você lembrava?</p>
              <Botao variante="suave" onClick={() => responderEssa(false)}>Ainda não</Botao>
              <Botao icone="certo" onClick={() => responderEssa(true)}>Lembrava</Botao>
            </>
          ) : (
            <>
              <p>O que essa carta significa?</p>
              <Botao icone="virar" onClick={() => setVerso(true)}>Virar o cartão</Botao>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* Resumo ---------------------------------------------------------------- */
function Resumo({ sessao, sair, comecar }: Omit<Props, 'responder'>) {
  useNoTopo()
  const acertos = sessao.resultados.filter((r) => r.acertou).length
  const erradas = [...new Set(sessao.resultados.filter((r) => !r.acertou).flatMap((r) => r.cartas))]
  const mensagem = acertos === TOTAL ? 'Todas certas. Essas cartas já são suas.'
    : acertos >= 7 ? 'Muito bem. Falta pouco para firmar todas.'
    : acertos >= 4 ? 'Você está no caminho. Reveja as que escaparam.'
    : 'Todo começo é assim. Reveja estas com calma e tente outra vez.'
  return (
    <div className="treino">
      <Barra aoFechar={sair} rotulo="Voltar ao começo do treino" />
      <div className="treino-resumo">
        <div className="treino-placar">
          <Sol tamanho={230} cor="var(--superficie)" />
          <h1><span className="treino-nota">{acertos}</span><span>de {TOTAL}</span></h1>
        </div>
        <p className="texto-grande">{mensagem}</p>
        {erradas.length > 0 ? (
          <section>
            <h2 className="titulo-2">{erradas.length === 1 ? 'Carta para rever' : 'Cartas para rever'}</h2>
            <ul className="treino-erradas">
              {erradas.map((id) => (
                <li key={id}><CartaVisual id={id} onClick={() => { resumoAberto = sessao; ir(`carta-${id}`) }} /></li>
              ))}
            </ul>
          </section>
        ) : <Ramo largura={220} />}
        <div className="treino-resumo-acoes">
          <Botao icone="treino" onClick={() => comecar(sessao.modo)}>Treinar mais {TOTAL}</Botao>
          <Botao variante="texto" onClick={sair}>Mudar o tipo de treino</Botao>
        </div>
      </div>
    </div>
  )
}
