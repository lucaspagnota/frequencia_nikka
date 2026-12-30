import { useEffect, useRef, useState, type ReactNode } from 'react'
import { carta } from '../lib/cartas'
import { acoes, progressoDe, useEstado, useGravacaoFalhou } from '../lib/estado'
import { avisar } from '../ui/Aviso'
import { CartaVisual } from '../ui/Carta'
import { useVoltarFecha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import { TextoQueAcende } from './TextoQueAcende'
import './estudo.css'

/** O que ela aprendeu no curso sobre esta carta. Vazia, é um convite; escrita, é o texto da página. */
export function Anotacao({ id, classeTexto, rolador, children }: { id: number; classeTexto?: string; rolador?: string; /** ao lado do "Editar" */ children?: ReactNode }) {
  const nota = useEstado((e) => progressoDe(e, id).nota)
  const [aberta, setAberta] = useState(false)
  const tem = nota.trim() !== ''
  return (
    <section className="nota" data-vazia={!tem || undefined}>
      <h2 className="so-leitor">Minha anotação</h2>
      {tem ? (
        <>
          <TextoQueAcende texto={nota.trim()} className={classeTexto} rolador={rolador} />
          <div className="nota-pe">
            <button type="button" className="nota-editar" onClick={() => setAberta(true)}><Icone nome="lapis" tamanho={20} />Editar</button>
            {children}
          </div>
        </>
      ) : (
        <button type="button" className="nota-convite" onClick={() => setAberta(true)}>
          <span>Escreva o que você aprendeu</span>
          <span className="nota-convite-lapis"><Icone nome="lapis" tamanho={22} /></span>
        </button>
      )}
      <Escrever id={id} aberta={aberta} aoFechar={() => setAberta(false)} />
    </section>
  )
}

/** Tela de escrever, como uma mensagem: o teclado sobe e o "Pronto" fica logo acima dele. Fechar de qualquer jeito guarda o texto. */
function Escrever({ id, aberta, aoFechar }: { id: number; aberta: boolean; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const nota = useEstado((e) => progressoDe(e, id).nota)
  const falhou = useGravacaoFalhou()
  const [texto, setTexto] = useState(nota)
  const rascunho = useRef(nota)
  const antes = useRef(nota)
  const aberto = useRef(aberta)
  const c = carta(id)
  useVoltarFecha(aberta, aoFechar)

  const guardar = () => { if (rascunho.current !== progressoAgora.current) acoes.anotar(id, rascunho.current) }
  const progressoAgora = useRef(nota)
  useEffect(() => { progressoAgora.current = nota }, [nota])
  const guardarAgora = useRef(guardar)
  useEffect(() => { guardarAgora.current = guardar; aberto.current = aberta })

  useEffect(() => {
    const d = ref.current!
    if (aberta && !d.open) {
      rascunho.current = antes.current = nota
      setTexto(nota)
      d.showModal()
      const a = campo.current!
      a.focus()
      requestAnimationFrame(() => { a.setSelectionRange(a.value.length, a.value.length); a.scrollTop = a.scrollHeight })
    }
    if (!aberta && d.open) {
      d.close()
      rascunho.current = rascunho.current.trimEnd()
      guardar()
      const velha = antes.current
      if (velha.trim() && !rascunho.current.trim()) avisar('Anotação apagada.', { desfazer: () => acoes.anotar(id, velha) })
    }
  }, [aberta]) // eslint-disable-line react-hooks/exhaustive-deps

  // o app pode ser fechado no meio de uma frase
  useEffect(() => {
    const sair = () => { if (aberto.current) guardarAgora.current() }
    const esconder = () => { if (document.visibilityState === 'hidden') sair() }
    document.addEventListener('visibilitychange', esconder)
    addEventListener('pagehide', sair)
    return () => { sair(); document.removeEventListener('visibilitychange', esconder); removeEventListener('pagehide', sair) }
  }, [])

  // o teclado não muda a altura da página no iPhone: a tela de escrever segue a parte visível
  useEffect(() => {
    const v = visualViewport
    if (!aberta || !v) return
    const medir = () => {
      ref.current?.style.setProperty('--altura', `${v.height}px`)
      ref.current?.style.setProperty('--topo', `${v.offsetTop}px`)
    }
    medir()
    v.addEventListener('resize', medir)
    v.addEventListener('scroll', medir)
    return () => { v.removeEventListener('resize', medir); v.removeEventListener('scroll', medir) }
  }, [aberta])

  return (
    <dialog ref={ref} className="escrever" aria-label={`Minha anotação: ${c.nome}`} onCancel={(e) => { e.preventDefault(); aoFechar() }} onClose={() => { if (aberta) aoFechar() }}>
      <header className="escrever-topo">
        <span className="escrever-carta"><CartaVisual id={id} /></span>
        <span className="escrever-nome">{c.nome}</span>
        <button type="button" className="escrever-pronto" onClick={aoFechar}><Icone nome="certo" tamanho={21} />Pronto</button>
      </header>
      <textarea ref={campo} className="escrever-campo" value={texto} aria-label={`O que você aprendeu sobre ${c.nome}`} placeholder="Com as suas palavras, o que esta carta quer dizer?"
        autoCapitalize="sentences" spellCheck onChange={(e) => { setTexto(e.target.value); rascunho.current = e.target.value }} />
      {falhou && <p className="escrever-falha">O aparelho não deixou gravar. Copie o texto antes de sair.</p>}
    </dialog>
  )
}

/** Liga e desliga "estudada"; discreto, ao lado de editar. */
export function Estudada({ id }: { id: number }) {
  const sim = useEstado((e) => progressoDe(e, id).estudada)
  return (
    <button type="button" className="nota-estudada" aria-pressed={sim} onClick={() => acoes.marcarEstudada(id)}>
      <span className="nota-caixa">{sim && <Icone nome="certo" tamanho={16} />}</span>Já estudei
    </button>
  )
}
