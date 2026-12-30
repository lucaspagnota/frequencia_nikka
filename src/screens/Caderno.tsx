import { useMemo, useState, type ReactNode } from 'react'
import type { Metodo, RegistroTiragem } from '../types'
import { FormDupla } from '../caderno/FormDupla'
import { FormMetodo } from '../caderno/FormMetodo'
import { FormTiragem } from '../caderno/FormTiragem'
import { ItemDupla } from '../caderno/MinhasDuplas'
import { abrirCarta } from '../estudo/aba'
import { CAMPOS, categoriasDe, cheio, quantosCheios } from '../lib/anotacoes'
import { carta, CARTAS, normalizar, TOTAL_CARTAS } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { voltar } from '../lib/rota'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone, type NomeIcone } from '../ui/Icone'
import { dataDe, Item } from './Diario'
import '../caderno/caderno.css'

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const ehReal = (r: { tipo: string }): r is RegistroTiragem => r.tipo === 'tiragem' && (r as RegistroTiragem).externa

/** O caderno dela: tudo o que é escrito por ela mora aqui. */
export function Caderno({ parte }: { parte?: string }) {
  switch (parte) {
    case 'cartas': return <Cartas />
    case 'duplas': return <Duplas />
    case 'metodos': return <Metodos />
    case 'tiragens': return <Tiragens />
    default: return <Capa />
  }
}

function Capa() {
  const n = useEstado((e) => ({
    cartas: CARTAS.filter((c) => quantosCheios(e.progresso[c.id]) > 0).length, duplas: e.duplas.length, metodos: e.metodos.length,
    tiragens: e.diario.filter(ehReal).length, esperam: e.diario.filter((r) => ehReal(r) && r.retorno === null).length,
  }))
  const parte = (rota: string, icone: NomeIcone, nome: string, resumo: string, tema: string) => (
    <a className="cad-parte" href={`#${rota}`} data-tema={tema}>
      <Icone nome={icone} tamanho={30} /><strong>{nome}</strong><span>{resumo}</span>
    </a>
  )
  return (
    <div className="pagina">
      <h1 className="titulo-1">Caderno</h1>
      <nav className="cad-capa" aria-label="Partes do caderno">
        <a className="cad-parte cad-parte-cartas" href="#caderno-cartas" data-tema="espiritual">
          <span className="cad-leque" aria-hidden="true">{[31, 32, 16].map((id) => <CartaVisual key={id} id={id} />)}</span>
          <span><strong>Cartas</strong><span>Significado geral, amor, trabalho e financeiro</span>
            <span className="numeros">{n.cartas} de {TOTAL_CARTAS} começadas</span></span>
        </a>
        {parte('caderno-duplas', 'combinar', 'Combinações', n.duplas ? contar(n.duplas, 'anotada', 'anotadas') : 'Duas cartas juntas', 'amor')}
        {parte('caderno-metodos', 'cortar', 'Métodos', n.metodos ? contar(n.metodos, 'guardado', 'guardados') : 'Jeitos de tirar', 'trabalho')}
        {parte('caderno-tiragens', 'tirar', 'Minhas tiragens', n.esperam ? `${n.esperam} sem resposta` : n.tiragens ? contar(n.tiragens, 'guardada', 'guardadas') : 'Aconteceu ou não?', 'dinheiro')}
        {parte('treino', 'treino', 'Treinar', 'Com o que você anotou', 'saude')}
      </nav>
    </div>
  )
}

function Topo({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="cad-topo">
      <button type="button" className="botao-icone" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
      <h1 className="titulo-2">{titulo}</h1>
      {children}
    </header>
  )
}

const Vazio = ({ titulo, children }: { titulo: string; children: ReactNode }) => <div className="cad-vazio"><h2 className="titulo-2">{titulo}</h2><p className="texto-suave">{children}</p></div>

/* Cartas ----------------------------------------------------------------- */
type FiltroCartas = 'todas' | 'falta' | 'completas'
let filtroCartas: FiltroCartas = 'todas'

