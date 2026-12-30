import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CampoCarta } from '../types'
import { campoDaCarta, CAMPOS, cheio } from '../lib/anotacoes'
import { carta } from '../lib/cartas'
import { acoes, progressoDe, useEstado, useGravacaoFalhou } from '../lib/estado'
import { avisar } from '../ui/Aviso'
import { CartaVisual } from '../ui/Carta'
import { useVoltarFecha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import { mudarAba, useAba } from './aba'
import { TextoQueAcende } from './TextoQueAcende'
import { useSegueTeclado } from './useSegueTeclado'
import './estudo.css'

/** O que ela aprendeu sobre esta carta: significado geral, amor, trabalho e financeiro. Vazio, é um convite; escrito, é o texto da página. */
export function Anotacao({ id, classeTexto, rolador, children }: { id: number; classeTexto?: string; rolador?: string; /** ao lado do "Editar" */ children?: ReactNode }) {
  const campo = useAba()
  const nota = useEstado((e) => progressoDe(e, id)[campo] ?? '')
  const [aberta, setAberta] = useState(false)
  const tem = nota.trim() !== ''
  return (
    <section className="nota" data-vazia={!tem || undefined}>
      <h2 className="so-leitor">Minha anotação</h2>
      <Abas id={id} campo={campo} />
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
          <span>{campoDaCarta(campo).convite}</span>
          <span className="nota-convite-lapis"><Icone nome="lapis" tamanho={22} /></span>
        </button>
      )}
      <Escrever key={campo} id={id} campo={campo} aberta={aberta} aoFechar={() => setAberta(false)} />
    </section>
  )
}

/** Os espaços da carta, todos à vista; o traço embaixo mostra quais ela já preencheu. */
function Abas({ id, campo }: { id: number; campo: CampoCarta }) {
  const feitos = useEstado((e) => CAMPOS.map((c) => cheio(e.progresso[id], c.id)))
  return (
    <div className="nota-abas" role="group" aria-label="Minhas anotações">
      {CAMPOS.map((c, i) => (
        <button key={c.id} type="button" aria-pressed={c.id === campo} data-cheio={feitos[i] || undefined} aria-label={`${c.nome}${feitos[i] ? ', anotado' : ', vazio'}`} onClick={() => mudarAba(c.id)}>{c.nome}</button>
      ))}
    </div>
  )
}

/** Tela de escrever, como uma mensagem: o teclado sobe e o "Pronto" fica logo acima dele. Fechar de qualquer jeito guarda o texto. */
function Escrever({ id, campo: qual, aberta, aoFechar }: { id: number; campo: CampoCarta; aberta: boolean; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const nota = useEstado((e) => progressoDe(e, id)[qual] ?? '')
  const falhou = useGravacaoFalhou()
  const [texto, setTexto] = useState(nota)
  const rascunho = useRef(nota)
  const antes = useRef(nota)
  const aberto = useRef(aberta)
  const c = carta(id)
  useVoltarFecha(aberta, aoFechar)

  const guardar = () => { if (rascunho.current !== progressoAgora.current) acoes.anotar(id, rascunho.current, qual) }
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
      if (velha.trim() && !rascunho.current.trim()) avisar('Anotação apagada.', { desfazer: () => acoes.anotar(id, velha, qual) })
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

  useSegueTeclado(ref, aberta)

  return (
    <dialog ref={ref} className="escrever" aria-label={`${c.nome}: ${campoDaCarta(qual).nome}`} onCancel={(e) => { e.preventDefault(); aoFechar() }} onClose={() => { if (aberta) aoFechar() }}>
      <header className="escrever-topo">
        <span className="escrever-carta"><CartaVisual id={id} /></span>
        <span className="escrever-nome">{c.nome}<small>{qual === 'nota' ? 'Significado geral' : campoDaCarta(qual).nome}</small></span>
        <button type="button" className="escrever-pronto" onClick={aoFechar}><Icone nome="certo" tamanho={21} />Pronto</button>
      </header>
      <textarea ref={campo} className="escrever-campo" value={texto} aria-label={`O que você aprendeu sobre ${c.nome}`} placeholder={campoDaCarta(qual).ajuda}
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
