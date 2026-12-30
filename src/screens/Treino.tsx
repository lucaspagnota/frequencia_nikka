import { useEffect, useRef, useState } from 'react'
import type { ProgressoCarta } from '../types'
import { campoDaCarta, CAMPOS, cheio, temAnotacao } from '../lib/anotacoes'
import { arte, carta, CARTAS } from '../lib/cartas'
import { acoes, lerEstado, useEstado } from '../lib/estado'
import { gerarPergunta, pesoDaCarta, type ModoQuiz, type Pergunta } from '../lib/quiz'
import { gerarPerguntaDela, quantasDela } from '../lib/quizDela'
import { ir, voltar } from '../lib/rota'
import { Botao } from '../ui/Botao'
import { CartaVisual, Verso } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { Ramo, Sol } from '../ui/Motivos'
import { Progresso } from '../ui/Progresso'
import { useFocoNoTitulo, useNoTopo } from './comum'
import './Treino.css'

const TOTAL = 10
type Modo = 'misto' | ModoQuiz | 'memoria'
interface Resultado { cartas: number[]; acertou: boolean }
/** De onde saem as respostas: do que ela escreveu ou dos textos do app. */
type Fonte = 'dela' | 'pronto'
interface Sessao { modo: Modo; fonte: Fonte; total: number; resultados: Resultado[] }

