import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Tiragem, TiragemId } from '../types'
import { ehCartaValida } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { aleatorio, baralhoCompleto, cortar, embaralhar } from '../lib/sorteio'
import { LIVRE_MAXIMO, NOTA_TIRAGENS, tiragem as obter, TIRAGENS } from '../lib/tiragens'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { Corte } from '../ui/Corte'
import { Embaralhar } from '../ui/Embaralhar'
import { Icone } from '../ui/Icone'
import { Leitura } from '../ui/Leitura'
import { Mesa } from '../ui/Mesa'
import { MiniTiragem } from '../ui/MiniTiragem'
import { CampoSalvo } from './CampoSalvo'
import { focarTitulo, useFocoNoTitulo, useNoTopo } from './comum'
import { SeletorCarta } from '../ui/SeletorCarta'
import './Tirar.css'

type Etapa = 'escolha' | 'embaralhar' | 'corte' | 'montar' | 'mesa'
const ETAPAS: Etapa[] = ['escolha', 'embaralhar', 'corte', 'montar', 'mesa']
interface Sessao {
  etapa: Etapa; tiragem: TiragemId; n: number; pergunta: string; externa: boolean
  baralho: number[]; cartas: (number | null)[]; abertas: boolean[]; notas: string; registro: string | null
}
const NOVA: Sessao = { etapa: 'escolha', tiragem: 'tres', n: 3, pergunta: '', externa: false, baralho: [], cartas: [], abertas: [], notas: '', registro: null }

/* A tiragem em andamento fica na memória e em sessionStorage: trocar de aba ou recarregar não a perde. */
const CHAVE = 'frequencia-nikka:mesa'
function recuperar(): Sessao {
  try {
    const s = { ...NOVA, ...JSON.parse(sessionStorage.getItem(CHAVE) ?? '{}') } as Sessao
    const total = obter(s.tiragem, s.n).posicoes.length
    const lista = (xs: unknown): xs is unknown[] => Array.isArray(xs)
    const valida = ETAPAS.includes(s.etapa) && typeof s.pergunta === 'string' && typeof s.notas === 'string' &&
      lista(s.cartas) && lista(s.abertas) && lista(s.baralho) && s.cartas.every((x) => x === null || ehCartaValida(x)) &&
      (s.etapa === 'escolha' || s.etapa === 'embaralhar' || (s.etapa === 'corte' ? s.baralho.length === 36 : s.cartas.length === total)) &&
      (s.etapa !== 'mesa' || !s.cartas.includes(null))
    return valida ? s : NOVA
  } catch {
    return NOVA
  }
}
let guardada: Sessao | undefined
/** Fecha o "Tiragem descartada": desfazer depois de começar outra apagaria a nova. */
let fecharDescarte = () => {}

function useSessao() {
  const [s, set] = useState<Sessao>(() => (guardada ??= recuperar()))
  const mudar = useCallback((parte: Partial<Sessao>) => {
    guardada = { ...guardada!, ...parte }
    try { sessionStorage.setItem(CHAVE, JSON.stringify(guardada)) } catch { /* fica só na memória */ }
    set(guardada)
  }, [])
  return [s, mudar] as const
}