function Cartas() {
  const progresso = useEstado((e) => e.progresso)
  const [filtro, setFiltro] = useState(filtroCartas)
  const trocar = (f: FiltroCartas) => { filtroCartas = f; setFiltro(f) }
  const completa = (id: number) => quantosCheios(progresso[id]) === CAMPOS.length
  const lista = CARTAS.filter((c) => filtro === 'todas' || completa(c.id) === (filtro === 'completas'))
  return (
    <div className="pagina">
      <Topo titulo="Minhas cartas" />
      <div className="fila-rolavel" role="group" aria-label="Mostrar">
        <Chip ativo={filtro === 'todas'} onClick={() => trocar('todas')}>Todas</Chip>
        <Chip ativo={filtro === 'falta'} onClick={() => trocar('falta')}>Falta completar</Chip>
        <Chip ativo={filtro === 'completas'} onClick={() => trocar('completas')}>Completas</Chip>
      </div>
      {lista.length ? (
        <ul className="grade-cartas cad-grade">
          {lista.map(({ id, nome }) => {
            const falta = CAMPOS.find((c) => !cheio(progresso[id], c.id))
            const feitos = CAMPOS.filter((c) => cheio(progresso[id], c.id))
            return (
              <li key={id}>
                <CartaVisual id={id} onClick={() => abrirCarta(id, falta?.id)} rotulo={`${id}, ${nome}. ${feitos.length ? `Anotado: ${feitos.map((c) => c.nome).join(', ')}` : 'Nada anotado'}`} />
                <span className="cad-marcas" aria-hidden="true">{CAMPOS.map((c) => <i key={c.id} data-cheio={cheio(progresso[id], c.id) || undefined}>{c.nome[0]}</i>)}</span>
              </li>
            )
          })}
        </ul>
      ) : filtro === 'completas'
        ? <Vazio titulo="Nenhuma completa ainda">Uma carta fica completa quando tem o geral, o amor, o trabalho e o financeiro.</Vazio>
        : <Vazio titulo="Todas completas">As 36 cartas já têm tudo escrito por você.</Vazio>}
      <p className="pequeno texto-suave cad-legenda">G geral, A amor, T trabalho, F financeiro</p>
    </div>
  )
}

/* Combinações ------------------------------------------------------------ */
const SEM = 'Sem categoria'

function Duplas() {
  const duplas = useEstado((e) => e.duplas)
  const [filtro, setFiltro] = useState('')
  const [busca, setBusca] = useState('')
  const [nova, setNova] = useState(false)
  const grupos = useMemo(() => {
    const termos = normalizar(busca).split(' ').filter(Boolean)
    const achadas = duplas.filter((d) => {
      const tudo = normalizar(`${carta(d.a).nome} ${carta(d.b).nome} ${d.texto} ${d.categoria}`)
      return termos.every((t) => tudo.includes(t))
    })
    return [...categoriasDe(duplas), SEM]
      .map((nome) => ({ nome, itens: achadas.filter((d) => normalizar(d.categoria) === (nome === SEM ? '' : normalizar(nome))).sort((x, y) => x.a - y.a || x.b - y.b) }))
      .filter((g) => g.itens.length)
  }, [duplas, busca])
  // a categoria filtrada pode ter ficado vazia depois de apagar ou editar
  const ativo = grupos.some((g) => g.nome === filtro) ? filtro : ''
  return (
    <div className="pagina">
      <Topo titulo="Combinações"><Botao icone="mais" onClick={() => setNova(true)}>Nova</Botao></Topo>
      {duplas.length > 5 && (
        <div className="campo-busca cad-busca"><Icone nome="busca" tamanho={21} />
          <input className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" placeholder="Carta ou palavra" aria-label="Buscar combinação" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
      )}
      {grupos.length > 1 && (
        <div className="fila-rolavel" role="group" aria-label="Categoria">
          <Chip ativo={!ativo} onClick={() => setFiltro('')}>Todas</Chip>
          {grupos.map((g) => <Chip key={g.nome} ativo={ativo === g.nome} onClick={() => setFiltro(g.nome)}>{g.nome}</Chip>)}
        </div>
      )}
      {grupos.filter((g) => !ativo || g.nome === ativo).map((g) => (
        <section key={g.nome} className="cad-grupo">
          <h2 className="titulo-3">{g.nome} <span className="texto-suave numeros">{g.itens.length}</span></h2>
          <ul className="cad-lista">{g.itens.map((d) => <li key={d.id}><ItemDupla d={d} /></li>)}</ul>
        </section>
      ))}
      {!duplas.length && <Vazio titulo="Seu catálogo de combinações">Guarde aqui o que duas cartas dizem juntas. Se quiser, separe por amor, trabalho, financeiro ou uma categoria sua.</Vazio>}
      {duplas.length > 0 && !grupos.length && <p className="texto-suave cad-vazio">Nenhuma combinação com essa palavra.</p>}
      {nova && <FormDupla aoFechar={() => setNova(false)} />}
    </div>
  )
}

