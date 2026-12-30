import { useDeferredValue, useRef, useState, type ReactNode } from 'react'
import { buscar } from '../lib/cartas'
import { CartaVisual } from './Carta'
import { Folha } from './Folha'
import { Icone } from './Icone'
import './SeletorCarta.css'

/** Folha com busca e a grade das 36. Escolher não fecha: quem usa decide (permite escolher várias em seguida). */
export function SeletorCarta({ aberta, aoFechar, aoEscolher, titulo = 'Escolha uma carta', ocupadas, rodape }: {
  aberta: boolean
  aoFechar: () => void
  aoEscolher: (id: number) => void
  titulo?: string
  /** já usadas: aparecem apagadas e não podem ser tocadas */
  ocupadas?: number[]
  rodape?: ReactNode
}) {
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo={titulo} larga rodape={rodape}>
      <Grade aoEscolher={aoEscolher} ocupadas={ocupadas} />
    </Folha>
  )
}

// Separada para a busca recomeçar vazia a cada abertura: a Folha desmonta o conteúdo ao fechar.
function Grade({ aoEscolher, ocupadas = [] }: { aoEscolher: (id: number) => void; ocupadas?: number[] }) {
  const [texto, setTexto] = useState('')
  const campo = useRef<HTMLInputElement>(null)
  const cartas = buscar(useDeferredValue(texto))

  const escolher = (id: number) => {
    aoEscolher(id)
    setTimeout(() => setTexto(''), 340) // depois da saída da folha, para a grade não piscar
  }

  return (
    <div className="seletor">
      <form className="seletor-busca campo-busca" role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const livres = buscar(texto).filter((c) => !ocupadas.includes(c.id))
          if (texto.trim() && livres.length === 1) escolher(livres[0].id)
          else campo.current?.blur()
        }}>
        <Icone nome="busca" tamanho={21} />
        <input ref={campo} className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
          placeholder="Nome ou assunto" aria-label="Buscar carta" value={texto} onChange={(e) => setTexto(e.target.value)} />
        {texto && (
          <button type="button" className="botao-icone seletor-limpar" aria-label="Limpar busca"
            onClick={() => { setTexto(''); campo.current?.focus() }}><Icone nome="fechar" tamanho={19} /></button>
        )}
      </form>
      <p className="so-leitor" role="status">{texto ? `${cartas.length} ${cartas.length === 1 ? 'carta' : 'cartas'}` : ''}</p>
      {cartas.length > 0 ? (
        <ul className="grade-cartas">
          {cartas.map((c) => (
            <li key={c.id}>
              <CartaVisual id={c.id} onClick={() => escolher(c.id)} desabilitada={ocupadas.includes(c.id)}
                rotulo={ocupadas.includes(c.id) ? `${c.id}, ${c.nome}, já escolhida` : undefined} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="seletor-vazio texto-suave">Nenhuma carta com esse termo. Tente o número ou uma palavra mais curta.</p>
      )}
    </div>
  )
}
