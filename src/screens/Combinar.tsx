import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { buscar, carta, CARTAS, ehCartaValida } from '../lib/cartas'
import { lerPar, lerTrio } from '../lib/leitura'
import { ir } from '../lib/rota'
import { aleatorio, sortear } from '../lib/sorteio'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { Origem, ParRecolhido, Temas } from '../ui/Leitura'
import { MinhasDuplas } from '../caderno/MinhasDuplas'
import { useNoTopo } from './comum'
import './Combinar.css'

type Espacos = (number | null)[]

/** Aceita qualquer coisa vinda da rota: número inválido ou repetido vira espaço vazio. */
function ler(bruto: number[]): Espacos {
  const lidos = bruto.slice(0, 3).map((n, i, xs) => (ehCartaValida(n) && xs.indexOf(n) === i ? n : null))
  while (lidos.length < 2) lidos.push(null)
  return lidos
}
function rotaDe(xs: Espacos): string {
  const fim = xs.findLastIndex((x) => x !== null)
  return ['combinar', ...xs.slice(0, fim + 1).map((x) => x ?? 0)].join('-')
}
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ORDINAL = ['Primeira', 'Segunda', 'Terceira']

/** Sobrevive à troca de aba: voltar para Combinar devolve a última combinação. */
let ultimos: Espacos = [null, null]