export function Tirar() {
  const [s, mudar] = useSessao()
  const [distribuir, setDistribuir] = useState(false)
  const t = obter(s.tiragem, s.n)
  const total = t.posicoes.length

  // cada etapa ocupa a mesma mesa: começa do alto
  useNoTopo(s.etapa)
  useFocoNoTitulo(s.etapa)

  const recomecar = () => {
    const antes = guardada!
    mudar({ ...NOVA, tiragem: antes.tiragem, n: antes.n })
    setDistribuir(false)
    if (antes.etapa === 'mesa' && !antes.registro) fecharDescarte = avisar('Tiragem descartada.', { desfazer: () => mudar(antes) })
  }

  const comecar = (parte: Partial<Sessao>) => { fecharDescarte(); mudar({ ...parte, registro: null, notas: '' }) }

  if (s.etapa === 'escolha') {
    return (
      <Escolha s={s} t={t} mudar={mudar}
        aoEmbaralhar={() => comecar({ etapa: 'embaralhar', externa: false, baralho: embaralhar(baralhoCompleto()) })}
        aoMontar={() => comecar({ etapa: 'montar', externa: true, cartas: Array(total).fill(null), abertas: [] })} />
    )
  }

  const topo = (
    <header className="tirar-topo">
      <div>
        <h1 className="titulo-2">{t.nome}</h1>
        {s.pergunta.trim() && <p className="texto-suave">{s.pergunta}</p>}
      </div>
      <Botao variante="texto" onClick={recomecar}>{s.registro ? 'Nova tiragem' : 'Recomeçar'}</Botao>
    </header>
  )

  if (s.etapa === 'embaralhar') {
    return (
      <div className="pagina tirar-palco">{topo}
        <div className="tirar-centro">
          <p className="tirar-guia">{s.pergunta.trim() ? 'Pense na sua pergunta' : 'Respire e pense no assunto'}</p>
          <Embaralhar aoTerminar={() => mudar({ etapa: 'corte', baralho: s.baralho.length === 36 ? s.baralho : embaralhar(baralhoCompleto()) })} />
        </div>
      </div>
    )
  }
  if (s.etapa === 'corte') {
    return (
      <div className="pagina tirar-palco">{topo}
        <div className="tirar-centro">
          <Corte aoEscolher={(lado) => {
            const baralho = lado ? cortar(s.baralho, 10 + aleatorio(17), lado) : s.baralho
            setDistribuir(true)
            mudar({ etapa: 'mesa', baralho, cartas: baralho.slice(0, total), abertas: Array(total).fill(false) })
          }} />
        </div>
      </div>
    )
  }
  if (s.etapa === 'montar') return <Montar topo={topo} t={t} s={s} mudar={mudar} />
  return <NaMesa topo={topo} t={t} s={s} mudar={mudar} distribuir={distribuir} />
}

