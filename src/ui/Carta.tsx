import { useCallback, useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { arte, carta, verso } from '../lib/cartas'
import { FolhaDesenho, PetalasFlor, RaiosSol } from './Motivos'
import './Carta.css'

type Tamanho = 'p' | 'g'

/** Lembra o que já carregou ou faltou, para nada piscar ao trocar de tela. */
const situacao = new Map<string, 'ok' | 'falta'>()
const ouvintes = new Set<() => void>()
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
/** Avisa todas as cartas na tela: a mesma arte pode aparecer várias vezes e só uma delas recebe o evento primeiro. */
function marcar(src: string, s: 'ok' | 'falta') {
  if (situacao.get(src) === s) return
  situacao.set(src, s)
  ouvintes.forEach((f) => f())
}

export interface CartaVisualProps {
  id: number
  tamanho?: Tamanho
  /** true = verso à mostra (carta fechada). Alternar o valor gira em 3D. Sem a prop, só a frente é montada. */
  virada?: boolean
  legenda?: ReactNode
  selecionada?: boolean
  onClick?: () => void
  desabilitada?: boolean
  /** substitui o rótulo lido em voz alta */
  rotulo?: string
  className?: string
  style?: CSSProperties
}

export function CartaVisual({
  id, tamanho = 'p', virada, legenda, selecionada, onClick, desabilitada, rotulo, className = '', style,
}: CartaVisualProps) {
  const dados = carta(id)
  const nome = (tamanho === 'g' ? dados?.nome : dados?.nomeCurto) ?? `Carta ${id}`
  const temVerso = virada !== undefined
  const corpo = useRef<HTMLSpanElement>(null)
  const anterior = useRef(virada)

  // A carta sobe da mesa enquanto gira: a sombra estreita, afasta e volta.
  useEffect(() => {
    if (anterior.current === virada) return
    anterior.current = virada
    const el = corpo.current
    if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tempo = { duration: 720, easing: 'cubic-bezier(.45,.05,.25,1)' }
    el.animate([{ transform: 'none' }, { transform: 'translateY(-5%) scale(1.05)', offset: 0.45 }, { transform: 'none' }], tempo)
    el.querySelector('.carta-sombra')?.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(9%) scaleX(.16)', opacity: 0.5, offset: 0.45 },
        { transform: 'none', opacity: 1 },
      ], tempo)
  }, [virada])

  const conteudo = (
    <>
      <span className="carta-corpo" ref={corpo}>
        <span className="carta-sombra" />
        <span className="carta-giro">
          <span className="carta-face carta-frente" aria-hidden={virada || undefined}>
            <Frente id={id} nome={nome} tamanho={tamanho} />
          </span>
          {temVerso && <span className="carta-face carta-tras"><FaceVerso tamanho={tamanho} /></span>}
        </span>
      </span>
      {legenda != null && <span className="carta-legenda">{legenda}</span>}
    </>
  )
  const classe = `carta carta-${tamanho} ${temVerso ? 'carta-3d' : ''} ${className}`
  const texto = rotulo ?? (virada ? 'Carta fechada' : `${id}, ${dados?.nome ?? nome}`)
  const comum = { className: classe, style, 'data-carta': id, 'data-virada': virada || undefined, 'data-selecionada': selecionada || undefined }

  return onClick ? (
    <button type="button" {...comum} onClick={onClick} disabled={desabilitada} aria-pressed={selecionada}
      aria-label={typeof legenda === 'string' ? `${legenda}: ${texto}` : texto}>
      {conteudo}
    </button>
  ) : (
    <span {...comum} role={legenda == null ? 'img' : 'group'} aria-label={texto}>{conteudo}</span>
  )
}

export function Verso({ tamanho = 'p', className = '', style }: { tamanho?: Tamanho; className?: string; style?: CSSProperties }) {
  return (
    <span className={`carta carta-${tamanho} ${className}`} style={style} aria-hidden="true">
      <span className="carta-corpo">
        <span className="carta-sombra" />
        <span className="carta-giro"><span className="carta-face"><FaceVerso tamanho={tamanho} /></span></span>
      </span>
    </span>
  )
}

export function FaceVerso({ tamanho }: { tamanho: Tamanho }) {
  return (
    <span className="carta-verso">
      <img src={verso(tamanho)} alt="" draggable={false} decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
    </span>
  )
}

