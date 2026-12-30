import type { Metodo } from '../types'
import { acoes } from '../lib/estado'
import { REAL_MAXIMO } from '../lib/tiragens'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { Icone } from '../ui/Icone'
import { Campo, Painel } from './Painel'
import { useRascunho } from './useRascunho'

export function FormMetodo({ metodo, aoFechar }: { metodo?: Metodo; aoFechar: () => void }) {
  const { v, mudar, recuperado, esquecer } = useRascunho(`metodo-${metodo?.id ?? 'novo'}`,
    { nome: metodo?.nome ?? '', posicoes: metodo?.posicoes ?? ['', '', ''], como: metodo?.como ?? '' }, !!metodo)
  const n = v.posicoes.length
  const salvar = () => {
    acoes.salvarMetodo({ id: metodo?.id, nome: v.nome.trim(), posicoes: v.posicoes.map((p) => p.trim()), como: v.como.trim() })
    esquecer()
    aoFechar()
    avisar('Método guardado no caderno.')
  }
  return (
    <Painel titulo={metodo ? 'Editar método' : 'Novo método'} aoFechar={aoFechar} aoSalvar={salvar} pode={v.nome.trim() !== ''} recuperado={recuperado} aoLimpar={esquecer}>
      <Campo rotulo="Nome do método"><input className="campo" value={v.nome} placeholder="Por exemplo: Ferradura" autoComplete="off" autoCapitalize="sentences" onChange={(e) => mudar({ nome: e.target.value })} /></Campo>
      <Campo rotulo="Como se faz"><textarea className="campo" rows={4} value={v.como} placeholder="Como embaralhar, cortar, dispor e ler as cartas" autoCapitalize="sentences" onChange={(e) => mudar({ como: e.target.value })} /></Campo>
      <div className="cad-campo">
        <span className="cad-rotulo">O lugar de cada carta<small>se tiver</small></span>
        <ol className="cad-posicoes">
          {v.posicoes.map((p, i) => (
            <li key={i}>
              <span className="numeros" aria-hidden="true">{i + 1}</span>
              <input className="campo" value={p} aria-label={`O que a carta ${i + 1} mostra`} placeholder={['O passado', 'O presente', 'O futuro'][i] ?? 'O que ela mostra'} autoComplete="off" autoCapitalize="sentences"
                onChange={(e) => mudar({ posicoes: v.posicoes.with(i, e.target.value) })} />
              <button type="button" className="botao-icone" aria-label={`Tirar o lugar ${i + 1}`} onClick={() => mudar({ posicoes: v.posicoes.toSpliced(i, 1) })}><Icone nome="fechar" tamanho={19} /></button>
            </li>
          ))}
        </ol>
        {n < REAL_MAXIMO && <Botao variante="suave" icone="mais" onClick={() => mudar({ posicoes: [...v.posicoes, ''] })}>Mais uma carta</Botao>}
      </div>
    </Painel>
  )
}
