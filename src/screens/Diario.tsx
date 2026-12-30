import { useMemo, useState, type CSSProperties } from 'react'
import type { Registro, Retorno } from '../types'
import { carta } from '../lib/cartas'
import { hoje, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { TIRAGENS } from '../lib/tiragens'
import { Botao } from '../ui/Botao'
import { CartaVisual, Verso } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone, type NomeIcone } from '../ui/Icone'
import { useNoTopo } from './comum'
import './Diario.css'

export const RETORNOS: { valor: Retorno; nome: string; icone: NomeIcone }[] = [
  { valor: 'confirmou', nome: 'Aconteceu', icone: 'certo' },
  { valor: 'parte', nome: 'Em parte', icone: 'parcial' },
  { valor: 'nao', nome: 'Não aconteceu', icone: 'errado' },
]

export const dataDe = (r: Registro): string => r.data ?? hoje(new Date((r as { criadoEm: number }).criadoEm))
/** Meio-dia local: a data nunca escorrega para o dia vizinho. */
export const comoData = (data: string): Date => new Date(`${data}T12:00:00`)
export const nomeDe = (r: Registro): string =>
  r.tipo === 'dia' ? carta(r.carta).nome : r.metodo?.nome ?? (r.externa && r.tiragem === 'livre' ? 'Minha tiragem' : (TIRAGENS.find((t) => t.id === r.tiragem)?.nome ?? 'Tiragem'))

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const mesDe = (data: string) => {
  const d = comoData(data)
  return maiuscula(d.toLocaleDateString('pt-BR', d.getFullYear() === new Date().getFullYear() ? { month: 'long' } : { month: 'long', year: 'numeric' }))
}

type Filtro = 'tudo' | 'dia' | 'tiragem'
let filtroGuardado: Filtro = 'tudo'

export function Diario() {
  useNoTopo()
  const diario = useEstado((e) => e.diario)
  const visual = useEstado((e) => e.ajustes.visual)
  const [filtro, setFiltro] = useState<Filtro>(filtroGuardado)
  const trocar = (f: Filtro) => { filtroGuardado = f; setFiltro(f) }

  const meses = useMemo(() => {
    const lista = diario
      .filter((r) => filtro === 'tudo' || r.tipo === filtro)
      .map((r) => ({ r, data: dataDe(r) }))
      .sort((x, y) => y.data.localeCompare(x.data) || y.r.criadoEm - x.r.criadoEm)
    const grupos = new Map<string, Map<string, Registro[]>>()
    for (const { r, data } of lista) {
      const mes = grupos.get(data.slice(0, 7)) ?? grupos.set(data.slice(0, 7), new Map()).get(data.slice(0, 7))!
      mes.set(data, [...(mes.get(data) ?? []), r])
    }
    return [...grupos]
  }, [diario, filtro])

  if (!diario.length) {
    return (
      <div className="pagina">
        <h1 className="titulo-1">Diário</h1>
        <div className="diario-vazio">
          <div className="diario-leque" aria-hidden="true">
            {[-16, 0, 16].map((g) => <span key={g} style={{ rotate: `${g}deg` }}><Verso /></span>)}
          </div>
          <h2 className="titulo-2">Sua história com as cartas começa aqui</h2>
          <p className="texto-suave">Guarde a carta do dia e as tiragens. Depois, volte para contar o que se confirmou. É assim que se aprende.</p>
          <div className="pilha" style={{ '--vao': 'var(--e2)' } as CSSProperties}>
            <Botao icone="tirar" onClick={() => ir('tirar')}>Fazer uma tiragem</Botao>
            <Botao variante="suave" icone="hoje" onClick={() => ir('hoje')}>Ver a carta de hoje</Botao>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="pagina">
      <div className="diario-topo">
        <h1 className="titulo-1">Diário</h1>
        {/* na versão 2 a carta de hoje tem lugar próprio no menu */}
        {visual !== 2 && <Botao variante="texto" icone="hoje" onClick={() => ir('hoje')}>Carta de hoje</Botao>}
      </div>
      <div className="fila-rolavel diario-filtro" role="group" aria-label="Mostrar">
        <Chip ativo={filtro === 'tudo'} onClick={() => trocar('tudo')}>Tudo</Chip>
        <Chip ativo={filtro === 'dia'} onClick={() => trocar('dia')}>Cartas do dia</Chip>
        <Chip ativo={filtro === 'tiragem'} onClick={() => trocar('tiragem')}>Tiragens</Chip>
      </div>
      {!meses.length && (
        <div className="diario-nada">
          <p className="texto-suave">{filtro === 'dia' ? 'Nenhuma carta do dia guardada ainda.' : 'Nenhuma tiragem guardada ainda.'}</p>
          <Botao variante="suave" onClick={() => ir(filtro === 'dia' ? 'hoje' : 'tirar')}>{filtro === 'dia' ? 'Ver a carta de hoje' : 'Fazer uma tiragem'}</Botao>
        </div>
      )}
      {meses.map(([chave, dias]) => (
        <section key={chave} className="diario-mes">
          <h2 className="titulo-2">{mesDe(`${chave}-01`)}</h2>
          <ol>
            {[...dias].map(([data, registros]) => (
              <li key={data} className="diario-dia">
                <time dateTime={data} data-hoje={data === hoje() || undefined}>
                  <strong className="numeros">{Number(data.slice(8))}</strong>
                  <span>{data === hoje() ? 'hoje' : comoData(data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                </time>
                <ul>{registros.map((r) => <li key={r.id}><Item r={r} /></li>)}</ul>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

export function Item({ r, comData }: { r: Registro; comData?: boolean }) {
  const ids = r.tipo === 'dia' ? [r.carta] : r.cartas
  const limite = ids.length > 5 ? 4 : 5
  const trecho = r.tipo === 'dia' ? r.reflexao : r.notas || r.retornoTexto
  const retorno = r.tipo === 'tiragem' ? RETORNOS.find((x) => x.valor === r.retorno) : undefined
  return (
    <a className="diario-item" href={`#registro-${r.id}`} data-tipo={r.tipo}>
      <span className="diario-cartas" aria-hidden="true">
        {ids.slice(0, limite).map((id) => <CartaVisual key={id} id={id} />)}
        {ids.length > limite && <span className="diario-mais">+{ids.length - limite}</span>}
      </span>
      <span className="diario-texto">
        <span className="pequeno texto-suave">{comData ? comoData(dataDe(r)).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : r.tipo === 'dia' ? 'Carta do dia' : r.externa ? 'Tiragem na mesa' : 'Tiragem'}</span>
        <strong>{nomeDe(r)}</strong>
        {r.tipo === 'tiragem' && r.pergunta && <span className="diario-trecho">{r.pergunta}</span>}
        {trecho.trim() && <span className="diario-trecho texto-suave">{trecho}</span>}
        {retorno && <span className="diario-retorno" data-retorno={retorno.valor}><Icone nome={retorno.icone} tamanho={18} />{retorno.nome}</span>}
      </span>
    </a>
  )
}
