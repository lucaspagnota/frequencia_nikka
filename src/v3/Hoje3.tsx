import { useEffect, useRef, useState } from 'react'
import type { RegistroDia } from '../types'
import { carta } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { ir } from '../lib/rota'
import { sortear } from '../lib/sorteio'
import { CampoSalvo } from '../screens/CampoSalvo'
import { arteChegar, dataPorExtenso, useDia } from '../screens/comum'
import { avisar } from '../ui/Aviso'
import { CartaVisual } from '../ui/Carta'
import { SeletorCarta } from '../ui/SeletorCarta'
import { calmo, esperar, useInclinar } from '../v2/movimento'
import { Abas3 } from './Abas3'
import { ceu } from './ceu'
import { Folha3, type Nivel } from './Folha3'

export function Hoje3() {
  const dia = useDia()
  return <Dia key={dia} dia={dia} />
}

function Dia({ dia }: { dia: string }) {
  const registro = useEstado((e) => e.diario.find((r): r is RegistroDia => r.tipo === 'dia' && r.data === dia))
  const [naMesa, setNaMesa] = useState(() => registro?.carta ?? sortear(1)[0])
  const [aberta, setAberta] = useState(!!registro)
  const [escolhendo, setEscolhendo] = useState(false)
  const [nivel, setNivel] = useState<Nivel>('repouso')
  const [aba, setAba] = useState('tema')
  const ocupado = useRef(false)
  const palco = useRef<HTMLDivElement>(null)
  useInclinar(palco)

  // mudança vinda de fora (desfazer, outra aba, cópia importada)
  const salva = registro?.carta
  useEffect(() => {
    if (ocupado.current) return
    if (salva === undefined) setAberta(false)
    else { setNaMesa(salva); setAberta(true) }
  }, [salva])

  const virar = async (id: number) => {
    if (ocupado.current) return
    ocupado.current = true
    try {
      const antes = registro
      if (aberta) { setAberta(false); await esperar(calmo() ? 0 : 760) }
      setNaMesa(id)
      await arteChegar(id)
      acoes.salvarDia(id, antes?.reflexao, dia)
      ceu.impulso(1.3)
      await esperar(calmo() ? 0 : 160)
      setAberta(true)
      setNivel('repouso')
      if (antes && antes.carta !== id) {
        avisar(`Sua carta de hoje agora é ${carta(id).nome}.`, { desfazer: () => { acoes.atualizarDia(antes.id, { carta: antes.carta }) } })
      }
    } finally {
      await esperar(calmo() ? 0 : 900)
      ocupado.current = false
    }
  }

  const c = carta(naMesa)
  const [semana, ...resto] = dataPorExtenso(dia).split(', ')
  const mostra = aberta && registro

  return (
    <div className="h3" data-fixa data-aberta={aberta || undefined}>
      {!aberta && <header className="h3-data"><h1 className="titulo-1">{semana}</h1><p>{resto.join(', ')}</p></header>}
      <div className="h3-palco" ref={palco}><div className="h3-carta">
        <CartaVisual id={naMesa} tamanho="g" virada={!aberta} rotulo={aberta ? `${c.id}, ${c.nome}. Estudar esta carta` : 'Virar a carta do dia'}
          onClick={() => { if (!ocupado.current) { if (aberta) ir(`carta-${naMesa}`); else void virar(naMesa) } }} />
      </div></div>
      {!aberta && (
        <div className="h3-pe">
          <button type="button" className="b3-botao" onClick={() => void virar(naMesa)}>Virar a carta de hoje</button>
          <button type="button" className="b3-link" onClick={() => setEscolhendo(true)}>Escolher a que saiu na mesa</button>
        </div>
      )}
      {mostra && (
        <Folha3 nivel={nivel} aoMudar={setNivel} repouso={0.44}
          titulo={<div className="f3-titulo" key={naMesa}><h1>{c.nomeCurto}</h1><span className="h3-dia">Hoje</span></div>}>
          <div className="f3-miolo">
            <Abas3 rotulo="Carta de hoje" atual={aba} aoMudar={setAba} abas={[
              { id: 'tema', nome: 'Tema', corpo: <><p className="f3-frase">{c.dia.tema}</p><p>{c.dia.observar}</p></> },
              { id: 'conselho', nome: 'Conselho', corpo: <p className="f3-frase">{c.dia.conselho}</p> },
              { id: 'horas', nome: '24 horas', corpo: <p className="f3-frase">{c.dia.proximas24h}</p> },
              { id: 'pergunta', nome: 'Escrever', corpo: (
                <CampoSalvo valor={registro.reflexao} placeholder="Escreva o que vier" rotulo={c.dia.pergunta} aoSalvar={(reflexao) => acoes.atualizarDia(registro.id, { reflexao })} />
              ) },
            ]} />
            <div className="h3-acoes">
              <button type="button" className="b3-botao" onClick={() => ir(`carta-${naMesa}`)}>Estudar esta carta</button>
              <button type="button" className="b3-link" onClick={() => setEscolhendo(true)}>Trocar</button>
            </div>
          </div>
        </Folha3>
      )}
      <SeletorCarta aberta={escolhendo} aoFechar={() => setEscolhendo(false)} titulo={registro ? 'Trocar por qual carta?' : 'Qual carta saiu na mesa?'}
        ocupadas={registro ? [registro.carta] : undefined}
        aoEscolher={(id) => { setEscolhendo(false); setTimeout(() => void virar(id), 180) }} />
    </div>
  )
}
