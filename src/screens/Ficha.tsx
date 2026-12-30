import { useRef, useState } from 'react'
import type { Tema } from '../types'
import { carta, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { temAnotacao } from '../lib/anotacoes'
import { acoes, progressoDe, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { Anotacao, Estudada } from '../estudo/Anotacao'
import { Setas, Trilho } from '../estudo/Folheia'
import { useFolhear } from '../estudo/useFolhear'
import { useVerPronto } from '../estudo/VerPronto'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { Flor, Ramo } from '../ui/Motivos'
import { SimNao } from '../ui/SimNao'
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
  return ehCartaValida(id) ? <Pagina key={id} id={id} /> : <Inexistente />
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
  const favorita = useEstado((e) => progressoDe(e, id).favorita)
  const temNota = useEstado((e) => temAnotacao(e.progresso[id]))
  const folha = useRef<HTMLDivElement>(null)
  const folhear = useFolhear(folha, id, (n) => ir(`carta-${n}`, { substituir: true }))
  const pronto = useVerPronto()

  return (
    <div className="ficha folheavel" ref={folha}>
      <div className="ficha-barra">
        <button type="button" className="botao-icone" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
        <span className="numeros texto-suave">{id} de {TOTAL_CARTAS}</span>
        <button type="button" className="botao-icone" aria-label={favorita ? 'Tirar das favoritas' : 'Guardar nas favoritas'} aria-pressed={favorita}
          onClick={() => acoes.favoritar(id)}><Icone nome={favorita ? 'estrelaCheia' : 'estrela'} /></button>
      </div>

      <article className="ficha-livro" data-nota={temNota || undefined}>
        <div className="ficha-prancha">
          <Setas id={id} folhear={folhear} />
          <div className="ficha-arte"><Trilho id={id}><CartaVisual id={id} tamanho="g" /></Trilho></div>
        </div>
        <div className="ficha-texto acompanha" key={id}>
          <header>
            <h1 className="ficha-nome">{c.nome}</h1>
            <p className="ficha-palavras">{c.palavrasChave.join(', ')}</p>
          </header>
          <Anotacao id={id} classeTexto="ficha-dela"><Estudada id={id} /></Anotacao>
          {pronto.botao}
        </div>
      </article>
      {pronto.mostrar(() => <Pronto id={id} />)}
    </div>
  )
}

/** O significado pesquisado, só para quem pediu. */
function Pronto({ id }: { id: number }) {
  const c = carta(id)
  const [tema, setTema] = useState<Tema>('amor')
  return (
    <div className="pagina ficha-pronto">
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
    </div>
  )
}

const lista = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ou ${xs.at(-1)}`)

function Combinacoes({ id }: { id: number }) {
  const c = carta(id)
  const [todas, setTodas] = useState(false)
  const resto = c.combinacoes.length - COMBOS_A_VISTA
  const visiveis = todas || resto <= 1 ? c.combinacoes : c.combinacoes.slice(0, COMBOS_A_VISTA)
  return (
    <section>
      <h2 className="titulo-2">Quando vem antes de outra</h2>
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
