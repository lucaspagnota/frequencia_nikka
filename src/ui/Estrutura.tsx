import type { ReactNode } from 'react'
import { useRota } from '../lib/rota'
import { TrocaVersao } from './TrocaVersao'
import { Icone, type NomeIcone } from './Icone'
import { Flor, FolhaDesenho, PetalasFlor } from './Motivos'
import './Estrutura.css'

const AREAS: { rota: string; nome: string; icone: NomeIcone; dentro: string[] }[] = [
  { rota: 'cartas', nome: 'Cartas', icone: 'cartas', dentro: ['carta', 'treino'] },
  { rota: 'caderno', nome: 'Caderno', icone: 'caderno', dentro: [] },
  { rota: 'combinar', nome: 'Combinar', icone: 'combinar', dentro: [] },
  { rota: 'tirar', nome: 'Tirar', icone: 'tirar', dentro: [] },
  { rota: 'diario', nome: 'Diário', icone: 'diario', dentro: ['registro', 'hoje'] },
]

/** Casca do app: topo e barra inferior no celular, trilho lateral a partir de 900 px. `imersiva` esconde o topo e a barra no celular. */
export function Estrutura({ children, imersiva = false }: { children: ReactNode; imersiva?: boolean }) {
  const base = useRota().replace(/^#/, '').split('-')[0] || 'cartas'
  const ativa = (a: (typeof AREAS)[number]) => a.rota === base || a.dentro.includes(base)
  const atual = (sim: boolean) => (sim ? ('page' as const) : undefined)
  return (
    <div className="estrutura" data-imersiva={imersiva || undefined}>
      <header className="topo">
        <a className="marca" href="#cartas">Frequência Nikka</a>
        <TrocaVersao />
        <a className="botao-icone topo-ajustes" href="#ajustes" aria-label="Ajustes" aria-current={atual(base === 'ajustes')}><Icone nome="ajustes" /></a>
      </header>
      <nav className="nav" aria-label="Principal">
        {AREAS.map((a) => (
          <a key={a.rota} className="nav-item" href={`#${a.rota}`} aria-current={atual(ativa(a))}>
            <span className="nav-icone"><Flor tamanho={44} /><Icone nome={a.icone} tamanho={23} /></span>
            <span className="nav-nome">{a.nome}</span>
          </a>
        ))}
      </nav>
      <svg className="trilho-ramo" viewBox="0 0 200 230" fill="none" aria-hidden="true">
        <path d="M100 232C98 190 104 150 96 96M99 190c-22-10-40-26-46-52M101 168c20-8 36-22 44-46" stroke="var(--linha)" strokeWidth="2.200" strokeLinecap="round" />
        {[[100, 206, -6, 1.3], [98, 206, -146, 1.3], [101, 146, -10, 1.1], [100, 146, -140, 1.1], [74, 172, 172, 1.1], [80, 177, 50, 1], [122, 157, 8, 1.1], [120, 158, -100, 1], [98, 120, -20, 1], [97, 120, -130, 1]].map(([x, y, g, e], i) => (
          <FolhaDesenho key={i} x={x} y={y} giro={g} escala={e} cor="var(--linha)" />
        ))}
        <PetalasFlor x={95} y={76} escala={1.7} cor="var(--destaque)" miolo="var(--superficie)" />
        <PetalasFlor x={51} y={124} escala={1} cor="var(--apoio)" miolo="var(--superficie)" giro={-20} />
        <PetalasFlor x={148} y={106} escala={1} cor="var(--apoio)" miolo="var(--superficie)" giro={20} />
      </svg>
      <main className="conteudo" id="conteudo">{children}</main>
    </div>
  )
}