function Frente({ id, nome, tamanho }: { id: number; nome: string; tamanho: Tamanho }) {
  const src = arte(id, tamanho)
  const estado = useSyncExternalStore(ouvir, () => situacao.get(src))
  // imagem que terminou antes de o React ligar os eventos
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.currentSrc) marcar(src, img.naturalWidth ? 'ok' : 'falta')
  }, [src])

  if (estado === 'falta') return <Provisoria id={id} nome={nome} />
  return (
    <>
      <span className="carta-arte">
        <img key={src} ref={ref} src={src} alt="" width={800} height={1160} draggable={false} decoding="async"
          loading={tamanho === 'p' ? 'lazy' : 'eager'} data-pronta={estado === 'ok' || undefined}
          onLoad={() => marcar(src, 'ok')} onError={() => marcar(src, 'falta')} />
        <span className="carta-numero">{id}</span>
      </span>
      <span className="carta-nome">{nome}</span>
    </>
  )
}

const CENAS = [
  { ceu: '#232c5c', monte: '#7c9581', campo: '#c9a055', flor: '#e98a76', sol: '#e2b158', folha: '#93ab8f' },
  { ceu: '#f0c4b1', monte: '#93a68b', campo: '#6f8b74', flor: '#d9604f', sol: '#f7ecd6', folha: '#54735f' },
  { ceu: '#bfcbb4', monte: '#4f6b78', campo: '#2a3566', flor: '#efa08c', sol: '#e0a945', folha: '#8fa88c' },
  { ceu: '#e6bd6f', monte: '#c98268', campo: '#75907a', flor: '#f6ead4', sol: '#d9604f', folha: '#3f5f55' },
]
const TINTA = '#20264b'

/** Carta ainda sem ilustração: uma paisagem de papel recortado, coerente com as artes. */
function Provisoria({ id, nome }: { id: number; nome: string }) {
  const c = CENAS[id % CENAS.length]
  const lado = id % 2 ? 1 : -1
  return (
    <span className="carta-provisoria">
      <svg viewBox="0 0 160 200" aria-hidden="true" focusable="false" fill="none">
        <defs><clipPath id={`arco-${id % CENAS.length}`}><path d="M0 194V78a80 78 0 0 1 160 0v116a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" /></clipPath></defs>
        <g clipPath={`url(#arco-${id % CENAS.length})`}>
          <path fill={c.ceu} d="M0 0h160v200H0Z" />
          <RaiosSol cor={c.sol} traco={TINTA} x={80} y={66} escala={1.12} />
          <g transform={lado < 0 ? 'matrix(-1 0 0 1 160 0)' : undefined}>
            <path fill={c.monte} d="M-4 132C24 112 44 112 70 126s52 6 94-14v92H-4Z" />
            <path fill={c.campo} d="M-4 156c40-20 74-14 100-6s44 4 68-4v60H-4Z" />
          </g>
          <g stroke={TINTA} strokeWidth="1.6" strokeLinecap="round">
            <path d="M80 204V116M80 176C64 168 52 158 48 142M80 178c14-6 26-16 32-32" />
          </g>
          {[[80, 150, -8, 0.9], [80, 150, -140, 0.9], [66, 169, -178, 0.8], [96, 169, 12, 0.8], [51, 152, 160, 0.7], [109, 152, -20, 0.7], [80, 132, -20, 0.7], [80, 132, -128, 0.7], [80, 188, -8, 0.95], [80, 188, -146, 0.95]].map(([x, y, g, e], i) => (
            <FolhaDesenho key={i} x={x} y={y} giro={g} escala={e} cor={c.folha} traco={TINTA} />
          ))}
          <PetalasFlor x={80} y={104} escala={1.25} cor={c.flor} miolo={c.sol === '#f7ecd6' ? '#e2b158' : c.sol} traco={TINTA} />
          <PetalasFlor x={47} y={136} escala={0.68} cor={c.flor} miolo={c.sol === '#f7ecd6' ? '#e2b158' : c.sol} traco={TINTA} giro={-20} />
          <PetalasFlor x={113} y={140} escala={0.68} cor={c.flor} miolo={c.sol === '#f7ecd6' ? '#e2b158' : c.sol} traco={TINTA} giro={24} />
        </g>
      </svg>
      <span className="carta-numero-solto">{id}</span>
      <span className="carta-nome carta-nome-grande">{nome}</span>
    </span>
  )
}