export function Combinar({ inicial }: { inicial: number[] }) {
  useNoTopo()
  const [espacos, setEspacos] = useState<Espacos>(() => (inicial.some(ehCartaValida) ? ler(inicial) : ultimos))
  const [texto, setTexto] = useState('')
  const [rolou, setRolou] = useState(false)
  const palco = useRef<HTMLDivElement>(null)
  const faixa = useRef<HTMLDivElement>(null)
  const grade = useRef<HTMLElement>(null)
  /** o que animar depois do próximo desenho */
  const pendente = useRef<{ voo: { de: HTMLElement; caixa: DOMRect; em: number } } | 'troca' | null>(null)

  const completa = espacos.every((x) => x !== null)
  const vazio = espacos.indexOf(null)
  const [a, b, c] = espacos

  // rota > tela (link de uma ficha, voltar do aparelho)
  const chave = inicial.join('-')
  useEffect(() => {
    const vindos = chave.split('-').map(Number)
    if (vindos.some(ehCartaValida)) setEspacos((x) => (rotaDe(ler(vindos)) === rotaDe(x) ? x : ler(vindos)))
  }, [chave])
  // tela > rota
  useEffect(() => {
    ultimos = espacos
    ir(rotaDe(espacos), { substituir: true })
  }, [espacos])

  useEffect(() => {
    const el = palco.current!
    const olho = new IntersectionObserver((es) => { const e = es[es.length - 1]; setRolou(!e.isIntersecting && e.boundingClientRect.top < 0) }, { threshold: 0.12 })
    olho.observe(el)
    return () => olho.disconnect()
  }, [])

  // no computador a coluna acompanha a grade; se for mais alta que a janela, só gruda depois de mostrar o fim da leitura
  const lado = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = lado.current!
    const medir = new ResizeObserver(() => el.style.setProperty('--alto', `${el.offsetHeight}px`))
    medir.observe(el)
    return () => medir.disconnect()
  }, [])

  const cartasDe = (ref: RefObject<HTMLElement | null>) => [...(ref.current?.querySelectorAll<HTMLElement>('[data-espaco]') ?? [])]
  /** medido na hora: o observador pode ainda não ter avisado */
  const faixaVisivel = () => palco.current!.getBoundingClientRect().bottom < 60 && getComputedStyle(faixa.current!).display !== 'none'

  useLayoutEffect(() => {
    const p = pendente.current
    pendente.current = null
    if (!p || calmo()) return
    if (p === 'troca') {
      for (const ref of [palco, faixa]) {
        const els = cartasDe(ref)
        els.forEach((el, i) => {
          const j = els.length - 1 - i
          const dx = els[j].getBoundingClientRect().left - el.getBoundingClientRect().left
          if (!dx) return
          const sobe = i < j ? -14 : 14
          el.style.zIndex = i < j ? '2' : '1'
          el.animate([
            { transform: `translateX(${dx}px)` },
            { transform: `translate(${dx / 2}px, ${sobe}%) rotate(${i < j ? -5 : 5}deg) scale(${i < j ? 1.05 : 0.93})`, offset: 0.5 },
            { transform: 'none' },
          ], { duration: 460, easing: 'cubic-bezier(.45,.05,.3,1)' }).finished.then(() => { el.style.zIndex = '' }, () => {})
        })
      }
      return
    }
    const { de, caixa, em } = p.voo
    const alvo = cartasDe(faixaVisivel() ? faixa : palco)[em]
    if (alvo) voar(de, caixa, alvo)
  }, [espacos])

  const aplicar = (novos: Espacos, anima?: typeof pendente.current) => {
    pendente.current = anima ?? null
    setEspacos(novos)
  }

  const escolher = (id: number, origem?: HTMLElement | null) => {
    const ja = espacos.indexOf(id)
    if (ja >= 0) return aplicar(espacos.map((x) => (x === id ? null : x)))
    // tudo cheio: a última é trocada, para explorar uma carta contra todas
    const em = vazio >= 0 ? vazio : espacos.length - 1
    const novos = espacos.with(em, id)
    aplicar(novos, origem ? { voo: { de: origem, caixa: origem.getBoundingClientRect(), em } } : null)
    setTexto('')
    // completou agora, com as cartas fora da vista: sobe para mostrar a leitura
    if (!completa && novos.every((x) => x !== null) && palco.current!.getBoundingClientRect().bottom < 60) {
      setTimeout(subir, calmo() ? 0 : 480)
    }
  }
  const subir = () => scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' })
  const inverter = () => aplicar([...espacos].reverse(), 'troca')
  const esvaziar = (i: number) => aplicar(espacos.with(i, null))
  const surpresa = () => {
    // metade das vezes uma dupla da tradição, que tem mais a ensinar
    if (espacos.length === 2 && aleatorio(2)) {
      const x = CARTAS[aleatorio(CARTAS.length)]
      aplicar([x.id, x.combinacoes[aleatorio(x.combinacoes.length)].com])
    } else aplicar(sortear(espacos.length))
  }
  const verGrade = () => grade.current?.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth' })

  const achadas = useMemo(() => buscar(texto), [texto])
  const instrucao = vazio >= 0 ? `Escolha a ${ORDINAL[vazio].toLowerCase()} carta` : `Troque a ${ORDINAL[espacos.length - 1].toLowerCase()} carta`

  return (
    <div className="pagina combinar">
      <div className="comb-lado" ref={lado}>
        <header className="comb-topo">
          <h1 className="titulo-1">Combinar</h1>
          <Botao variante="texto" icone="embaralhar" onClick={surpresa}>Sortear</Botao>
        </header>

        <div className="comb-palco" ref={palco} data-tres={espacos.length === 3 || undefined}>
          {espacos.map((id, i) => (
            <Espaco key={i} id={id} ordem={i} proximo={i === vazio} aoTocar={() => (id === null ? verGrade() : esvaziar(i))} />
          ))}
          {espacos.length === 2 && <Inverter ativo={completa} aoTocar={inverter} />}
        </div>

        <div className="comb-acoes">
          {espacos.length === 3 ? (
            <>
              <Botao variante="texto" icone="trocar" disabled={!completa} onClick={inverter}>Inverter</Botao>
              <Botao variante="texto" icone="fechar" onClick={() => aplicar(espacos.slice(0, 2))}>Ficar com duas</Botao>
            </>
          ) : completa && (
            <Botao variante="texto" icone="mais" onClick={() => aplicar([...espacos, null])}>Juntar uma terceira carta</Botao>
          )}
        </div>

        <div aria-live="polite" className="comb-resultado">
          {a !== null && b !== null && espacos.length === 2 && <Dupla key={`${a}-${b}`} a={a} b={b} aoInverter={inverter} />}
          {a !== null && b !== null && c != null && <Trio key={`${a}-${b}-${c}`} ids={[a, b, c]} />}
          {a !== null && b !== null && c === null && (
            <p className="comb-dica texto-suave">Falta a terceira carta. Ela mostra para onde a história vai.</p>
          )}
          {(a === null || b === null) && (
            <p className="comb-dica texto-suave">
              {a === null && b === null
                ? 'Toque em duas cartas. A primeira é o assunto, a segunda diz como ele é.'
                : 'Falta uma carta. A ordem importa: a primeira é o assunto, a segunda diz como ele é.'}
            </p>
          )}
        </div>
      </div>

      <div className="comb-escolha">
        {a !== null && <Sugestoes id={a} atual={b} aoEscolher={(com) => aplicar(espacos.map((x, i) => (i === 1 ? com : x === com ? null : x)))} />}

        <section ref={grade} className="comb-grade" aria-labelledby="comb-grade-t">
          <h2 id="comb-grade-t" className="titulo-2">{instrucao}</h2>
          <div className="campo-busca">
            <Icone nome="busca" tamanho={21} />
            <input className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" placeholder="Nome, número ou assunto"
              aria-label="Buscar carta" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          {achadas.length ? (
            <ul className="grade-cartas">
              {achadas.map((x) => (
                <li key={x.id} id={`comb-t-${x.id}`} data-ordem={espacos.indexOf(x.id) + 1 || undefined}>
                  <CartaVisual id={x.id} selecionada={espacos.includes(x.id)}
                    onClick={() => escolher(x.id, document.querySelector<HTMLElement>(`#comb-t-${x.id} .carta-corpo`))} />
                </li>
              ))}
            </ul>
          ) : <p className="texto-suave">Nenhuma carta com esse termo. Tente o número ou uma palavra mais curta.</p>}
        </section>
      </div>

      <div ref={faixa} className="comb-faixa" data-aberta={rolou || undefined} inert={!rolou}>
        {espacos.map((id, i) => (
          <button key={i} type="button" className="comb-mini" data-proximo={i === vazio || undefined}
            aria-label={id === null ? `${ORDINAL[i]} carta, vazia` : `Tirar ${carta(id).nome}`}
            onClick={() => (id === null ? undefined : esvaziar(i))}>
            {id !== null && <span data-espaco><CartaVisual id={id} /></span>}
            {id === null && <span className="comb-mini-n">{i + 1}</span>}
          </button>
        ))}
        <button type="button" className="comb-faixa-texto" onClick={subir}>
          <FaixaTexto espacos={espacos} instrucao={instrucao} />
        </button>
        {completa && <button type="button" className="botao-icone" aria-label="Inverter a ordem" onClick={inverter}><Icone nome="trocar" /></button>}
      </div>
    </div>
  )
}

