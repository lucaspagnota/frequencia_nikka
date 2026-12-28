/** Motivos botânicos tirados do verso do baralho. Decorativos: use com parcimônia. */
const PETALA = 'M0 1C-6-3-10.5-12-7.5-18.5-6-21.8-2.5-22.5 0-19.8 2.5-22.5 6-21.8 7.5-18.5 10.5-12 6-3 0 1Z'
const FOLHA = 'M0 0C2-7 9-11 19-10 16-2 8 2 0 0Z'

export function PetalasFlor({ x = 0, y = 0, escala = 1, cor, miolo, traco, giro = 0 }: {
  x?: number; y?: number; escala?: number; cor: string; miolo?: string; traco?: string; giro?: number
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={PETALA} transform={`rotate(${a})`} fill={cor} stroke={traco} strokeWidth={traco ? 1.1 : 0} />
      ))}
      {traco && [0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M0-6V-13M-2-6-3.4-11M2-6 3.4-11" transform={`rotate(${a})`} stroke={traco} strokeWidth=".7" strokeLinecap="round" opacity=".55" />
      ))}
      {miolo && <circle r="4.6" fill={miolo} stroke={traco} strokeWidth={traco ? 1.1 : 0} />}
    </g>
  )
}

export function FolhaDesenho({ x = 0, y = 0, giro = 0, escala = 1, cor, traco }: {
  x?: number; y?: number; giro?: number; escala?: number; cor: string; traco?: string
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
      <path d={FOLHA} fill={cor} stroke={traco} strokeWidth={traco ? 1.1 : 0} strokeLinejoin="round" />
      {traco && <path d="M1-.5 15-8" stroke={traco} strokeWidth=".7" opacity=".6" />}
    </g>
  )
}

export function Flor({ tamanho = 24, cor = 'currentColor', miolo }: { tamanho?: number; cor?: string; miolo?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="-23 -23 46 46" aria-hidden="true" focusable="false">
      <PetalasFlor cor={cor} miolo={miolo} />
    </svg>
  )
}

/** Ramo horizontal, para fechar uma seção ou enfeitar um estado vazio. */
export function Ramo({ largura = 160, corFolha = 'var(--texto-suave)', corFlor = 'var(--destaque)' }: {
  largura?: number; corFolha?: string; corFlor?: string
}) {
  return (
    <svg width={largura} viewBox="0 0 160 44" fill="none" aria-hidden="true" focusable="false">
      {[1, -1].map((l) => (
        <g key={l} transform={`translate(80 22) scale(${l} 1)`}>
          <path d="M0 2C26 4 48 2 74-9" stroke={corFolha} strokeWidth="1.6" strokeLinecap="round" />
          {[[24, 3, 0], [41, 1.5, -6], [57, -2.5, -14]].map(([x, y, g]) => (
            <g key={x}>
              <FolhaDesenho x={x} y={y} giro={g} escala={0.75} cor={corFolha} />
              <FolhaDesenho x={x} y={y} giro={g + 62} escala={0.75} cor={corFolha} />
            </g>
          ))}
        </g>
      ))}
      <PetalasFlor x={80} y={22} escala={0.86} cor={corFlor} miolo="var(--apoio)" />
    </svg>
  )
}

/** Sol do verso, chapado. */
export function Sol({ tamanho = 64, cor = 'var(--apoio)' }: { tamanho?: number; cor?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      <RaiosSol cor={cor} />
    </svg>
  )
}

export function RaiosSol({ cor, traco, x = 0, y = 0, escala = 1 }: { cor: string; traco?: string; x?: number; y?: number; escala?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} fill={cor} stroke={traco} strokeWidth={traco ? 1.2 : 0} strokeLinejoin="round">
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 22.5})`} d={i % 2 ? 'M-4-22C-6-28 3-31 0-39 6-32 1-28 4-22Z' : 'M-4.5-22 0-48 4.5-22Z'} />
      ))}
      <circle r="20" />
    </g>
  )
}
