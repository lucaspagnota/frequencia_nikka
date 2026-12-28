import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Carta, ProgressoCarta } from '../types'
import { buscar, CARTAS } from '../lib/cartas'
import { PROGRESSO_VAZIO, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { Flor, Ramo } from '../ui/Motivos'
import { Progresso } from '../ui/Progresso'
import './Cartas.css'

type Filtro = 'todas' | 'estudar' | 'favoritas' | Carta['polaridade']
const FILTROS: { id: Filtro; nome: string; aceita: (c: Carta, p: Readonly<ProgressoCarta>) => boolean }[] = [
  { id: 'todas', nome: 'Todas', aceita: () => true },
  { id: 'estudar', nome: 'A estudar', aceita: (_, p) => !p.estudada },
  { id: 'favoritas', nome: 'Favoritas', aceita: (_, p) => p.favorita },
  { id: 'positiva', nome: 'Positivas', aceita: (c) => c.polaridade === 'positiva' },
  { id: 'neutra', nome: 'Neutras', aceita: (c) => c.polaridade === 'neutra' },
  { id: 'desafiadora', nome: 'Desafiadoras', aceita: (c) => c.polaridade === 'desafiadora' },
]

/** Onde a pessoa estava ao abrir uma ficha, para voltar ao mesmo ponto. */
let retomar: { y: number; texto: string; filtro: Filtro } | null = null

export function Cartas() {
  const progresso = useEstado((e) => e.progresso)
  const [inicio] = useState(retomar)
  const [texto, setTexto] = useState(inicio?.texto ?? '')
  const [filtro, setFiltro] = useState<Filtro>(inicio?.filtro ?? 'todas')
  const busca = useDeferredValue(texto)

  useLayoutEffect(() => {
    const y = inicio?.y ?? 0
    scrollTo(0, y)
    // ao voltar, o navegador ainda aplica a rolagem que ele mesmo guardou
    const q = requestAnimationFrame(() => scrollTo(0, y))
    return () => cancelAnimationFrame(q)
  }, [inicio])
  useEffect(() => { retomar = null }, [])

  const de = (id: number) => progresso[id] ?? PROGRESSO_VAZIO
  const cartas = useMemo(() => {
    const aceita = FILTROS.find((f) => f.id === filtro)!.aceita
    return buscar(busca).filter((c) => aceita(c, progresso[c.id] ?? PROGRESSO_VAZIO))
  }, [busca, filtro, progresso])
  const estudadas = CARTAS.filter((c) => de(c.id).estudada).length

  const mudar = (f: Filtro) => {
    setFiltro(f)
    // a barra gruda no alto: trocar o filtro leva ao começo do resultado
    const barra = document.querySelector<HTMLElement>('.cartas-grade')
    if (barra && barra.getBoundingClientRect().top < 0) barra.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="pagina cartas">
      <header className="cartas-cabeca">
        <h1 className="titulo-1">Cartas</h1>
        <Botao variante="suave" icone="treino" onClick={() => ir('treino')}>Treinar</Botao>
        <Progresso valor={estudadas} total={36} rotulo={estudadas === 36 ? 'Você estudou o baralho inteiro' : 'Cartas estudadas'} />
      </header>

      <div className="cartas-barra">
        <form className="campo-busca" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
          <Icone nome="busca" tamanho={21} />
          <input className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
            placeholder="Nome ou assunto" aria-label="Buscar carta" value={texto} onChange={(e) => setTexto(e.target.value)} />
          {texto && <button type="button" className="botao-icone cartas-limpar" aria-label="Limpar busca" onClick={() => setTexto('')}><Icone nome="fechar" tamanho={19} /></button>}
        </form>
        <div className="fila-rolavel" role="group" aria-label="Filtrar cartas">
          {FILTROS.map((f) => <Chip key={f.id} ativo={f.id === filtro} onClick={() => mudar(f.id)}>{f.nome}</Chip>)}
        </div>
      </div>

      <p className="so-leitor" role="status">{cartas.length} {cartas.length === 1 ? 'carta' : 'cartas'}</p>
      {cartas.length ? (
        <ul className="grade-cartas cartas-grade">
          {cartas.map((c) => {
            const p = de(c.id)
            return (
              <li key={c.id}>
                <CartaVisual id={c.id}
                  rotulo={[`${c.id}, ${c.nome}`, p.estudada && 'estudada', p.favorita && 'favorita'].filter(Boolean).join(', ')}
                  onClick={() => { retomar = { y: scrollY, texto, filtro }; ir(`carta-${c.id}`) }} />
                {(p.estudada || p.favorita) && (
                  <span className="cartas-marcas" aria-hidden="true">
                    {p.favorita && <span className="cartas-favorita"><Icone nome="estrelaCheia" tamanho={15} /></span>}
                    {p.estudada && <span className="cartas-estudada"><Flor tamanho={19} miolo="var(--papel)" /></span>}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="cartas-vazio">
          <Ramo />
          <p>{
            texto.trim() ? <>Nada encontrado para “{texto.trim()}”{filtro !== 'todas' && ' neste filtro'}.</>
              : filtro === 'favoritas' ? 'Você ainda não tem favoritas. Abra uma carta e toque na estrela.'
              : 'Você já estudou todas. Que tal um treino?'
          }</p>
          {!texto.trim() && filtro === 'estudar'
            ? <Botao icone="treino" onClick={() => ir('treino')}>Treinar agora</Botao>
            : <Botao variante="suave" onClick={() => { setTexto(''); setFiltro('todas') }}>Ver todas as cartas</Botao>}
        </div>
      )}
    </div>
  )
}