/** Uma cópia da carta sai da grade em arco e pousa no espaço; o original só aparece na chegada. */
function voar(de: HTMLElement, caixa: DOMRect, alvo: HTMLElement) {
  const destino = alvo.getBoundingClientRect()
  const copia = document.createElement('div')
  copia.className = 'carta comb-voo'
  copia.setAttribute('aria-hidden', 'true')
  Object.assign(copia.style, { left: `${caixa.left}px`, top: `${caixa.top}px`, width: `${caixa.width}px` })
  copia.append(de.cloneNode(true))
  document.body.append(copia)
  const [dx, dy, e] = [destino.left - caixa.left, destino.top - caixa.top, destino.width / caixa.width]
  const tempo = { duration: 460, easing: 'cubic-bezier(.4,.1,.2,1)' }
  alvo.animate([{ opacity: 0 }, { opacity: 0, offset: 0.97 }, { opacity: 1 }], tempo)
  copia.animate([
    { transform: 'none' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.55 - 18}px) scale(${(1 + e) / 2 + 0.08}) rotate(${dx > 0 ? 5 : -5}deg)`, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${e})` },
  ], tempo).finished.finally(() => copia.remove())
}

function Espaco({ id, ordem, proximo, aoTocar }: { id: number | null; ordem: number; proximo: boolean; aoTocar: () => void }) {
  if (id !== null) {
    return (
      <div className="comb-espaco" data-espaco>
        <CartaVisual id={id} onClick={aoTocar} rotulo={`${ORDINAL[ordem]} carta: ${carta(id).nome}. Toque para tirar.`} />
        <span className="comb-tirar" aria-hidden="true"><Icone nome="fechar" tamanho={16} /></span>
      </div>
    )
  }
  return (
    <button type="button" className="comb-espaco comb-vazio" data-proximo={proximo || undefined} onClick={aoTocar}
      aria-label={`${ORDINAL[ordem]} carta, vazia. Toque para ver a grade.`}>
      <span className="comb-vazio-n">{ordem + 1}</span>
      <span className="pequeno">{['Assunto', 'Como ele é', 'Aonde leva'][ordem]}</span>
    </button>
  )
}

