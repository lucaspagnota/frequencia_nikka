import type { SimNao as Valor } from '../types'
import { Flor } from './Motivos'
import './SimNao.css'

const OPCOES: { v: Valor; nome: string }[] = [{ v: 'nao', nome: 'Não' }, { v: 'talvez', nome: 'Talvez' }, { v: 'sim', nome: 'Sim' }]

/** Para onde a carta pende numa pergunta de sim ou não. */
export function SimNao({ valor, texto }: { valor: Valor; texto?: string }) {
  return (
    <div className="simnao" data-valor={valor}>
      <div className="simnao-escala" role="img" aria-label={`Resposta: ${OPCOES.find((o) => o.v === valor)!.nome}`}>
        <svg className="simnao-arco" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M50 10Q150 42 250 10" /></svg>
        {OPCOES.map((o) => (
          <span key={o.v} className="simnao-opcao" data-ativa={o.v === valor || undefined}>
            <span className="simnao-ponto">{o.v === valor ? <Flor tamanho={44} miolo="var(--papel)" /> : null}</span>
            <span className="simnao-nome">{o.nome}</span>
          </span>
        ))}
      </div>
      {texto && <p className="simnao-texto">{texto}</p>}
    </div>
  )
}
