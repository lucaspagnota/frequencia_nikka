import { useEffect, useRef, useState, type TouchEvent } from 'react'
import type { Tema } from '../types'
import { arte, carta, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { acoes, progressoDe, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { Flor, Ramo } from '../ui/Motivos'
import { SimNao } from '../ui/SimNao'
import { CampoSalvo } from './CampoSalvo'
import { useNoTopo } from './comum'
import './Ficha.css'

const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'amor', nome: 'Amor' },
  { id: 'trabalho', nome: 'Trabalho' },
  { id: 'dinheiro', nome: 'Dinheiro' },
  { id: 'saude', nome: 'Saúde' },
  { id: 'espiritual', nome: 'Espiritual' },
]
const NAIPES = { copas: 'copas', ouros: 'ouros', paus: 'paus', espadas: 'espadas' }
const TOM = { positiva: 'Carta positiva', neutra: 'Carta neutra', desafiadora: 'Carta desafiadora' }
const COMBOS_A_VISTA = 4

export function Ficha({ id }: { id: number }) {
  return ehCartaValida(id) ? <Pagina id={id} /> : <Inexistente />
}

function Inexistente() {
  return (
    <div className="pagina ficha-inexistente">
      <Ramo largura={200} />
      <h1 className="titulo-2">Essa carta não existe</h1>
      <p>O Baralho Cigano vai de 1 a 36.</p>
      <Botao onClick={() => ir('cartas', { substituir: true })}>Ver as 36 cartas</Botao>
    </div>
  )
}

function Pagina({ id }: { id: number }) {
  const c = carta(id)
  const p = useEstado((e) => progressoDe(e, id))
  // o assunto escolhido continua ao folhear: dá para comparar o amor carta a carta
  const [tema, setTema] = useState<Tema>('amor')
  const [sentido, setSentido] = useState<'frente' | 'tras' | null>(null)
  useNoTopo(id)

  const anterior = id === 1 ? TOTAL_CARTAS : id - 1
  const proxima = id === TOTAL_CARTAS ? 1 : id + 1
  const folhear = (para: 'frente' | 'tras') => {
    setSentido(para)
    ir(`carta-${para === 'frente' ? proxima : anterior}`, { substituir: true })
  }

  useEffect(() => {
    for (const v of [proxima, anterior]) new Image().src = arte(v, 'g')
  }, [proxima, anterior])

  const passar = useRef(folhear)
  useEffect(() => { passar.current = folhear })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.('input, textarea, dialog')) return
      if (e.key === 'ArrowRight') passar.current('frente')
      if (e.key === 'ArrowLeft') passar.current('tras')
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  // gesto lateral; as bordas ficam livres para o "voltar" do Android
  const toque = useRef<{ x: number; y: number; t: number } | null>(null)
  const inicio = (e: TouchEvent) => {
    const t = e.touches[0]
    const livre = e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 && !(e.target as Element).closest('.fila-rolavel, textarea')
    toque.current = livre ? { x: t.clientX, y: t.clientY, t: e.timeStamp } : null
  }
  const fim = (e: TouchEvent) => {
    const i = toque.current
    toque.current = null
    if (!i || e.touches.length) return
    const dx = e.changedTouches[0].clientX - i.x
    const dy = e.changedTouches[0].clientY - i.y
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 2.2 && e.timeStamp - i.t < 700) folhear(dx < 0 ? 'frente' : 'tras')
  }

  return (
    <div className="ficha" onTouchStart={inicio} onTouchEnd={fim} onTouchCancel={() => { toque.current = null }}>
      <div className="ficha-barra">
        <button type="button" className="botao-icone" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
        <span className="numeros texto-suave">{id} de {TOTAL_CARTAS}</span>
        <button type="button" className="ficha-atalho" onClick={irParaCombinacoes}>Combinações</button>
        <button type="button" className="botao-icone" aria-label={p.favorita ? 'Tirar das favoritas' : 'Guardar nas favoritas'} aria-pressed={p.favorita}
          onClick={() => acoes.favoritar(id)}><Icone nome={p.favorita ? 'estrelaCheia' : 'estrela'} /></button>
      </div>

      <article className="pagina ficha-livro" key={id} data-sentido={sentido ?? undefined}>
        <div className="ficha-prancha" data-polaridade={c.polaridade}>
          <div className="ficha-arte"><CartaVisual id={id} tamanho="g" /></div>
          <nav className="ficha-folhear ficha-so-larga" aria-label="Folhear o baralho"><Folhear {...{ anterior, proxima, folhear }} /></nav>
        </div>

        <div className="ficha-texto">
          <header>
            <h1 className="ficha-nome">{c.nome}</h1>
            <p className="ficha-palavras">{c.palavrasChave.join(', ')}</p>
          </header>

          {/* a capitular só quando a primeira palavra é uma letra: "As" e "Os" ficariam partidos */}
          <p className="ficha-essencia" data-capitular={/^\p{L}\s/u.test(c.essencia) || undefined}>{c.essencia}</p>

          <aside className="ficha-imagem">
            <Flor tamanho={30} cor="var(--apoio)" miolo="var(--fundo)" />
            <div>
              <h2 className="titulo-3">Para lembrar pela imagem</h2>
              <p>{c.simbolo}</p>
            </div>
          </aside>

          <section>
            <h2 className="titulo-2">Em cada assunto</h2>
            <div className="fila-rolavel ficha-temas" role="group" aria-label="Assunto">
              {TEMAS.map((t) => <Chip key={t.id} tema={t.id} icone={t.id} ativo={t.id === tema} onClick={() => setTema(t.id)}>{t.nome}</Chip>)}
            </div>
            {/* os cinco textos ocupam o mesmo lugar: trocar de assunto não empurra a página */}
            <div className="ficha-tema">
              {TEMAS.map((t) => (
                <div key={t.id} className="campo-tema" data-tema={t.id} hidden={t.id !== tema}>
                  <h3>{t.nome}</h3>
                  <p className="texto-grande">{c.temas[t.id]}</p>
                  {t.id === 'saude' && <p className="pequeno">Leitura simbólica. Para o corpo, procure um profissional de saúde.</p>}
                </div>
              ))}
            </div>
          </section>

          <section className="ficha-simnao">
            <h2 className="titulo-2">Numa pergunta de sim ou não</h2>
            <SimNao valor={c.simNao} texto={c.simNaoTexto} />
          </section>

          <section className="ficha-luz">
            <div className="ficha-conselho">
              <Icone nome="conselho" tamanho={26} />
              <h2 className="titulo-3">Conselho</h2>
              <p>{c.conselho}</p>
            </div>
            <div className="ficha-sombra">
              <Icone nome="sombra" tamanho={26} />
              <h2 className="titulo-3">Sombra</h2>
              <p>{c.sombra}</p>
            </div>
          </section>

          <dl className="ficha-dados">
            <div><Icone nome="pessoa" /><dt>Pessoa</dt><dd>{c.pessoa}</dd></div>
            <div><Icone nome="tempo" /><dt>Tempo</dt><dd>{c.tempo}</dd></div>
            <div><Icone nome="cartas" /><dt>No baralho</dt>
              <dd>{TOM[c.polaridade]}. {c.naipe.valor} de {NAIPES[c.naipe.simbolo]}.{c.outrosNomes.length > 0 && ` Também chamada de ${lista(c.outrosNomes)}.`}</dd>
            </div>
          </dl>

          <Combinacoes id={id} />

          <section className="ficha-variacoes">
            <h2 className="titulo-2">Entre as tradições</h2>
            <p>{c.variacoes}</p>
          </section>

          <section className="superficie ficha-nota">
            <CampoSalvo rotulo={<span className="titulo-2">Minha anotação</span>} valor={p.nota} aoSalvar={(nota) => acoes.anotar(id, nota)}
              placeholder="O que esta carta diz para você?" />
          </section>

          <Botao largo className="ficha-estudada" variante={p.estudada ? 'suave' : 'principal'} icone={p.estudada ? 'certo' : undefined} aria-pressed={p.estudada}
            onClick={() => acoes.marcarEstudada(id)}>{p.estudada ? 'Carta estudada' : 'Marcar como estudada'}</Botao>

          <nav className="ficha-folhear ficha-so-estreita" aria-label="Folhear o baralho"><Folhear {...{ anterior, proxima, folhear }} /></nav>
        </div>
      </article>
    </div>
  )
}

