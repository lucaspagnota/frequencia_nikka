import { useEffect, useRef, useState } from 'react'
import type { Tema } from '../types'
import { arte, carta, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { acoes, progressoDe, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { CampoSalvo } from '../screens/CampoSalvo'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { campoDe, limitar, useInclinar, useRolagem } from './movimento'
import { Acende, BotaoRola, Faixa, Gigante, Sol, Surge } from './pecas'
import { abrirCarta } from './transicao'

const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'amor', nome: 'Amor' }, { id: 'trabalho', nome: 'Trabalho' }, { id: 'dinheiro', nome: 'Dinheiro' },
  { id: 'saude', nome: 'Saúde' }, { id: 'espiritual', nome: 'Espiritual' },
]
const TOM = { positiva: 'Carta positiva', neutra: 'Carta neutra', desafiadora: 'Carta desafiadora' }
const SIMNAO = { sim: 'Sim', talvez: 'Talvez', nao: 'Não' }

export function Ficha2({ id }: { id: number }) {
  if (ehCartaValida(id)) return <Pagina id={id} />
  return (
    <section className="v2-bloco" data-cor="base">
      <h1 className="v2-enorme">Essa carta não existe</h1>
      <p>O Baralho Cigano vai de 1 a 36.</p>
      <BotaoRola onClick={() => ir('cartas', { substituir: true })}>Ver as 36 cartas</BotaoRola>
    </section>
  )
}

