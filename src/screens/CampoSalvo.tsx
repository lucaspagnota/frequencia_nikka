import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useGravacaoFalhou } from '../lib/estado'
import { Icone } from '../ui/Icone'
import './CampoSalvo.css'

/** Área de texto que se grava sozinha: pouco depois de parar de escrever, ao esconder o app e ao sair da tela. Use `key` com o id do que está sendo escrito. */
export function CampoSalvo({ rotulo, valor, aoSalvar, placeholder }: {
  rotulo: ReactNode
  valor: string
  aoSalvar: (texto: string) => void
  placeholder?: string
}) {
  const id = useId()
  const falhou = useGravacaoFalhou()
  const [rascunho, setRascunho] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)
  const pendente = useRef<string | null>(null)
  const tempo = useRef<ReturnType<typeof setTimeout>>(undefined)
  const salvar = useRef(aoSalvar)
  useEffect(() => { salvar.current = aoSalvar })

  const gravar = () => {
    clearTimeout(tempo.current)
    if (pendente.current === null) return
    const texto = pendente.current
    pendente.current = null
    salvar.current(texto)
    setRascunho(null)
    setSalvo(true)
  }

  useEffect(() => {
    const aoEsconder = () => { if (document.visibilityState === 'hidden') gravar() }
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('pagehide', gravar)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('pagehide', gravar)
      gravar()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="campo-salvo">
      <label className="campo-salvo-rotulo" htmlFor={id}>{rotulo}</label>
      <textarea id={id} className="campo" rows={3} placeholder={placeholder} value={rascunho ?? valor} aria-describedby={`${id}-s`}
        onChange={(e) => {
          setRascunho(e.target.value)
          pendente.current = e.target.value
          clearTimeout(tempo.current)
          tempo.current = setTimeout(gravar, 700)
        }}
        onBlur={gravar} />
      <p id={`${id}-s`} className="campo-salvo-situacao pequeno texto-suave" aria-live="polite">
        {falhou ? 'O aparelho não deixou gravar. Copie o texto antes de sair.'
          : rascunho !== null ? 'Escrevendo'
          : salvo ? <><Icone nome="certo" tamanho={17} />Salvo neste aparelho</>
          : 'Salva sozinho enquanto você escreve.'}
      </p>
    </div>
  )
}