function Escolha({ s, t, mudar, aoEmbaralhar, aoMontar }: {
  s: Sessao; t: Tiragem; mudar: (p: Partial<Sessao>) => void; aoEmbaralhar: () => void; aoMontar: () => void
}) {
  // no layout 2 os tipos correm para o lado: a escolha atual começa à vista
  const tipos = useRef<HTMLFieldSetElement>(null)
  useEffect(() => {
    const el = tipos.current!
    const atual = el.querySelector<HTMLElement>('label:has(:checked)')
    if (atual) el.scrollLeft = atual.offsetLeft - (el.clientWidth - atual.offsetWidth) / 2
  }, [])
  return (
    <div className="pagina tirar-escolha">
      <h1 className="titulo-1">Tirar as cartas</h1>
      <fieldset className="tirar-tipos" ref={tipos}>
        <legend className="so-leitor">Escolha a tiragem</legend>
        {TIRAGENS.map((x) => (
          <label key={x.id} className="tirar-tipo">
            <input type="radio" name="tiragem" className="so-leitor" checked={s.tiragem === x.id} onChange={() => mudar({ tiragem: x.id })} />
            <span className="tirar-tipo-desenho"><MiniTiragem desenho={x.id === 'livre' ? obter('livre', s.n).desenho : x.desenho} altura={52} /></span>
            <span>{x.id === 'livre' ? 'Livre' : x.nome}</span>
          </label>
        ))}
      </fieldset>
      <div className="tirar-detalhe">
        <div className="tirar-grande"><MiniTiragem desenho={t.desenho} altura={190} /></div>
        <div key={t.id} className="tirar-descricao">
          <h2 className="titulo-2">{t.nome}</h2>
          <p>{t.descricao}</p>
        </div>
        {t.id === 'livre' && (
          <div className="tirar-n" role="group" aria-label="Quantas cartas">
            <button type="button" className="botao-icone" aria-label="Menos uma carta" disabled={s.n <= 1} onClick={() => mudar({ n: s.n - 1 })}><span aria-hidden="true" className="tirar-menos" /></button>
            <output className="numeros" aria-live="polite"><strong>{s.n}</strong> {s.n === 1 ? 'carta' : 'cartas'}</output>
            <button type="button" className="botao-icone" aria-label="Mais uma carta" disabled={s.n >= LIVRE_MAXIMO} onClick={() => mudar({ n: s.n + 1 })}><Icone nome="mais" /></button>
          </div>
        )}
        <div>
          <label className="rotulo" htmlFor="tirar-pergunta">Sua pergunta <span className="texto-suave tirar-opcional">(se quiser)</span></label>
          <input id="tirar-pergunta" className="campo" autoComplete="off" enterKeyHint="done" placeholder="O que preciso perceber agora?"
            value={s.pergunta} onChange={(e) => mudar({ pergunta: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
        </div>
        <div className="tirar-barra">
          <Botao icone="embaralhar" largo onClick={aoEmbaralhar}>Embaralhar</Botao>
        </div>
        <Botao variante="texto" largo onClick={aoMontar}>Já tirei na mesa, quero registrar</Botao>
        <p className="pequeno texto-suave tirar-nota">{NOTA_TIRAGENS}</p>
      </div>
    </div>
  )
}

function Montar({ topo, t, s, mudar }: { topo: ReactNode; t: Tiragem; s: Sessao; mudar: (p: Partial<Sessao>) => void }) {
  const [em, setEm] = useState<number | null>(null)
  const postas = s.cartas.filter((x) => x !== null).length
  const total = s.cartas.length
  const proxima = s.cartas.indexOf(null)
  const nome = (i: number) => (t.id === 'tableau' || t.id === 'livre' ? `${t.posicoes[i].nome} de ${total}` : `${i + 1} de ${total}: ${t.posicoes[i].nome}`)

  return (
    <div className="pagina tirar-montar">{topo}
      <p className="tirar-guia-2">{proxima < 0 ? 'Todas no lugar. Toque em uma carta se quiser trocar.' : 'Toque em um lugar e escolha a carta que saiu.'}</p>
      <Mesa caber tiragem={t} cartas={s.cartas} aoEscolher={setEm} atual={proxima < 0 ? null : proxima} />
      <div className="tirar-barra">
        {proxima < 0
          ? <Botao largo icone="avancar" onClick={() => mudar({ etapa: 'mesa', abertas: Array(total).fill(true) })}>Ver a leitura</Botao>
          : <Botao largo icone="cartas" onClick={() => setEm(proxima)}>{postas ? `Continuar: ${postas} de ${total}` : 'Escolher as cartas'}</Botao>}
      </div>
      <SeletorCarta aberta={em !== null} aoFechar={() => setEm(null)} titulo={em === null ? '' : nome(em)}
        ocupadas={s.cartas.filter((x, i): x is number => x !== null && i !== em)}
        aoEscolher={(id) => {
          if (em === null) return
          const cartas = s.cartas.with(em, id)
          mudar({ cartas })
          // segue para o próximo lugar vazio, dando a volta
          const seguinte = cartas.indexOf(null, em) >= 0 ? cartas.indexOf(null, em) : cartas.indexOf(null)
          setEm(seguinte < 0 ? null : seguinte)
        }} />
    </div>
  )
}

function NaMesa({ topo, t, s, mudar, distribuir }: { topo: ReactNode; t: Tiragem; s: Sessao; mudar: (p: Partial<Sessao>) => void; distribuir: boolean }) {
  const cartas = s.cartas as number[]
  const abertas = s.abertas.filter(Boolean).length
  const tudo = abertas === cartas.length
  const leitura = useRef<HTMLDivElement>(null)
  const [aVista, setAVista] = useState(false)
  const pelaBarra = useRef(false)
  // apagada no diário depois de salva: volta a poder salvar
  const salva = useEstado(useCallback((e) => e.diario.some((r) => r.id === s.registro), [s.registro]))

  useEffect(() => {
    const el = leitura.current
    if (!tudo || !el) return
    const olho = new IntersectionObserver((es) => { const e = es[es.length - 1]; setAVista(e.isIntersecting || e.boundingClientRect.top < 0) }, { rootMargin: '0px 0px -30% 0px' })
    olho.observe(el)
    return () => olho.disconnect()
  }, [tudo])

  // o botão "Virar todas" some quando a última vira
  useEffect(() => {
    if (tudo && pelaBarra.current) focarTitulo()
    pelaBarra.current = false
  }, [tudo])

  const salvar = () => {
    const r = acoes.salvarTiragem({ tiragem: t.id, cartas, pergunta: s.pergunta.trim(), externa: s.externa, notas: guardada!.notas })
    mudar({ registro: r.id })
    avisar('Tiragem salva no diário.')
  }

  return (
    <div className="pagina">{topo}
      <div className="duo" data-largo={t.id === 'tableau' || undefined}>
        <div className="tirar-mesa" data-virando={!tudo || undefined}>
          <p className="tirar-guia-2" aria-live="polite">
            {tudo ? 'Toque na carta para ver o resumo.' : abertas ? `${abertas} de ${cartas.length} viradas` : cartas.length === 1 ? 'Toque na carta para virar.' : 'Toque nas cartas para virar, uma a uma.'}
          </p>
          <Mesa caber tiragem={t} cartas={cartas} abertas={s.abertas} distribuir={distribuir} aoVirar={(i) => mudar({ abertas: guardada!.abertas.with(i, true) })} />
          {!tudo && (
            <div className="tirar-barra">
              <Botao largo variante={abertas || cartas.length === 1 ? 'principal' : 'suave'} icone="virar" onClick={() => { pelaBarra.current = true; mudar({ abertas: Array(cartas.length).fill(true) }) }}>
                {cartas.length === 1 ? 'Virar a carta' : abertas ? 'Virar as outras' : 'Virar todas'}
              </Botao>
            </div>
          )}
          {tudo && !aVista && (
            <div className="tirar-barra tirar-so-celular">
              <Botao largo onClick={() => leitura.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>Ver a leitura</Botao>
            </div>
          )}
        </div>
        {tudo ? (
          <div className="tirar-leitura" ref={leitura}>
            <Leitura tiragem={t} cartas={cartas} />
            <section className="superficie-notas">
              <CampoSalvo key={s.registro ?? 'nova'} valor={s.notas} rotulo="Suas notas" placeholder="O que você percebeu nesta tiragem?"
                aoSalvar={(notas) => {
                  mudar({ notas })
                  if (guardada!.registro) acoes.atualizarTiragem(guardada!.registro, { notas })
                }} />
              {salva ? (
                <div className="tirar-salva">
                  <p><Icone nome="certo" tamanho={20} />Salva no diário.</p>
                  <Botao variante="suave" icone="diario" onClick={() => ir(`registro-${s.registro}`)}>Abrir no diário</Botao>
                </div>
              ) : <Botao largo icone="diario" onClick={salvar}>Salvar no diário</Botao>}
            </section>
          </div>
        ) : (
          <aside className="tirar-espera">
            <h2 className="titulo-2">O lugar de cada carta</h2>
            {t.id === 'tableau' ? <p>{t.descricao}</p> : (
              <ol>{t.posicoes.map((p, i) => <li key={i} data-aberta={s.abertas[i] || undefined}><strong>{p.nome}</strong><span className="texto-suave">{p.dica}</span></li>)}</ol>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
