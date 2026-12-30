import { useRef, useState } from 'react'
import type { Tema } from '../types'
import { arte, carta, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { temAnotacao } from '../lib/anotacoes'
import { acoes, progressoDe, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { Anotacao, Estudada } from '../estudo/Anotacao'
import { Setas, Trilho } from '../estudo/Folheia'
import { useFolhear } from '../estudo/useFolhear'
import { useVerPronto } from '../estudo/VerPronto'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { campoDe, useInclinar, useRolagem } from './movimento'
import { Acende, BotaoRola, Faixa, Gigante, Surge } from './pecas'
import { Gravura, SolGravado } from './gravuras'
import { irDireto } from './transicao'

const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'amor', nome: 'Amor' }, { id: 'trabalho', nome: 'Trabalho' }, { id: 'dinheiro', nome: 'Dinheiro' },
  { id: 'saude', nome: 'Saúde' }, { id: 'espiritual', nome: 'Espiritual' },
]
const TOM = { positiva: 'Carta positiva', neutra: 'Carta neutra', desafiadora: 'Carta desafiadora' }
const SIMNAO = { sim: 'Sim', talvez: 'Talvez', nao: 'Não' }

export function Ficha2({ id }: { id: number }) {
  if (ehCartaValida(id)) return <Pagina key={id} id={id} />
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
  const favorita = useEstado((e) => progressoDe(e, id).favorita)
  const temNota = useEstado((e) => temAnotacao(e.progresso[id]))
  const folha = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const folhear = useFolhear(folha, id, (n) => irDireto(`carta-${n}`, { substituir: true }))
  const pronto = useVerPronto()
  useInclinar(palco)

  return (
    <article className="f2 folheavel" ref={folha}>
      <section className="f2-estudo" data-cor="carta" data-id={id} data-nota={temNota || undefined}>
        <div className="f2-barra">
          <button type="button" className="v2-quadrado" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
          <button type="button" className="v2-quadrado" aria-label={favorita ? 'Tirar das favoritas' : 'Guardar nas favoritas'} aria-pressed={favorita}
            onClick={() => acoes.favoritar(id)}><Icone nome={favorita ? 'estrelaCheia' : 'estrela'} /></button>
          <span className="f2-numero">{id}<small>/{TOTAL_CARTAS}</small></span>
        </div>
        <div className="f2-nome acompanha"><Gigante como="h1" texto={c.nomeCurto} altura={temNota ? 0.12 : 0.138} /></div>
        <div className="f2-halo"><Gravura nome="raios" /></div>
        <div className="f2-palco">
          <Setas id={id} folhear={folhear} />
          <div className="f2-carta-caixa" ref={palco}>
            <Trilho id={id}><div className="heroi-inclina"><div className="heroi-flutua f2-carta"><CartaVisual id={id} tamanho="g" /></div></div></Trilho>
          </div>
        </div>
        <Faixa palavras={c.palavrasChave} className="f2-faixa" />
        <div className="f2-nota acompanha">
          <Anotacao id={id} classeTexto="v2-frase"><Estudada id={id} /></Anotacao>
          {pronto.botao}
        </div>
      </section>
      {pronto.mostrar(() => <Pronto id={id} />)}
    </article>
  )
}

/** O significado pesquisado, só para quem pediu. */
function Pronto({ id }: { id: number }) {
  const c = carta(id)
  const quadro = useRef<HTMLDivElement>(null)
  const [tema, setTema] = useState<Tema | null>('amor')
  useRolagem(quadro, (q) => quadro.current!.style.setProperty('--p', q.toFixed(3)))
  return (
    <>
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
        <div className="f2-placa f2-placa-luz"><SolGravado /><h2 className="v2-enorme">Conselho</h2><p className="v2-frase">{c.conselho}</p></div>
        <div className="f2-placa f2-placa-sombra"><Gravura nome="lua" /><h2 className="v2-enorme">Sombra</h2><p className="v2-frase">{c.sombra}</p></div>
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
        <ul className="f2-fila" data-rola-lado tabIndex={-1}>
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

      <section className="v2-bloco" data-cor="base">
        <Surge><h2 className="v2-rotulo">Entre as tradições</h2><p className="texto-grande">{c.variacoes}</p></Surge>
      </section>
    </>
  )
}
