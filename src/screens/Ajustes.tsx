import { useRef, useState } from 'react'
import type { Ajustes as TipoAjustes, Estado, PaletaId } from '../types'
import { acoes, exportar, hoje, importar, useEstado, useGravacaoFalhou } from '../lib/estado'
import { baixar } from '../lib/aparelho'
import { gerarIcs } from '../lib/lembrete'
import { validarEstado } from '../lib/validarEstado'
import { avisar } from '../ui/Aviso'
import { Botao } from '../ui/Botao'
import { CartaVisual } from '../ui/Carta'
import { Folha } from '../ui/Folha'
import { Icone } from '../ui/Icone'
import { Instalar } from '../ui/Instalar'
import { TrocaVersao } from '../ui/TrocaVersao'
import { useNoTopo } from './comum'
import './Ajustes.css'

const PALETAS: { id: PaletaId; nome: string; carta: number }[] = [
  { id: 'mistica', nome: 'Mística', carta: 32 },
  { id: 'vinho', nome: 'Vinho', carta: 9 },
  { id: 'meia-noite', nome: 'Meia-noite', carta: 16 },
  { id: 'floresta', nome: 'Floresta', carta: 5 },
  { id: 'lavanda', nome: 'Lavanda clara', carta: 17 },
  { id: 'rosa-cha', nome: 'Rosa-chá clara', carta: 12 },
  { id: 'roxo-dourado', nome: 'Roxo e dourado', carta: 1 },
]
const TEXTOS: { id: TipoAjustes['texto']; nome: string }[] = [
  { id: 'normal', nome: 'Normal' }, { id: 'grande', nome: 'Grande' }, { id: 'maior', nome: 'Maior' },
]

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function Ajustes() {
  useNoTopo()
  return (
    <div className="pagina ajustes">
      <h1 className="titulo-1">Ajustes</h1>
      <Instalar fixo />
      <section>
        <h2 className="titulo-2">Versão do app</h2>
        <p className="texto-suave">Mesmas cartas e o mesmo diário, com layouts diferentes. Experimente as três.</p>
        <TrocaVersao grande />
      </section>
      <Cores />
      <Texto />
      <Lembrete />
      <Copia />
      <Sobre />
    </div>
  )
}

