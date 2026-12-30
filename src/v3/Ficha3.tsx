import { useEffect, useState } from 'react'
import { carta, ehCartaValida, TOTAL_CARTAS } from '../lib/cartas'
import { temAnotacao } from '../lib/anotacoes'
import { acoes, progressoDe, useEstado } from '../lib/estado'
import { ir, voltar } from '../lib/rota'
import { Anotacao, Estudada } from '../estudo/Anotacao'
import { Setas } from '../estudo/Folheia'
import { cartaAnterior, cartaSeguinte } from '../estudo/useFolhear'
import { CartaVisual } from '../ui/Carta'
import { Icone } from '../ui/Icone'
import { Abas3, type Aba } from './Abas3'
import { Folha3, type Nivel } from './Folha3'

const TOM = { positiva: 'Carta positiva', neutra: 'Carta neutra', desafiadora: 'Carta desafiadora' }
const SIMNAO = { sim: 'Sim', talvez: 'Talvez', nao: 'Não' }

export function Ficha3({ id }: { id: number }) {
  if (ehCartaValida(id)) return <Pagina id={id} />
  return (
    <div className="pagina pilha">
      <h1 className="titulo-1">Essa carta não existe</h1>
      <p>O Baralho Cigano vai de 1 a 36.</p>
      <button type="button" className="b3-botao" onClick={() => ir('cartas', { substituir: true })}>Ver as 36 cartas</button>
    </div>
  )
}

function Pagina({ id }: { id: number }) {
  const c = carta(id)
  const favorita = useEstado((e) => progressoDe(e, id).favorita)
  const temNota = useEstado((e) => temAnotacao(e.progresso[id]))
  const [nivel, setNivel] = useState<Nivel>('repouso')
  const [pronto, setPronto] = useState(false)
  // cada carta começa com o significado fechado
  const [de, setDe] = useState(id)
  if (de !== id) { setDe(id); setPronto(false); setNivel('repouso') }
  const folhear = (para: 1 | -1) => ir(`carta-${para === 1 ? cartaSeguinte(id) : cartaAnterior(id)}`, { substituir: true })
  const abrir = () => { setPronto(!pronto); setNivel(pronto ? 'repouso' : 'cheia') }

  return (
    <article className="f3-tela" data-fixa>
      <div className="f3-barra">
        <button type="button" className="botao-icone" aria-label="Voltar" onClick={voltar}><Icone nome="voltar" /></button>
        <button type="button" className="botao-icone" aria-label={favorita ? 'Tirar das favoritas' : 'Guardar nas favoritas'} aria-pressed={favorita}
          onClick={() => acoes.favoritar(id)}><Icone nome={favorita ? 'estrelaCheia' : 'estrela'} /></button>
      </div>
      <div className="f3-setas" inert={nivel === 'cheia'}><Setas id={id} folhear={folhear} /></div>
      <Folha3 nivel={nivel} repouso={temNota ? 0.46 : 'conteudo'}
        aoMudar={(n) => { setNivel(n); if (n === 'repouso') setPronto(false) }}
        titulo={
          <div className="f3-titulo" key={id}>
            <h1>{c.nomeCurto}</h1><span className="numeros">{id}<small>/{TOTAL_CARTAS}</small></span>
          </div>
        }>
        <div className="f3-miolo" key={`${id}${pronto}`}>
          <p className="so-leitor">{c.palavrasChave.join(', ')}</p>
          {pronto
            ? <Pronto id={id} />
            : <Anotacao id={id} classeTexto="f3-frase" rolador=".f3-corpo"><Estudada id={id} /></Anotacao>}
          <button type="button" className="ver-pronto" aria-expanded={pronto} onClick={abrir}>
            {pronto ? 'Esconder significado pronto' : 'Ver significado pronto'}<Icone nome="avancar" tamanho={18} />
          </button>
        </div>
      </Folha3>
    </article>
  )
}

/** O significado pesquisado, só para quem pediu. */
function Pronto({ id }: { id: number }) {
  const c = carta(id)
  const [aba, setAba] = useState('essencia')
  useEffect(() => { document.querySelector('.f3-corpo')?.scrollTo(0, 0) }, [aba])
  const tema = (t: keyof typeof c.temas, nome: string): Aba => ({
    id: t, nome, corpo: <><p className="f3-frase">{c.temas[t]}</p>{t === 'saude' && <p className="pequeno">Leitura simbólica. Para o corpo, procure um profissional de saúde.</p>}</>,
  })
  const abas: Aba[] = [
    { id: 'essencia', nome: 'Essência', corpo: <><p className="f3-frase">{c.essencia}</p><p><strong>Pela imagem: </strong>{c.simbolo}</p></> },
    tema('amor', 'Amor'), tema('trabalho', 'Trabalho'), tema('dinheiro', 'Dinheiro'), tema('saude', 'Saúde'), tema('espiritual', 'Espiritual'),
    { id: 'simnao', nome: 'Sim ou não', corpo: <><p className="f3-grande">{SIMNAO[c.simNao]}</p><p className="texto-grande">{c.simNaoTexto}</p></> },
    { id: 'conselho', nome: 'Conselho', corpo: <p className="f3-frase">{c.conselho}</p> },
    { id: 'sombra', nome: 'Sombra', corpo: <p className="f3-frase">{c.sombra}</p> },
    { id: 'duplas', nome: 'Duplas', corpo: (
      <ul className="f3-duplas">
        {c.combinacoes.map((x) => (
          <li key={x.com}><button type="button" onClick={() => ir(`combinar-${id}-${x.com}`)}>
            <span className="f3-dupla-carta"><CartaVisual id={x.com} /></span><span><strong>{x.titulo}</strong><small>com {carta(x.com).nome}</small></span>
          </button></li>
        ))}
      </ul>
    ) },
    { id: 'mais', nome: 'Mais', corpo: (
      <dl className="f3-dados">
        <div><dt>Pessoa</dt><dd>{c.pessoa}</dd></div>
        <div><dt>Tempo</dt><dd>{c.tempo}</dd></div>
        <div><dt>No baralho</dt><dd>{TOM[c.polaridade]}. {c.naipe.valor} de {c.naipe.simbolo}.{c.outrosNomes.length > 0 && ` Também chamada de ${c.outrosNomes.join(', ')}.`}</dd></div>
        <div><dt>Entre as tradições</dt><dd>{c.variacoes}</dd></div>
      </dl>
    ) },
  ]
  return <Abas3 abas={abas} atual={aba} aoMudar={setAba} rotulo="Significado pronto" />
}
