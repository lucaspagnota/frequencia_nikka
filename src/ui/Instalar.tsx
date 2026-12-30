import { useState } from 'react'
import { aparelho, instalado, navegadorEmbutido } from '../lib/aparelho'
import { Botao } from './Botao'
import { Folha } from './Folha'
import { Icone } from './Icone'
import './Instalar.css'

const DISPENSADO = 'frequencia-nikka:instalar'

function lerDispensado() {
  try { return localStorage.getItem(DISPENSADO) === '1' } catch { return false }
}

/** Convite para pôr o app na tela inicial. Some depois de instalado. `fixo`: sempre visível (Ajustes). */
export function Instalar({ fixo }: { fixo?: boolean }) {
  const [dispensado, setDispensado] = useState(lerDispensado)
  const [aberta, setAberta] = useState(false)
  const onde = aparelho()
  if (instalado() || onde === 'outro' || (!fixo && dispensado)) return null

  const dispensar = () => {
    setDispensado(true)
    try { localStorage.setItem(DISPENSADO, '1') } catch { /* só não lembra */ }
  }

  return (
    <aside className="instalar">
      <img src={`${import.meta.env.BASE_URL}lua-pintada-192.png`} alt="" width={56} height={56} />
      <div>
        <p className="titulo-3">Coloque na tela inicial</p>
        <p className="texto-suave">Abre como aplicativo, funciona sem internet e se atualiza sozinho.</p>
        <div className="instalar-acoes">
          <Botao onClick={() => setAberta(true)}>Ver como instalar</Botao>
          {!fixo && <Botao variante="texto" onClick={dispensar}>Agora não</Botao>}
        </div>
      </div>
      <Folha aberta={aberta} aoFechar={() => setAberta(false)} titulo={onde === 'iphone' ? 'Instalar no iPhone' : 'Instalar no Android'}>
        {onde === 'iphone' ? <PassosIphone /> : <PassosAndroid />}
      </Folha>
    </aside>
  )
}

function PassosIphone() {
  return (
    <div className="pilha">
      {navegadorEmbutido() && <p className="instalar-alerta">Você abriu por dentro de outro aplicativo. Primeiro abra este link no Safari.</p>}
      <ol className="instalar-passos">
        <li><span>No Safari, toque em <b>Compartilhar</b> <Compartilhar />. Se não aparecer, toque antes nos três pontinhos.</span></li>
        <li><span>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</span></li>
        <li><span>Se aparecer <b>Abrir como App da Web</b>, deixe ligado. Toque em <b>Adicionar</b>.</span></li>
        <li><span>Abra pelo ícone novo da tela inicial.</span></li>
      </ol>
      <p className="texto-suave">O diário do ícone é separado do diário do Safari. Instale antes de começar a anotar.</p>
    </div>
  )
}

function PassosAndroid() {
  return (
    <div className="pilha">
      <a className="botao botao-principal botao-largo" href={`${import.meta.env.BASE_URL}frequencia-nikka.apk`} download>
        <Icone nome="baixar" tamanho={21} /><span>Baixar o aplicativo (APK)</span>
      </a>
      <ol className="instalar-passos">
        <li><span>Quando terminar, abra o arquivo baixado.</span></li>
        <li><span>Se o Android pedir, permita que o navegador instale aplicativos.</span></li>
        <li><span>Toque em <b>Instalar</b> e abra pelo ícone novo.</span></li>
      </ol>
      <p className="texto-suave">É só uma vez. As novidades chegam sozinhas. O diário do aplicativo é separado do diário do navegador.</p>
    </div>
  )
}

function Compartilhar() {
  return (
    <svg className="instalar-glifo" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3.5M8 7l4-3.8L16 7M8.5 10.5H6v10h12v-10h-2.5" />
    </svg>
  )
}
