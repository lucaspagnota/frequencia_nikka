import { useCallback, useState, type CSSProperties, type ReactNode } from 'react'
import type { Registro as Dados, RegistroDia, RegistroTiragem } from '../types'
import { carta } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { tiragemDe } from '../lib/tiragens'
import { FormTiragem } from '../caderno/FormTiragem'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { Leitura } from '../ui/Leitura'
import { Mesa } from '../ui/Mesa'
import { CampoSalvo } from './CampoSalvo'
import { useNoTopo } from './comum'
import { comoData, dataDe, nomeDe, RETORNOS } from './Diario'
import './Registro.css'

export function Registro({ id }: { id: string }) {
  useNoTopo(id)
  const r = useEstado(useCallback((e) => e.diario.find((x) => x.id === id), [id]))
  if (!r) {
    return (
      <div className="pagina registro-ausente">
        <h1 className="titulo-2">Este registro não está mais no diário</h1>
        <Botao icone="diario" onClick={() => ir('diario', { substituir: true })}>Abrir o diário</Botao>
      </div>
    )
  }
  return r.tipo === 'dia' ? <Dia key={r.id} r={r} /> : <Tiragem key={r.id} r={r} />
}

function Topo({ r, children }: { r: Dados; children?: ReactNode }) {
  const quando = comoData(dataDe(r)).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <header className="registro-topo">
      <button type="button" className="botao-icone" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
      <div>
        <h1 className="titulo-2">{nomeDe(r)}</h1>
        <p className="texto-suave">{r.tipo === 'dia' ? 'Carta do dia' : r.externa ? 'Tirada na mesa' : 'Tirada no app'}, {quando}</p>
        {children}
      </div>
    </header>
  )
}

function Apagar({ r }: { r: Dados }) {
  return (
    <Botao variante="texto" icone="lixeira" className="registro-apagar" onClick={() => {
      const desfazer = acoes.apagarRegistro(r.id)
      voltar()
      avisar('Registro apagado.', { desfazer })
    }}>Apagar do diário</Botao>
  )
}

function Dia({ r }: { r: RegistroDia }) {
  const c = carta(r.carta)
  return (
    <div className="pagina">
      <Topo r={r} />
      <div className="registro-dia">
        <CartaVisual id={r.carta} tamanho="g" onClick={() => ir(`carta-${r.carta}`)} rotulo={`Abrir a ficha de ${c.nome}`} />
        <div className="pilha" style={{ '--vao': 'var(--e5)' } as CSSProperties}>
          <section>
            <h2 className="titulo-2">{c.dia.tema}</h2>
            <p className="registro-p">{c.dia.observar}</p>
          </section>
          <section className="superficie">
            <h3 className="registro-rotulo"><Icone nome="conselho" tamanho={20} />Conselho do dia</h3>
            <p>{c.dia.conselho}</p>
          </section>
          <section>
            <p className="texto-grande registro-pergunta">{c.dia.pergunta}</p>
            <CampoSalvo valor={r.reflexao} rotulo="Sua reflexão" placeholder="O que essa carta mostrou no seu dia?" aoSalvar={(reflexao) => acoes.atualizarDia(r.id, { reflexao })} />
          </section>
          <div className="fila">
            <Botao variante="suave" icone="cartas" onClick={() => ir(`carta-${r.carta}`)}>Abrir a ficha</Botao>
            <Apagar r={r} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Tiragem({ r }: { r: RegistroTiragem }) {
  const t = tiragemDe(r)
  const [editando, setEditando] = useState(false)
  const [pronta, setPronta] = useState(false)
  const notas = r.externa
    ? <CampoSalvo valor={r.notas} rotulo="Minha interpretação" placeholder="O que as cartas disseram?" aoSalvar={(x) => acoes.atualizarTiragem(r.id, { notas: x })} />
    : <CampoSalvo valor={r.notas} rotulo="Suas notas" placeholder="O que você percebeu nesta tiragem?" aoSalvar={(x) => acoes.atualizarTiragem(r.id, { notas: x })} />
  return (
    <div className="pagina">
      <Topo r={r}>{r.pergunta && <p className="registro-questao">{r.pergunta}</p>}</Topo>
      <div className="duo registro-duo" data-largo={t.id === 'tableau' || undefined}>
        <Mesa tiragem={t} cartas={r.cartas} />
        <div className="registro-conteudo">
          {r.externa && notas}
          <section className="registro-retorno">
            <h2 className="titulo-2">{r.externa ? 'Aconteceu?' : 'O que aconteceu depois?'}</h2>
            <div className="registro-opcoes" role="group" aria-label="Retorno da tiragem">
              {RETORNOS.map((x) => (
                <button key={x.valor} type="button" data-retorno={x.valor} aria-pressed={r.retorno === x.valor}
                  onClick={() => acoes.atualizarTiragem(r.id, { retorno: r.retorno === x.valor ? null : x.valor })}>
                  <Icone nome={x.icone} />{x.nome}
                </button>
              ))}
            </div>
            {(r.retorno || r.retornoTexto) && (
              <div className="registro-abre">
                <CampoSalvo valor={r.retornoTexto} rotulo="Conte o que se viu" placeholder="Qual carta falou mais claro?" aoSalvar={(retornoTexto) => acoes.atualizarTiragem(r.id, { retornoTexto })} />
              </div>
            )}
          </section>
          {!r.externa && notas}
          {/* na tiragem dela, a leitura do app só aparece para quem pedir */}
          {r.externa && <button type="button" className="ver-pronto registro-pronta" aria-expanded={pronta} onClick={() => setPronta(!pronta)}>{pronta ? 'Esconder leitura pronta' : 'Ver leitura pronta'}<Icone nome="avancar" tamanho={18} /></button>}
          {(!r.externa || pronta) && <Leitura tiragem={t} cartas={r.cartas} />}
          <div className="fila">
            {r.externa && <Botao variante="suave" icone="lapis" onClick={() => setEditando(true)}>Editar tiragem</Botao>}
            <Apagar r={r} />
          </div>
          {editando && <FormTiragem registro={r} aoFechar={() => setEditando(false)} />}
        </div>
      </div>
    </div>
  )
}