function irParaCombinacoes() {
  const titulo = document.getElementById('ficha-combinacoes')!
  titulo.focus({ preventScroll: true })
  titulo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

const lista = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ou ${xs.at(-1)}`)

function Folhear({ anterior, proxima, folhear }: { anterior: number; proxima: number; folhear: (para: 'frente' | 'tras') => void }) {
  return (
    <>
      <button type="button" onClick={() => folhear('tras')} aria-label={`Carta anterior: ${carta(anterior).nome}`}>
        <Icone nome="voltar" /><span>{carta(anterior).nomeCurto}</span>
      </button>
      <button type="button" onClick={() => folhear('frente')} aria-label={`Próxima carta: ${carta(proxima).nome}`}>
        <span>{carta(proxima).nomeCurto}</span><Icone nome="avancar" />
      </button>
    </>
  )
}

function Combinacoes({ id }: { id: number }) {
  const c = carta(id)
  const [todas, setTodas] = useState(false)
  const resto = c.combinacoes.length - COMBOS_A_VISTA
  const visiveis = todas || resto <= 1 ? c.combinacoes : c.combinacoes.slice(0, COMBOS_A_VISTA)
  return (
    <section>
      <h2 id="ficha-combinacoes" tabIndex={-1} className="titulo-2">Quando vem antes de outra</h2>
      <p className="texto-suave ficha-combos-guia">A primeira carta abre o assunto e a segunda completa. Toque numa dupla para ler inteira.</p>
      <ul className="ficha-combos">
        {visiveis.map((x) => (
          <li key={x.com}>
            <button type="button" className="ficha-combo" onClick={() => ir(`combinar-${id}-${x.com}`)}>
              <span className="ficha-dupla"><CartaVisual id={id} /><CartaVisual id={x.com} /></span>
              <span className="ficha-combo-texto">
                <span className="titulo-3">{x.titulo}</span>
                <span className="pequeno texto-suave">{c.nomeCurto} e {carta(x.com).nomeCurto}</span>
                <span className="ficha-combo-frase">{x.texto}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="ficha-combos-acoes">
        {visiveis.length < c.combinacoes.length && <Botao variante="suave" onClick={() => setTodas(true)}>Ver mais {resto} duplas</Botao>}
        <Botao variante="texto" icone="combinar" onClick={() => ir(`combinar-${id}`)}>Combinar com outra carta</Botao>
      </div>
    </section>
  )
}