/* Métodos ---------------------------------------------------------------- */
function Metodos() {
  const metodos = useEstado((e) => e.metodos)
  const [form, setForm] = useState<{ tipo: 'metodo' | 'tiragem'; m?: Metodo } | null>(null)
  const fechar = () => setForm(null)
  return (
    <div className="pagina">
      <Topo titulo="Métodos de tiragem"><Botao icone="mais" onClick={() => setForm({ tipo: 'metodo' })}>Novo</Botao></Topo>
      {metodos.length ? (
        <ul className="cad-lista">
          {metodos.map((m) => (
            <li key={m.id}>
              <details className="cad-metodo">
                <summary><span><strong>{m.nome}</strong><span className="texto-suave">{m.posicoes.length ? contar(m.posicoes.length, 'carta', 'cartas') : 'Quantas cartas quiser'}</span></span><Icone nome="avancar" tamanho={22} /></summary>
                <div className="cad-metodo-corpo">
                  {m.como && <p className="cad-escrito">{m.como}</p>}
                  {m.posicoes.some(Boolean) && <ol>{m.posicoes.map((p, i) => <li key={i}><span className="numeros">{i + 1}</span>{p || `Carta ${i + 1}`}</li>)}</ol>}
                  <div className="fila">
                    <Botao icone="tirar" onClick={() => setForm({ tipo: 'tiragem', m })}>Registrar tiragem</Botao>
                    <Botao variante="suave" icone="lapis" onClick={() => setForm({ tipo: 'metodo', m })}>Editar</Botao>
                    <Botao variante="texto" icone="lixeira" onClick={() => avisar('Método apagado.', { desfazer: acoes.apagarMetodo(m.id) })}>Apagar</Botao>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : <Vazio titulo="Seus jeitos de tirar as cartas">Guarde cada método com o passo a passo e o que cada carta mostra. Depois, use na hora de registrar uma tiragem.</Vazio>}
      {form?.tipo === 'metodo' && <FormMetodo metodo={form.m} aoFechar={fechar} />}
      {form?.tipo === 'tiragem' && <FormTiragem metodo={form.m} aoFechar={fechar} />}
    </div>
  )
}

/* Tiragens da vida real -------------------------------------------------- */
const FILTROS = [
  { id: 'todas', nome: 'Todas', serve: () => true }, { id: 'espera', nome: 'Sem resposta', serve: (r: RegistroTiragem) => r.retorno === null },
  { id: 'sim', nome: 'Aconteceu', serve: (r: RegistroTiragem) => r.retorno === 'confirmou' }, { id: 'parte', nome: 'Em parte', serve: (r: RegistroTiragem) => r.retorno === 'parte' },
  { id: 'nao', nome: 'Não aconteceu', serve: (r: RegistroTiragem) => r.retorno === 'nao' },
]
let filtroTiragens = 'todas'

function Tiragens() {
  const reais = useEstado((e) => e.diario.filter(ehReal))
  const [filtro, setFiltro] = useState(filtroTiragens)
  const [nova, setNova] = useState(false)
  const f = FILTROS.find((x) => x.id === filtro)!
  const lista = reais.filter(f.serve).sort((a, b) => dataDe(b).localeCompare(dataDe(a)) || b.criadoEm - a.criadoEm)
  return (
    <div className="pagina">
      <Topo titulo="Minhas tiragens"><Botao icone="mais" onClick={() => setNova(true)}>Nova</Botao></Topo>
      {reais.length > 0 && (
        <div className="fila-rolavel" role="group" aria-label="Mostrar">
          {FILTROS.map((x) => <Chip key={x.id} ativo={x.id === filtro} onClick={() => { filtroTiragens = x.id; setFiltro(x.id) }}>{x.nome}</Chip>)}
        </div>
      )}
      {lista.length > 0 && <ul className="cad-lista">{lista.map((r) => <li key={r.id}><Item r={r} comData /></li>)}</ul>}
      {!reais.length && <Vazio titulo="As tiragens que você faz com o seu baralho">Anote a pergunta, as cartas, a sua interpretação e a data. Depois, volte e marque se aconteceu.</Vazio>}
      {reais.length > 0 && !lista.length && <p className="texto-suave cad-vazio">Nenhuma tiragem aqui.</p>}
      {nova && <FormTiragem aoFechar={() => setNova(false)} />}
    </div>
  )
}
