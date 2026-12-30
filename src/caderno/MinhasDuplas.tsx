import { useState } from 'react'
import type { Dupla } from '../types'
import { carta } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { FormDupla } from './FormDupla'
import './caderno.css'

const nomes = (d: Pick<Dupla, 'a' | 'b'>) => `${carta(d.a).nomeCurto} e ${carta(d.b).nomeCurto}`

/** Uma combinação anotada, com editar e apagar. */
export function ItemDupla({ d, semCartas }: { d: Dupla; /** as cartas já estão na tela */ semCartas?: boolean }) {
  const [editando, setEditando] = useState(false)
  return (
    <article className="cad-item" data-dupla={!semCartas || undefined}>
      {!semCartas && <span className="cad-par" aria-hidden="true"><CartaVisual id={d.a} /><CartaVisual id={d.b} /></span>}
      <div className="cad-item-texto">
        <h3>{nomes(d)}</h3>
        {semCartas && d.categoria && <span className="pequeno texto-suave">{d.categoria}</span>}
        <p className="cad-escrito">{d.texto}</p>
      </div>
      <div className="cad-item-acoes">
        <button type="button" className="botao-icone" aria-label={`Editar ${nomes(d)}`} onClick={() => setEditando(true)}><Icone nome="lapis" tamanho={20} /></button>
        <button type="button" className="botao-icone" aria-label={`Apagar ${nomes(d)}`} onClick={() => avisar('Combinação apagada.', { desfazer: acoes.apagarDupla(d.id) })}><Icone nome="lixeira" tamanho={20} /></button>
      </div>
      {editando && <FormDupla dupla={d} aoFechar={() => setEditando(false)} />}
    </article>
  )
}

/** Na tela de combinar: o que ela já anotou deste par, nas duas ordens. */
export function MinhasDuplas({ a, b }: { a: number; b: number }) {
  const minhas = useEstado((e) => e.duplas.filter((d) => (d.a === a && d.b === b) || (d.a === b && d.b === a)))
  const [nova, setNova] = useState(false)
  return (
    <section className="cad-minhas" aria-label="Minhas anotações desta combinação">
      {minhas.map((d) => <ItemDupla key={d.id} d={d} semCartas />)}
      <Botao variante={minhas.length ? 'texto' : 'suave'} icone="lapis" onClick={() => setNova(true)}>{minhas.length ? 'Anotar mais' : 'Anotar esta combinação'}</Botao>
      {nova && <FormDupla par={[a, b]} aoFechar={() => setNova(false)} />}
    </section>
  )
}
