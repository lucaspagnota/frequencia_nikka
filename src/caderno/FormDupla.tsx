import { useState } from 'react'
import type { Dupla } from '../types'
import { acertarCategoria, categoriasDe } from '../lib/anotacoes'
import { carta } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { avisar } from '../ui/Aviso'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { SeletorCarta } from '../ui/SeletorCarta'
import { Campo, Painel } from './Painel'
import { useRascunho } from './useRascunho'

interface Dados { a: number | null; b: number | null; texto: string; categoria: string }

/** Anotar duas cartas juntas. `dupla` edita; `par` já vem com as cartas escolhidas. */
export function FormDupla({ dupla, par, aoFechar }: { dupla?: Dupla; par?: [number, number]; aoFechar: () => void }) {
  const duplas = useEstado((e) => e.duplas)
  const { v, mudar, recuperado, esquecer } = useRascunho<Dados>(`dupla-${dupla?.id ?? (par ? par.join('-') : 'nova')}`,
    { a: dupla?.a ?? par?.[0] ?? null, b: dupla?.b ?? par?.[1] ?? null, texto: dupla?.texto ?? '', categoria: dupla?.categoria ?? '' }, !!dupla)
  const [em, setEm] = useState<'a' | 'b' | null>(null)
  const categorias = categoriasDe(duplas)
  const [nova, setNova] = useState(() => v.categoria !== '' && !categorias.includes(v.categoria))
  const { a, b } = v

  const salvar = () => {
    if (a === null || b === null) return
    acoes.salvarDupla({ id: dupla?.id, a, b, texto: v.texto.trim(), categoria: acertarCategoria(v.categoria, duplas) })
    esquecer()
    aoFechar()
    avisar('Combinação guardada no caderno.')
  }
  const vaga = (qual: 'a' | 'b', nome: string) => {
    const id = v[qual]
    return id === null
      ? <button type="button" className="cad-vaga" onClick={() => setEm(qual)}><Icone nome="mais" /><span>{nome}</span></button>
      : <CartaVisual id={id} onClick={() => setEm(qual)} rotulo={`${nome}: ${carta(id).nome}. Toque para trocar.`} />
  }

  return (
    <Painel titulo={dupla ? 'Editar combinação' : 'Nova combinação'} aoFechar={aoFechar} aoSalvar={salvar} pode={a !== null && b !== null && v.texto.trim() !== ''} recuperado={recuperado} aoLimpar={esquecer}>
      <div className="cad-dupla-cartas">
        {vaga('a', 'Primeira carta')}
        <button type="button" className="botao-icone" aria-label="Inverter a ordem" disabled={a === null && b === null} onClick={() => mudar({ a: b, b: a })}><Icone nome="trocar" /></button>
        {vaga('b', 'Segunda carta')}
      </div>
      <Campo rotulo="O que elas dizem juntas"><textarea className="campo" rows={4} value={v.texto} placeholder="Escreva o significado desta combinação" autoCapitalize="sentences" onChange={(e) => mudar({ texto: e.target.value })} /></Campo>
      <div className="cad-campo">
        <span className="cad-rotulo">Categoria<small>se tiver</small></span>
        <div className="fila" role="group" aria-label="Categoria">
          {categorias.map((c) => <Chip key={c} ativo={!nova && v.categoria === c} onClick={() => { setNova(false); mudar({ categoria: v.categoria === c ? '' : c }) }}>{c}</Chip>)}
          <Chip icone="mais" ativo={nova} onClick={() => { setNova(!nova); mudar({ categoria: '' }) }}>Outra</Chip>
        </div>
        {nova && <input className="campo" autoFocus value={v.categoria} maxLength={40} placeholder="Nome da categoria" aria-label="Nome da nova categoria" autoCapitalize="sentences" onChange={(e) => mudar({ categoria: e.target.value })} />}
      </div>
      <SeletorCarta aberta={em !== null} aoFechar={() => setEm(null)} titulo={em === 'b' ? 'Segunda carta' : 'Primeira carta'} ocupadas={[em === 'a' ? b : a].filter((x) => x !== null)}
        aoEscolher={(id) => { if (em) mudar({ [em]: id }); setEm(em === 'a' && b === null ? 'b' : null) }} />
    </Painel>
  )
}