function Cores() {
  const paleta = useEstado((e) => e.ajustes.paleta)
  return (
    <fieldset className="ajustes-cores">
      <legend className="titulo-2">Cores do app</legend>
      <p className="texto-suave">Toque para experimentar. Vale na hora, em todas as telas.</p>
      <div className="ajustes-paletas">
        {PALETAS.map((p) => (
          <label key={p.id} className="ajustes-paleta" data-paleta={p.id}>
            <input className="so-leitor" type="radio" name="paleta" value={p.id} checked={paleta === p.id} onChange={() => acoes.ajustar({ paleta: p.id })} />
            <span className="ajustes-previa" aria-hidden="true">
              <CartaVisual id={p.carta} />
              <span className="ajustes-previa-lado">
                <span className="ajustes-previa-titulo">Aa</span>
                <span className="ajustes-previa-linha" />
                <span className="ajustes-previa-linha" />
                <span className="ajustes-previa-botao" />
                <span className="ajustes-previa-bloco" />
              </span>
            </span>
            <span className="ajustes-paleta-nome">{p.nome}<Icone nome="certo" tamanho={20} /></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Texto() {
  const texto = useEstado((e) => e.ajustes.texto)
  return (
    <fieldset>
      <legend className="titulo-2">Tamanho do texto</legend>
      <div className="ajustes-textos">
        {TEXTOS.map((t) => (
          <label key={t.id} data-tamanho={t.id}>
            <input className="so-leitor" type="radio" name="texto" value={t.id} checked={texto === t.id} onChange={() => acoes.ajustar({ texto: t.id })} />
            <span className="ajustes-a" aria-hidden="true">A</span><span>{t.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Lembrete() {
  const gravada = useEstado((e) => e.ajustes.horaLembrete)
  const [hora, setHora] = useState(gravada)
  const valida = /^\d{2}:\d{2}$/.test(hora)
  const agenda = () => {
    const inicio = hoje().replaceAll('-', '') + 'T' + hora.replace(':', '')
    const p = new URLSearchParams({ action: 'TEMPLATE', text: 'Carta do dia', details: 'Hora de virar a sua carta.', dates: `${inicio}00/${inicio}00`, recur: 'RRULE:FREQ=DAILY' })
    return `https://calendar.google.com/calendar/render?${p}`
  }
  return (
    <section>
      <h2 className="titulo-2">Lembrete da carta do dia</h2>
      <p className="texto-suave">Quem avisa é o calendário do seu celular, todos os dias na hora que você escolher.</p>
      <div className="ajustes-hora">
        <label className="rotulo" htmlFor="hora-lembrete">Hora</label>
        <input id="hora-lembrete" className="campo numeros" type="time" value={hora} required
          onChange={(e) => { setHora(e.target.value); acoes.ajustar({ horaLembrete: e.target.value }) }}
          onBlur={() => { if (!valida) setHora(gravada) }} />
      </div>
      <div className="ajustes-acoes">
        <Botao icone="sino" disabled={!valida} onClick={() => {
          baixar('carta-do-dia.ics', gerarIcs(hora, location.href.split('#')[0]), 'text/calendar;charset=utf-8')
          avisar('Abra o arquivo baixado e confirme no calendário.')
        }}>Baixar o lembrete</Botao>
        {valida && <a className="botao botao-texto" href={agenda()} target="_blank" rel="noreferrer">Criar no Google Agenda</a>}
      </div>
    </section>
  )
}

function Copia() {
  const falhou = useGravacaoFalhou()
  const [trazendo, setTrazendo] = useState(false)
  const [manual, setManual] = useState<string | null>(null)

  const copiar = async () => {
    const texto = exportar()
    try {
      await navigator.clipboard.writeText(texto)
      avisar('Cópia na área de transferência. Cole numa conversa ou nota sua.')
    } catch {
      setManual(texto)
    }
  }

  return (
    <section>
      <h2 className="titulo-2">Seus dados</h2>
      <p>Diário, anotações e progresso ficam só neste aparelho. Guarde uma cópia de vez em quando, ou para levar tudo a outro celular.</p>
      {falhou && <p className="ajustes-alerta" role="alert">O aparelho não está deixando gravar. Salve uma cópia agora para não perder nada.</p>}
      <div className="ajustes-acoes">
        <Botao variante="suave" icone="baixar" onClick={() => { baixar(`frequencia-nikka-${hoje()}.json`, exportar(), 'application/json'); avisar('Procure a cópia nos seus downloads. Se não aparecer, use Copiar como texto.') }}>Salvar uma cópia</Botao>
        <Botao variante="suave" icone="enviar" onClick={() => setTrazendo(true)}>Trazer uma cópia</Botao>
        <Botao variante="texto" onClick={() => void copiar()}>Copiar como texto</Botao>
      </div>
      <Trazer aberta={trazendo} aoFechar={() => setTrazendo(false)} />
      <Folha aberta={manual !== null} aoFechar={() => setManual(null)} titulo="Copie este texto">
        <div className="pilha">
          <p>Segure o dedo no texto, escolha Selecionar tudo e depois Copiar.</p>
          <textarea className="campo ajustes-json" readOnly rows={8} value={manual ?? ''} aria-label="Cópia dos seus dados" onFocus={(e) => e.currentTarget.select()} />
        </div>
      </Folha>
    </section>
  )
}

function Trazer({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const arquivo = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [pronta, setPronta] = useState<{ json: string; estado: Estado } | null>(null)

  const limpar = () => { setTexto(''); setErro(''); setPronta(null) }
  const fechar = () => { aoFechar(); setTimeout(limpar, 340) }

  const conferir = (json: string) => {
    setErro('')
    let dados: unknown
    try { dados = JSON.parse(json.replace(/^\uFEFF/, '')) } catch {
      setErro('Isto não é uma cópia do app, ou está incompleta.')
      return
    }
    const r = validarEstado(dados)
    if (r.ok) setPronta({ json, estado: r.estado })
    else setErro(`Não deu para usar esta cópia. Problema em: ${r.erro}.`)
  }

  const trocar = () => {
    if (!pronta) return
    const antes = exportar()
    const r = importar(pronta.json)
    if (!r.ok) { setErro(r.erro); setPronta(null); return }
    fechar()
    avisar('Pronto. Sua cópia está neste aparelho.', { desfazer: () => { importar(antes) } })
  }

  const progresso = Object.values(pronta?.estado.progresso ?? {})
  const dias = pronta?.estado.diario.filter((r) => r.tipo === 'dia').length ?? 0

  return (
    <Folha aberta={aberta} aoFechar={fechar} titulo={pronta ? 'Usar esta cópia?' : 'Trazer uma cópia'}
      rodape={pronta ? (
        <>
          <Botao variante="texto" onClick={() => setPronta(null)}>Escolher outra</Botao>
          <Botao onClick={trocar}>Substituir pelos dados da cópia</Botao>
        </>
      ) : undefined}>
      {pronta ? (
        <div className="pilha">
          <p>Ela traz:</p>
          <ul className="ajustes-conteudo">
            <li>{contar(dias, 'carta do dia', 'cartas do dia')}</li>
            <li>{contar(pronta.estado.diario.length - dias, 'tiragem', 'tiragens')}</li>
            <li>{contar(progresso.filter((p) => p.estudada).length, 'carta estudada', 'cartas estudadas')}</li>
            <li>{contar(progresso.filter((p) => p.nota.trim()).length, 'anotação', 'anotações')}</li>
          </ul>
          <p>Tudo que está neste aparelho agora será substituído, inclusive as cores.</p>
        </div>
      ) : (
        <div className="pilha">
          <input ref={arquivo} type="file" accept=".json,application/json,text/plain" hidden aria-label="Arquivo da cópia"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try { conferir(await f.text()) } catch { setErro('Não deu para ler o arquivo. Tente de novo.') }
            }} />
          <Botao largo icone="enviar" onClick={() => arquivo.current?.click()}>Escolher o arquivo</Botao>
          <div>
            <label className="rotulo" htmlFor="colar-copia">Ou cole o texto da cópia</label>
            <textarea id="colar-copia" className="campo ajustes-json" rows={5} spellCheck={false} autoComplete="off" value={texto} onChange={(e) => { setTexto(e.target.value); setErro('') }} />
          </div>
          {erro && <p className="ajustes-alerta" role="alert">{erro}</p>}
          <Botao largo variante="suave" disabled={!texto.trim()} onClick={() => conferir(texto)}>Conferir o texto colado</Botao>
        </div>
      )}
    </Folha>
  )
}

function Sobre() {
  return (
    <section className="ajustes-sobre">
      <h2 className="titulo-2">Como este app lê as cartas</h2>
      <dl>
        <dt>O baralho</dt>
        <dd>São as 36 cartas do Baralho Cigano, também conhecido como Petit Lenormand.</dd>
        <dt>A ordem importa</dt>
        <dd>Numa dupla, a primeira carta diz o assunto e a segunda conta como ele acontece. Inverter muda a leitura.</dd>
        <dt>Dupla clássica ou leitura composta</dt>
        <dd>As duplas clássicas têm um texto escrito para cada par. As outras leituras são compostas pelo app, juntando o sentido das cartas.</dd>
        <dt>Quando as escolas divergem</dt>
        <dd>Cada ficha conta as diferenças entre a leitura brasileira e a europeia. Se você aprendeu de outro jeito, anote na carta.</dd>
        <dt>De onde vêm os textos</dt>
        <dd>Foram escritos para este app, depois de comparar materiais brasileiros e europeus, como Personare, apostila AstroMilenio, Labyrinthos e Lenormand Dictionary.</dd>
        <dt>Atualizações</dt>
        <dd>As novidades chegam sozinhas quando há internet. Você está com a versão de {__VERSAO__}.</dd>
        <dt>O que as cartas não fazem</dt>
        <dd>São um estudo simbólico. Não substituem médico, advogado nem a sua própria decisão.</dd>
      </dl>
    </section>
  )
}