const anotadas = () => { const { progresso } = lerEstado(); return CARTAS.filter((c) => temAnotacao(progresso[c.id])).map((c) => c.id) }
/** Quantas por vez: com poucas anotações, a rodada é mais curta em vez de repetir. */
const totalDe = (modo: Modo, fonte: Fonte) => (fonte === 'pronto' ? TOTAL : Math.min(TOTAL, modo === 'memoria' ? anotadas().length : quantasDela(lerEstado(), modo)))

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
  const comecar = (modo: Modo, fonte: Fonte) => {
    const total = totalDe(modo, fonte)
    if (!total) return
    if (!marcada()) history.pushState({ ...(history.state as object | null), treino: true }, '')
    setSessao({ modo, fonte, total, resultados: [] }); setRodada((n) => n + 1)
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

interface Props { sessao: Sessao; responder: (r: Resultado) => void; sair: () => void; comecar: (m: Modo, f: Fonte) => void }

/* Entrada --------------------------------------------------------------- */
const FOCOS: { modo: Modo; nome: string }[] = [
  { modo: 'carta', nome: 'Da carta ao significado' },
  { modo: 'significado', nome: 'Do significado à carta' },
  { modo: 'combinacao', nome: 'Só combinações' },
]

let fonteGuardada: Fonte = 'dela'

function Entrada({ comecar }: { comecar: (m: Modo, f: Fonte) => void }) {
  useNoTopo()
  const [vitrine] = useState(() => {
    const dela = sorteioComPeso(lerEstado().progresso, 3, anotadas())
    return [...dela, ...sorteioComPeso(lerEstado().progresso, 6).filter((id) => !dela.includes(id))].slice(0, 3)
  })
  const [fonte, setFonte] = useState(fonteGuardada)
  const mudarFonte = (f: Fonte) => { fonteGuardada = f; setFonte(f) }
  const n = useEstado((e) => ({ misto: quantasDela(e, 'misto'), carta: quantasDela(e, 'carta'), significado: quantasDela(e, 'significado'), combinacao: quantasDela(e, 'combinacao'), cartas: CARTAS.filter((c) => temAnotacao(e.progresso[c.id])).length }))
  const dela = fonte === 'dela'
  const focos = FOCOS.filter((f) => !dela || (f.modo !== 'misto' && f.modo !== 'memoria' && n[f.modo] > 0))
  const vazio = dela && !n.misto
  return (
    <div className="treino">
      <Barra aoFechar={voltar} rotulo="Sair do treino" />
      <div className="treino-entrada">
        <header>
          <h1 className="titulo-1">Treino</h1>
          <p className="texto-grande">{dela ? 'As perguntas saem do que você escreveu no caderno.' : `São ${TOTAL} por vez, com os textos do app.`} As cartas que você erra voltam mais.</p>
          <div className="treino-fonte" role="group" aria-label="Treinar com">
            <Chip ativo={dela} onClick={() => mudarFonte('dela')}>Minhas anotações</Chip>
            <Chip ativo={!dela} onClick={() => mudarFonte('pronto')}>Significado pronto</Chip>
          </div>
        </header>
        {vazio ? (
          <div className="treino-vazio">
            <h2 className="titulo-2">Escreva a primeira anotação</h2>
            <p>Uma carta anotada já vira pergunta aqui. Quanto mais você escreve, melhor fica o treino.</p>
            <Botao icone="lapis" onClick={() => ir('caderno-cartas')}>Abrir o caderno</Botao>
          </div>
        ) : <>
        <button type="button" className="treino-opcao treino-opcao-quiz" onClick={() => comecar('misto', fonte)}>
          <span className="treino-leque" aria-hidden="true">{vitrine.map((id) => <CartaVisual key={id} id={id} />)}</span>
          <span className="treino-opcao-texto">
            <span className="titulo-2">Responder perguntas</span>
            <span>{dela ? 'Quatro alternativas, e a sua anotação na hora.' : 'Quatro alternativas, com a explicação na hora.'}</span>
          </span>
        </button>
        <button type="button" className="treino-opcao treino-opcao-memoria" disabled={dela && !n.cartas} onClick={() => comecar('memoria', fonte)}>
          <span className="treino-par" aria-hidden="true"><Verso /><CartaVisual id={vitrine[1]} /></span>
          <span className="treino-opcao-texto">
            <span className="titulo-2">Virar cartões</span>
            <span>{!dela || n.cartas ? 'Veja a carta, tente lembrar e vire para conferir.' : 'Precisa de uma carta anotada no caderno.'}</span>
          </span>
        </button>
        <section className="treino-focos">
          <h2 className="titulo-3">Perguntas de um tipo só</h2>
          <div>
            {focos.map((f) => <Botao key={f.modo} variante="suave" onClick={() => comecar(f.modo, fonte)}>{f.nome}</Botao>)}
          </div>
          {dela && !n.carta && <p className="pequeno texto-suave">Com quatro cartas anotadas no mesmo assunto, entram também as perguntas da carta ao significado.</p>}
        </section>
        </>}
      </div>
    </div>
  )
}

function Barra({ aoFechar, rotulo, feitas, numero, total = TOTAL }: { aoFechar: () => void; rotulo: string; feitas?: number; numero?: number; total?: number }) {
  return (
    <div className="treino-barra">
      <button type="button" className="botao-icone" aria-label={rotulo} onClick={aoFechar}><Icone nome={feitas === undefined ? 'voltar' : 'fechar'} /></button>
      {feitas !== undefined && (
        <>
          <Progresso valor={feitas} total={total} unidade="respondidas" />
          <span className="numeros texto-suave">{numero} de {total}</span>
        </>
      )}
    </div>
  )
}

/** Cartas distintas; quem tem mais erros tem mais chance (Efraimidis e Spirakis). */
function sorteioComPeso(progresso: Record<number, ProgressoCarta>, n: number, entre?: number[]): number[] {
  const acaso = crypto.getRandomValues(new Uint32Array(CARTAS.length))
  return CARTAS.map((c, i) => ({ id: c.id, chave: ((acaso[i] + 1) / 2 ** 32) ** (1 / pesoDaCarta(progresso[c.id])) }))
    .filter((x) => !entre || entre.includes(x.id)).sort((a, b) => b.chave - a.chave).slice(0, n).map((x) => x.id)
}

/* Perguntas ------------------------------------------------------------- */
function novaPergunta(modo: Modo, fonte: Fonte, feitas: Set<string>): Pergunta | null {
  if (fonte === 'dela') {
    const p = gerarPerguntaDela(lerEstado(), modo === 'memoria' ? 'misto' : modo, feitas)
    if (p) feitas.add(p.chave)
    return p
  }
  let p!: Pergunta
  for (let i = 0; i < 25; i++) {
    p = gerarPergunta(lerEstado().progresso, modo === 'misto' || modo === 'memoria' ? undefined : modo)
    if (!feitas.has(p.chave)) break
  }
  feitas.add(p.chave)
  return p
}

function Quiz({ sessao, responder, sair, comecar }: Props) {
  const vistas = useRef(new Set<string>())
  const [pergunta, setPergunta] = useState(() => novaPergunta(sessao.modo, sessao.fonte, vistas.current))
  const [escolha, setEscolha] = useState<number | null>(null)
  const [fim, setFim] = useState(sessao.resultados.length >= sessao.total)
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
      // nas versões 2 e 3 o menu fica por cima do pé da tela
      const menu = lerEstado().ajustes.visual === 1 || innerWidth >= 900 ? 0 : 84
      const certa = document.querySelector('[data-situacao="certa"]')?.getBoundingClientRect().top ?? 0
      const passo = Math.min(caixa.getBoundingClientRect().bottom + menu - innerHeight, certa - 12)
      if (passo > 1) scrollBy({ top: passo, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, 380) // a carta encolhe em 360 ms
    return () => clearTimeout(t)
  }, [escolha])

  if (fim || !pergunta) return <Resumo sessao={sessao} sair={sair} comecar={comecar} />

  const respondida = escolha !== null
  const acertou = escolha === pergunta.certa
  const escolher = (id: number) => {
    if (respondida) return
    setEscolha(id)
    responder({ cartas: pergunta.cartas, acertou: id === pergunta.certa })
  }
  const seguir = () => {
    const proxima = n >= sessao.total ? null : novaPergunta(sessao.modo, sessao.fonte, vistas.current)
    if (!proxima) { setFim(true); return }
    setEscolha(null)
    setPergunta(proxima)
    requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true }))
  }
  const situacao = (id: number) => (!respondida ? undefined : id === pergunta.certa ? 'certa' : id === escolha ? 'errada' : 'fora')
  const certa = pergunta.opcoes.find((o) => o.id === pergunta.certa)!
  const porCarta = !!pergunta.porCarta

  return (
    <div className="treino" data-respondida={respondida || undefined}>
      <Barra aoFechar={sair} rotulo="Encerrar este treino" feitas={n} numero={respondida ? n : n + 1} total={sessao.total} />
      <div className="treino-pergunta" data-modo={porCarta ? 'significado' : pergunta.modo} data-dela={sessao.fonte === 'dela' || undefined} key={pergunta.chave}>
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
            {sessao.fonte === 'dela' && <p className="pequeno">Você escreveu:</p>}
            <p className="treino-explica">{pergunta.explicacao}</p>
          </div>
          <Botao onClick={seguir}>{n >= sessao.total ? 'Ver o resumo' : 'Próxima pergunta'}</Botao>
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
  const { total } = sessao
  const dela = sessao.fonte === 'dela'
  const progresso = useEstado((e) => e.progresso)
  const [baralho] = useState(() => sorteioComPeso(lerEstado().progresso, total, dela ? anotadas() : undefined))
  const n = sessao.resultados.length
  const [verso, setVerso] = useState(false)
  const cartao = useRef<HTMLButtonElement>(null)
  useNoTopo(n >= total)
  useFocoNoTitulo(n >= total)
  useEffect(() => { if (n + 1 < total) new Image().src = arte(baralho[n + 1], 'g') }, [n, baralho, total])

  if (n >= total) return <Resumo sessao={sessao} sair={sair} comecar={comecar} />
  const c = carta(baralho[n])
  const escritas = dela ? CAMPOS.filter((x) => cheio(progresso[c.id], x.id)).map((x) => ({ nome: campoDaCarta(x.id).nome, texto: progresso[c.id][x.id]!.trim() })) : []
  const resposta = dela ? escritas.map((x) => `${x.nome}: ${x.texto}`).join('. ') : `${c.palavrasChave.join(', ')}. ${c.essencia}`
  const responderEssa = (acertou: boolean) => {
    responder({ cartas: [c.id], acertou })
    setVerso(false)
    requestAnimationFrame(() => cartao.current?.focus({ preventScroll: true }))
  }
  return (
    <div className="treino">
      <Barra aoFechar={sair} rotulo="Encerrar este treino" feitas={n} numero={n + 1} total={total} />
      <h1 className="so-leitor">Virar cartões</h1>
      <div className="treino-memoria" key={c.id}>
        <button ref={cartao} type="button" className="cartao" data-verso={verso || undefined} onClick={() => setVerso(!verso)}
          aria-label={verso ? `${c.nome}: ${resposta} Virar de volta` : `${c.nome}. Virar para ver o significado`}>
          <span className="cartao-giro">
            <span className="cartao-face"><CartaVisual id={c.id} tamanho="g" /></span>
            <span className="cartao-face cartao-tras">
              <span className="cartao-nome">{c.nome}</span>
              {dela ? escritas.map((x) => <span key={x.nome} className="cartao-dela"><strong>{x.nome}</strong>{x.texto}</span>) : <>
                <span className="cartao-palavras">{c.palavrasChave.map((p) => <span key={p}>{p}</span>)}</span>
                <span className="cartao-essencia">{c.essencia}</span>
              </>}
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
              <p>{dela ? 'O que você anotou sobre ela?' : 'O que essa carta significa?'}</p>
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
  const { total } = sessao
  const acertos = sessao.resultados.filter((r) => r.acertou).length
  const erradas = [...new Set(sessao.resultados.filter((r) => !r.acertou).flatMap((r) => r.cartas))]
  const mensagem = acertos === total ? 'Todas certas. Essas cartas já são suas.'
    : acertos >= total * 0.7 ? 'Muito bem. Falta pouco para firmar todas.'
    : acertos >= total * 0.4 ? 'Você está no caminho. Reveja as que escaparam.'
    : 'Todo começo é assim. Reveja estas com calma e tente outra vez.'
  return (
    <div className="treino">
      <Barra aoFechar={sair} rotulo="Voltar ao começo do treino" />
      <div className="treino-resumo">
        <div className="treino-placar">
          <Sol tamanho={230} cor="var(--superficie)" />
          <h1><span className="treino-nota">{acertos}</span><span>de {total}</span></h1>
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
          <Botao icone="treino" onClick={() => comecar(sessao.modo, sessao.fonte)}>Treinar de novo</Botao>
          <Botao variante="texto" onClick={sair}>Mudar o tipo de treino</Botao>
        </div>
      </div>
    </div>
  )
}
