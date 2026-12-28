import type { ReactNode } from 'react'
import type { LeituraPar, Tiragem } from '../types'
import { carta } from '../lib/cartas'
import { gruposTableau, lerTiragem } from '../lib/leitura'
import { CartaVisual } from './Carta'
import { Icone, type NomeIcone } from './Icone'
import './Leitura.css'

export function Origem({ origem }: { origem: LeituraPar['origem'] }) {
  const classica = origem === 'tradicao'
  return (
    <span className="origem-linha">
      <span className="origem" data-origem={origem}>{classica ? 'Dupla clássica' : 'Leitura composta'}</span>
      <span className="pequeno texto-suave">{classica ? 'texto escrito para este par' : 'junta o sentido das cartas'}</span>
    </span>
  )
}

const TEMAS: { chave: 'amor' | 'trabalho' | 'conselho'; nome: string; icone: NomeIcone }[] = [
  { chave: 'amor', nome: 'Amor', icone: 'amor' },
  { chave: 'trabalho', nome: 'Trabalho', icone: 'trabalho' },
  { chave: 'conselho', nome: 'Conselho', icone: 'conselho' },
]

export function Temas({ leitura }: { leitura: Pick<LeituraPar, 'amor' | 'trabalho' | 'conselho'> }) {
  return (
    <dl className="temas">
      {TEMAS.map((t) => (
        <div key={t.chave} data-tema={t.chave === 'conselho' ? undefined : t.chave}>
          <dt><Icone nome={t.icone} tamanho={20} />{t.nome}</dt>
          <dd>{leitura[t.chave]}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ParRecolhido({ par, aberto }: { par: LeituraPar; aberto?: boolean }) {
  return (
    <details className="par" open={aberto}>
      <summary>
        <span className="par-cartas"><CartaVisual id={par.a} /><CartaVisual id={par.b} /></span>
        <span className="par-texto">
          <span className="pequeno texto-suave">{carta(par.a).nomeCurto} e {carta(par.b).nomeCurto}</span>
          <strong>{par.titulo}</strong>
        </span>
        <Icone nome="avancar" tamanho={20} />
      </summary>
      <div className="par-corpo">
        <p>{par.sintese}</p>
        <Temas leitura={par} />
        <Origem origem={par.origem} />
      </div>
    </details>
  )
}

function Bloco({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }) {
  return (
    <section className="leitura-bloco">
      <h3 className="titulo-2">{titulo}</h3>
      {dica && <p className="texto-suave maiuscula">{dica}</p>}
      <div className="leitura-lista">{children}</div>
    </section>
  )
}

function Recolhido({ titulo, dica, quantas, children }: { titulo: string; dica: string; quantas: string; children: ReactNode }) {
  return (
    <details className="grupo">
      <summary>
        <span><strong>{titulo}</strong><span className="pequeno texto-suave">{dica}</span></span>
        <span className="pequeno texto-suave grupo-n">{quantas}</span>
        <Icone nome="avancar" tamanho={22} />
      </summary>
      <div className="leitura-lista">{children}</div>
    </details>
  )
}

const contar = (n: number) => `${n} ${n === 1 ? 'par' : 'pares'}`

const DICA_GRUPO = [
  'As casas do centro mostram o assunto principal.',
  'As pontas da mesa emolduram a leitura.',
  'O que está perto da figura masculina.',
  'O que está perto da figura feminina.',
]

/** Leitura completa de uma tiragem já virada: frase, centro, posições, pares e espelhos. */
export function Leitura({ tiragem, cartas }: { tiragem: Tiragem; cartas: number[] }) {
  if (tiragem.id === 'tableau') return <LeituraTableau cartas={cartas} />
  const { pares, centro, espelhos, frase } = lerTiragem(tiragem, cartas)
  const posicoes = tiragem.posicoes.map((p, i) => (
    <Posicao key={i} nome={p.nome} dica={p.dica} id={cartas[i]} />
  ))
  const c = centro === null ? null : carta(centro)

  return (
    <div className="leitura">
      {frase && (
        <section className="leitura-frase">
          <h3>A frase das cartas</h3>
          <p>{frase}</p>
        </section>
      )}
      {c && cartas.length > 1 && (
        <section className="leitura-centro">
          <CartaVisual id={c.id} />
          <div>
            <h3 className="titulo-2">No centro, {c.nome}</h3>
            <p className="maiuscula">{c.palavrasChave.slice(0, 3).join(', ')}. As outras cartas falam deste assunto.</p>
          </div>
        </section>
      )}
      {cartas.length === 1 ? (
        <Bloco titulo={c?.nome ?? ''} dica={c?.palavrasChave.join(', ')}>
          <p className="texto-grande">{c?.essencia}</p>
          {c && <Temas leitura={{ amor: c.temas.amor, trabalho: c.temas.trabalho, conselho: c.conselho }} />}
        </Bloco>
      ) : cartas.length <= 5 ? (
        <Bloco titulo="Carta por carta">{posicoes}</Bloco>
      ) : null}
      {pares.length > 0 && (
        <Bloco titulo={pares.length === 1 ? 'A dupla' : 'De duas em duas'} dica={pares.length > 1 ? 'Cada carta muda a que vem antes. Toque para abrir.' : undefined}>
          {pares.map((p, i) => <ParRecolhido key={`${p.a}-${p.b}`} par={p} aberto={i === 0} />)}
        </Bloco>
      )}
      {cartas.length > 5 && (
        <Recolhido titulo="Carta por carta" dica="O sentido de cada posição" quantas={`${cartas.length} cartas`}>{posicoes}</Recolhido>
      )}
      {espelhos.length > 0 && (
        <Recolhido titulo="Espelhos" dica="Cartas em lados opostos, que se respondem" quantas={contar(espelhos.length)}>
          {espelhos.map((p) => <ParRecolhido key={`${p.a}-${p.b}`} par={p} />)}
        </Recolhido>
      )}
    </div>
  )
}

function Posicao({ nome, dica, id }: { nome: string; dica: string; id: number }) {
  const c = carta(id)
  return (
    <div className="posicao">
      <CartaVisual id={id} />
      <div>
        <h4><span className="texto-destaque">{nome}</span> {c.nome}</h4>
        <p className="pequeno texto-suave">{dica}</p>
        <p>{c.essencia}</p>
      </div>
    </div>
  )
}

function LeituraTableau({ cartas }: { cartas: number[] }) {
  const fecho = cartas.slice(32)
  return (
    <div className="leitura leitura-tableau">
      <section className="leitura-bloco">
        <h3 className="titulo-2">Por onde começar</h3>
        <p className="texto-suave">São 36 cartas. Leia por grupos, um de cada vez, e toque em qualquer carta da mesa para lembrar o sentido dela.</p>
      </section>
      <div className="grupos">
        {gruposTableau(cartas).map((g, i) => (
          <section className="grupo-aberto" key={g.nome}>
            <h3 className="titulo-3">{g.nome.replace(/ de O /, ' do ').replace(/ de A /, ' da ')}</h3>
            <p className="pequeno texto-suave">{DICA_GRUPO[i]}</p>
            <div className="leitura-lista">{g.pares.map((p) => <ParRecolhido key={`${p.a}-${p.b}`} par={p} />)}</div>
          </section>
        ))}
        <section className="grupo-aberto grupo-fecho">
          <h3 className="titulo-3">Linha final</h3>
          <p className="pequeno texto-suave">As quatro últimas cartas fecham a leitura. Leia juntas.</p>
          <div className="fecho-cartas">{fecho.map((id) => <CartaVisual key={id} id={id} />)}</div>
          <p className="maiuscula">{fecho.map((id) => carta(id).palavrasChave[0]).join(', ')}.</p>
        </section>
      </div>
    </div>
  )
}