function Inverter({ ativo, aoTocar }: { ativo: boolean; aoTocar: () => void }) {
  const [voltas, setVoltas] = useState(0)
  return (
    <button type="button" className="comb-inverter" disabled={!ativo} aria-label="Inverter a ordem"
      onClick={() => { setVoltas(voltas + 1); aoTocar() }}>
      <span style={{ rotate: `${voltas * 180}deg` }}><Icone nome="trocar" tamanho={24} /></span>
      <span className="comb-inverter-nome">Inverter</span>
    </button>
  )
}

function FaixaTexto({ espacos, instrucao }: { espacos: Espacos; instrucao: string }) {
  const [a, b, c] = espacos
  if (espacos.includes(null) || a === null || b === null) return <span className="comb-faixa-titulo">{instrucao}</span>
  return (
    <span key={espacos.join()} className="comb-surge">
      <span className="comb-faixa-titulo">{c == null ? lerPar(a, b).titulo : 'Leitura das três'}</span>
      <span className="pequeno texto-destaque">Ver a leitura</span>
    </span>
  )
}

function Dupla({ a, b, aoInverter }: { a: number; b: number; aoInverter: () => void }) {
  const par = lerPar(a, b)
  const inversa = lerPar(b, a)
  return (
    <article className="comb-surge pilha">
      <div>
        <p className="comb-nomes texto-suave">{carta(a).nomeCurto} e {carta(b).nomeCurto} <Origem origem={par.origem} /></p>
        <h2 className="comb-titulo">{par.titulo}</h2>
      </div>
      <MinhasDuplas a={a} b={b} />
      <p className="texto-grande">{par.sintese}</p>
      <Temas leitura={par} />
      {!par.sintese.includes('Na ordem inversa') && (
        <button type="button" className="comb-inversa" onClick={aoInverter}>
          <Icone nome="trocar" tamanho={20} />
          <span><span className="pequeno texto-suave">Se a ordem mudar</span><strong>{inversa.titulo}</strong></span>
        </button>
      )}
    </article>
  )
}

function Trio({ ids: [a, b, c] }: { ids: [number, number, number] }) {
  const t = lerTrio(a, b, c)
  return (
    <article className="comb-surge pilha">
      <p className="comb-nomes texto-suave">{carta(a).nomeCurto}, {carta(b).nomeCurto} e {carta(c).nomeCurto} <Origem origem="composta" /></p>
      <p className="texto-grande">{t.sintese}</p>
      <Temas leitura={t} />
      <div className="pilha" style={{ '--vao': 'var(--e2)' } as CSSProperties}>
        <h3 className="titulo-3">As duplas dentro do trio</h3>
        <ParRecolhido par={lerPar(a, b)} />
        <ParRecolhido par={lerPar(b, c)} />
      </div>
    </article>
  )
}

function Sugestoes({ id, atual, aoEscolher }: { id: number; atual: number | null; aoEscolher: (com: number) => void }) {
  return (
    <section className="comb-sugestoes" aria-labelledby="comb-sug-t">
      <h2 id="comb-sug-t" className="titulo-2">Duplas clássicas com {carta(id).nome}</h2>
      <ul className="fila-rolavel" key={id}>
        {carta(id).combinacoes.map((x) => (
          <li key={x.com}>
            <button type="button" className="comb-sugestao" aria-pressed={atual === x.com} onClick={() => aoEscolher(x.com)}
              aria-label={`${carta(id).nomeCurto} e ${carta(x.com).nomeCurto}: ${x.titulo}`}>
              <span className="comb-sug-par"><CartaVisual id={id} /><CartaVisual id={x.com} /></span>
              <span className="comb-sug-texto"><strong>{x.titulo}</strong><span className="pequeno texto-suave">com {carta(x.com).nomeCurto}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
