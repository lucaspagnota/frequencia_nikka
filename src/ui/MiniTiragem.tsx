/** Planta da tiragem em miniatura: papel onde há carta, vazio onde é null. */
export function MiniTiragem({ desenho, altura = 72 }: { desenho: (number | null)[][]; altura?: number }) {
  const [w, h, v] = [10, 15, 3]
  const colunas = Math.max(...desenho.map((f) => f.length), 1)
  const L = colunas * (w + v) - v
  const A = desenho.length * (h + v) - v
  // poucas cartas não viram gigantes: a escala tem um piso de área
  const vbA = Math.max(A, 33)
  const vbL = Math.max(L, 26)
  return (
    <svg viewBox={`${(L - vbL) / 2} ${(A - vbA) / 2} ${vbL} ${vbA}`} height={altura} style={{ width: 'auto', maxWidth: '100%', overflow: 'visible' }} aria-hidden="true" focusable="false">
      {desenho.map((fila, y) => {
        const x0 = (L - (fila.length * (w + v) - v)) / 2
        return fila.map((p, x) => p === null ? null : (
          <g key={`${y}-${x}`} transform={`translate(${x0 + x * (w + v)} ${y * (h + v)})`}>
            <rect width={w} height={h} rx="1.3" fill="var(--papel)" />
            <rect x=".9" y=".9" width={w - 1.8} height={h - 1.8} rx=".7" fill="#262d5e" />
            <circle cx={w / 2} cy={h / 2} r="1.9" fill="var(--ocre)" />
          </g>
        ))
      })}
    </svg>
  )
}
