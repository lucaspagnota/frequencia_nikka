import { FolhaDesenho, PetalasFlor } from './Motivos'
import './Progresso.css'

/** Um ramo que ganha folhas; completo, floresce. */
export function Progresso({ valor, total, rotulo, unidade = 'cartas' }: { valor: number; total: number; rotulo?: string; unidade?: string }) {
  const n = Math.max(1, Math.min(total, 18))
  const cheio = total > 0 && valor >= total
  const vivas = cheio ? n : valor > 0 ? Math.max(1, Math.floor((valor / total) * n)) : 0
  const passo = 316 / n
  return (
    <div className="progresso">
      {rotulo && <div className="progresso-texto"><span>{rotulo}</span><span className="numeros">{valor} de {total}</span></div>}
      <svg viewBox="0 0 360 44" role="progressbar" aria-label={rotulo ?? 'Progresso'} aria-valuemin={0} aria-valuemax={total} aria-valuenow={valor} aria-valuetext={`${valor} de ${total} ${unidade}`}>
        <path d="M4 22H336" stroke="var(--linha)" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 22H336" stroke="var(--positiva)" strokeWidth="2.4" strokeLinecap="round" pathLength={100} strokeDasharray={`${cheio ? 100 : (vivas * passo + (vivas ? 4 : 0)) / 3.32} 200`} />
        {Array.from({ length: n }, (_, i) => (
          <FolhaDesenho key={i} x={8 + i * passo} y={22} giro={i % 2 ? 62 : -8} escala={0.95} cor={i < vivas ? 'var(--positiva)' : 'var(--linha)'} />
        ))}
        <PetalasFlor x={340} y={22} escala={0.82} cor={cheio ? 'var(--destaque)' : 'var(--linha)'} miolo={cheio ? 'var(--apoio)' : 'var(--fundo)'} />
      </svg>
    </div>
  )
}
