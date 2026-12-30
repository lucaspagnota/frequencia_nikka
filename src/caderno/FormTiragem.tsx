import { useState } from 'react'
import type { Metodo, RegistroTiragem } from '../types'
import { carta } from '../lib/cartas'
import { acoes, hoje, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { REAL_MAXIMO, tiragemDe } from '../lib/tiragens'
import { dataValida } from '../lib/validarEstado'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Chip } from '../ui/Chip'
import { Icone } from '../ui/Icone'
import { SeletorCarta } from '../ui/SeletorCarta'
import { Campo, Painel } from './Painel'
import { useRascunho } from './useRascunho'

interface Dados { pergunta: string; cartas: number[]; notas: string; data: string; metodo: RegistroTiragem['metodo'] | null }

/** Uma tiragem feita na vida real: pergunta, cartas, interpretação e data. */
export function FormTiragem({ registro: r, metodo, aoFechar }: { registro?: RegistroTiragem; metodo?: Metodo; aoFechar: () => void }) {
  const metodos = useEstado((e) => e.metodos)
  const copia = (m: Metodo) => ({ nome: m.nome, posicoes: m.posicoes })
  const { v, mudar, recuperado, esquecer } = useRascunho<Dados>(`tiragem-${r?.id ?? metodo?.id ?? 'nova'}`, {
    pergunta: r?.pergunta ?? '', cartas: r?.cartas ?? [], notas: r?.notas ?? '', data: r ? (r.data ?? hoje(new Date(r.criadoEm))) : hoje(),
    metodo: r ? (r.metodo ?? null) : metodo ? copia(metodo) : null,
  }, !!r)
  const [em, setEm] = useState<number | null>(null)
  const { cartas } = v
  // as tiragens prontas do app também podem ser corrigidas, e seguem com os nomes delas
  const pronta = r && r.tiragem !== 'livre' && !v.metodo ? tiragemDe(r).posicoes.map((p) => p.nome) : null
  const lugares = v.metodo?.posicoes ?? pronta ?? []
  const nomeDo = (i: number) => lugares[i] || `Carta ${i + 1}`
  const vagas = Math.max(0, lugares.length - cartas.length)
  // um método apagado ou mudado continua na tiragem que o usou
  const opcoes = v.metodo && !metodos.some((m) => m.nome === v.metodo!.nome) ? [v.metodo, ...metodos.map(copia)] : metodos.map(copia)

  const salvar = () => {
    const comum = { pergunta: v.pergunta.trim(), cartas, notas: v.notas.trim(), data: dataValida(v.data) ? v.data : hoje(), metodo: v.metodo ?? undefined }
    if (r) acoes.atualizarTiragem(r.id, { ...comum, tiragem: pronta && pronta.length === cartas.length ? r.tiragem : 'livre' })
    else ir(`registro-${acoes.salvarTiragem({ ...comum, tiragem: 'livre', externa: true }).id}`)
    esquecer()
    aoFechar()
    avisar(r ? 'Tiragem atualizada.' : 'Tiragem guardada. Depois, volte e marque se aconteceu.')
  }
  const escolher = (id: number) => {
    if (em === null) return
    const novas = em < cartas.length ? cartas.with(em, id) : [...cartas, id]
    mudar({ cartas: novas })
    const acabou = em < cartas.length || novas.length >= REAL_MAXIMO || novas.length === lugares.length
    setEm(acabou ? null : novas.length)
  }

  return (
    <Painel titulo={r ? 'Editar tiragem' : 'Nova tiragem'} aoFechar={aoFechar} aoSalvar={salvar} pode={cartas.length > 0} recuperado={recuperado} aoLimpar={esquecer}>
      <Campo rotulo="Pergunta"><textarea className="campo cad-curto" rows={2} value={v.pergunta} placeholder="O que você perguntou às cartas?" autoCapitalize="sentences" onChange={(e) => mudar({ pergunta: e.target.value })} /></Campo>
      {opcoes.length > 0 && (
        <div className="cad-campo">
          <span className="cad-rotulo">Método<small>se usou um dos seus</small></span>
          <div className="fila" role="group" aria-label="Método">
            {opcoes.map((m, i) => <Chip key={i} ativo={v.metodo?.nome === m.nome} onClick={() => mudar({ metodo: v.metodo?.nome === m.nome ? null : m })}>{m.nome}</Chip>)}
          </div>
        </div>
      )}
      <div className="cad-campo">
        <span className="cad-rotulo">Cartas<small>na ordem em que saíram</small></span>
        <ol className="cad-mao">
          {cartas.map((id, i) => <li key={id}><CartaVisual id={id} onClick={() => setEm(i)} rotulo={`${nomeDo(i)}: ${carta(id).nome}. Toque para trocar ou tirar.`} /><span>{nomeDo(i)}</span></li>)}
          {Array.from({ length: vagas || (cartas.length < REAL_MAXIMO ? 1 : 0) }, (_, k) => (
            <li key={`v${k}`}>
              <button type="button" className="cad-vaga" onClick={() => setEm(cartas.length)} aria-label={`Escolher a carta: ${nomeDo(cartas.length + k)}`}><Icone nome="mais" /></button>
              <span>{vagas ? nomeDo(cartas.length + k) : cartas.length ? 'Mais uma' : 'Escolher'}</span>
            </li>
          ))}
        </ol>
      </div>
      <Campo rotulo="Minha interpretação"><textarea className="campo" rows={4} value={v.notas} placeholder="O que as cartas disseram?" autoCapitalize="sentences" onChange={(e) => mudar({ notas: e.target.value })} /></Campo>
      <Campo rotulo="Data"><input className="campo cad-data" type="date" max={hoje()} value={v.data} onChange={(e) => mudar({ data: e.target.value })} /></Campo>
      <SeletorCarta aberta={em !== null} aoFechar={() => setEm(null)} titulo={em === null ? '' : nomeDo(em)} ocupadas={cartas.filter((_, i) => i !== em)} aoEscolher={escolher}
        rodape={em !== null && (em < cartas.length
          ? <Botao variante="suave" icone="lixeira" onClick={() => { mudar({ cartas: cartas.toSpliced(em, 1) }); setEm(null) }}>Tirar esta carta</Botao>
          : cartas.length > 0 && <Botao icone="certo" onClick={() => setEm(null)}>Pronto, {cartas.length === 1 ? '1 carta' : `${cartas.length} cartas`}</Botao>)} />
    </Painel>
  )
}