function Pagina({ id }: { id: number }) {
  const c = carta(id)
  const p = useEstado((e) => progressoDe(e, id))
  const heroi = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const quadro = useRef<HTMLDivElement>(null)
  const proxima = id === TOTAL_CARTAS ? 1 : id + 1
  const anterior = id === 1 ? TOTAL_CARTAS : id - 1
  const [tema, setTema] = useState<Tema | null>('amor')
  useInclinar(palco)
  useRolagem(heroi, (_, r) => heroi.current!.style.setProperty('--sobe', limitar(-r.top / r.height, 0, 1).toFixed(3)))
  useRolagem(quadro, (q) => quadro.current!.style.setProperty('--p', q.toFixed(3)))

  useEffect(() => { new Image().src = arte(proxima, 'g') }, [proxima])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.('input, textarea, dialog')) return
      if (e.key === 'ArrowRight') ir(`carta-${proxima}`, { substituir: true })
      if (e.key === 'ArrowLeft') ir(`carta-${anterior}`, { substituir: true })
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [anterior, proxima])

  return (
    <article className="f2">
      <section className="heroi" ref={heroi} data-cor="carta" data-id={id}>
        <div className="f2-barra">
          <button type="button" className="v2-quadrado" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
          <span className="f2-numero">{id}<small>/{TOTAL_CARTAS}</small></span>
          <button type="button" className="v2-quadrado" aria-label={p.favorita ? 'Tirar das favoritas' : 'Guardar nas favoritas'} aria-pressed={p.favorita}
            onClick={() => acoes.favoritar(id)}><Icone nome={p.favorita ? 'estrelaCheia' : 'estrela'} /></button>
        </div>
        <Gigante como="h1" texto={c.nomeCurto} className="heroi-nome" />
        <div className="heroi-palco" ref={palco}>
          <div className="heroi-inclina"><div className="heroi-flutua f2-carta"><CartaVisual id={id} tamanho="g" /></div></div>
        </div>
        <div className="heroi-pe"><p className="heroi-tema">{c.dia.tema}</p></div>
      </section>

      <Faixa palavras={c.palavrasChave} className="h2-faixa" />

      <section className="v2-bloco" data-cor="base"><Acende como="h2" texto={c.essencia} className="v2-frase" /></section>

      <div className="f2-quadro" ref={quadro}>
        <img src={arte(id, 'g')} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
        <Surge className="f2-quadro-texto"><h2 className="v2-rotulo">Para lembrar pela imagem</h2><p>{c.simbolo}</p></Surge>
      </div>

      <section className="v2-bloco f2-temas" data-cor="base">
        <h2 className="so-leitor">Em cada assunto</h2>
        {TEMAS.map((t, i) => (
          <Surge key={t.id} atraso={i * 60}>
            <div className="f2-tema" data-tema={t.id} data-aberto={tema === t.id || undefined}>
              <h3><button type="button" aria-expanded={tema === t.id} onClick={() => setTema(tema === t.id ? null : t.id)}>
                <span>{t.nome}</span><Icone nome={t.id} tamanho={30} />
              </button></h3>
              <div className="f2-tema-corpo" inert={tema !== t.id}><div>
                <p className="texto-grande">{c.temas[t.id]}</p>
                {t.id === 'saude' && <p className="pequeno">Leitura simbólica. Para o corpo, procure um profissional de saúde.</p>}
              </div></div>
            </div>
          </Surge>
        ))}
      </section>

      <section className="v2-bloco f2-simnao" data-cor="carta" data-id={id}>
        <h2 className="v2-rotulo">Numa pergunta de sim ou não</h2>
        <Gigante texto={SIMNAO[c.simNao]} altura={0.42} />
        <Surge><p className="texto-grande">{c.simNaoTexto}</p></Surge>
      </section>

      <section className="f2-pilha" data-cor="base">
        <div className="f2-placa f2-placa-luz"><Sol /><h2 className="v2-enorme">Conselho</h2><p className="v2-frase">{c.conselho}</p></div>
        <div className="f2-placa f2-placa-sombra"><h2 className="v2-enorme">Sombra</h2><p className="v2-frase">{c.sombra}</p></div>
        <div className="f2-placa f2-placa-dados">
          <dl>
            <div><dt>Pessoa</dt><dd>{c.pessoa}</dd></div>
            <div><dt>Tempo</dt><dd>{c.tempo}</dd></div>
            <div><dt>No baralho</dt><dd>{TOM[c.polaridade]}. {c.naipe.valor} de {c.naipe.simbolo}.{c.outrosNomes.length > 0 && ` Também chamada de ${c.outrosNomes.join(', ')}.`}</dd></div>
          </dl>
        </div>
      </section>

      <section className="v2-bloco f2-combos" data-cor="base">
        <Surge>
          <h2 className="v2-enorme">Quando vem antes de outra</h2>
          <p className="texto-suave">A primeira carta abre o assunto e a segunda completa. Arraste para o lado e toque numa dupla.</p>
        </Surge>
        <ul className="f2-fila" tabIndex={-1}>
          {c.combinacoes.map((x) => (
            <li key={x.com}>
              <button type="button" className="f2-dupla" style={{ '--cor-dupla': campoDe(x.com) } as React.CSSProperties} onClick={() => ir(`combinar-${id}-${x.com}`)}>
                <span className="f2-dupla-cartas"><CartaVisual id={id} /><CartaVisual id={x.com} /></span>
                <strong>{x.titulo}</strong>
                <span className="pequeno">com {carta(x.com).nome}</span>
                <span className="f2-dupla-texto">{x.texto}</span>
              </button>
            </li>
          ))}
        </ul>
        <BotaoRola contorno icone="combinar" onClick={() => ir(`combinar-${id}`)}>Combinar com outra carta</BotaoRola>
      </section>

      <section className="v2-bloco f2-estudo" data-cor="base">
        <Surge><h2 className="v2-rotulo">Entre as tradições</h2><p className="texto-grande">{c.variacoes}</p></Surge>
        <Surge className="h2-reflexao">
          <CampoSalvo rotulo={<span className="v2-pergunta">Minha anotação</span>} valor={p.nota} aoSalvar={(nota) => acoes.anotar(id, nota)} placeholder="O que esta carta diz para você?" />
        </Surge>
        <BotaoRola icone={p.estudada ? 'certo' : undefined} contorno={p.estudada} aria-pressed={p.estudada} onClick={() => acoes.marcarEstudada(id)}>
          {p.estudada ? 'Carta estudada' : 'Marcar como estudada'}
        </BotaoRola>
      </section>

      <Proxima id={proxima} anterior={anterior} />
    </article>
  )
}

function Proxima({ id, anterior }: { id: number; anterior: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const c = carta(id)
  const abrir = () => void abrirCarta(id, ref.current)
  return (
    <section className="f2-proxima" data-cor="carta" data-id={id}>
      <h2 className="v2-rotulo">Próxima carta</h2>
      <Gigante texto={c.nomeCurto} altura={0.24} />
      <div className="f2-proxima-carta" ref={ref}><CartaVisual id={id} tamanho="g" virada rotulo={`Virar a próxima carta: ${c.nome}`} onClick={abrir} /></div>
      <div className="v2-acoes">
        <BotaoRola icone="virar" onClick={abrir}>Virar a próxima</BotaoRola>
        <button type="button" className="v2-link" onClick={() => ir(`carta-${anterior}`, { substituir: true })}>Voltar para {carta(anterior).nome}</button>
      </div>
    </section>
  )
}
