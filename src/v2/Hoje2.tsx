import { useCallback, useEffect, useRef, useState } from 'react'
import type { RegistroDia } from '../types'
import { arte, carta } from '../lib/cartas'
import { acoes, useEstado } from '../lib/estado'
import { sortear } from '../lib/sorteio'
import { CampoSalvo } from '../screens/CampoSalvo'
import { arteChegar, dataPorExtenso, useDia } from '../screens/comum'
import { avisar } from '../ui/Aviso'
import { CartaVisual } from '../ui/Carta'
import { Instalar } from '../ui/Instalar'
import { SeletorCarta } from '../ui/SeletorCarta'
import { calmo, esperar, limitar, useInclinar, useRolagem } from './movimento'
import { Acende, BotaoRola, Faixa, Gigante, Surge } from './pecas'
import { Gravura, SolGravado } from './gravuras'
import { abrirCarta, inundar } from './transicao'

export function Hoje2() {
  const dia = useDia()
  return <Dia key={dia} dia={dia} />
}

function Dia({ dia }: { dia: string }) {
  const registro = useEstado((e) => e.diario.find((r): r is RegistroDia => r.tipo === 'dia' && r.data === dia))
  const [naMesa, setNaMesa] = useState(() => registro?.carta ?? sortear(1)[0])
  const [aberta, setAberta] = useState(!!registro)
  const [escolhendo, setEscolhendo] = useState(false)
  const ocupado = useRef(false)
  const heroi = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  useInclinar(palco)
  useRolagem(heroi, (_, r) => heroi.current!.style.setProperty('--sobe', limitar(-r.top / r.height, 0, 1).toFixed(3)))

  // mudança vinda de fora (desfazer, outra aba, cópia importada)
  const salva = registro?.carta
  useEffect(() => {
    if (ocupado.current) return
    if (salva === undefined) setAberta(false)
    else { setNaMesa(salva); setAberta(true) }
  }, [salva])

  const virar = useCallback(async (id: number) => {
    if (ocupado.current) return
    ocupado.current = true
    try {
      const antes = registro
      if (aberta) { setAberta(false); await esperar(calmo() ? 0 : 760) }
      setNaMesa(id)
      await arteChegar(id)
      acoes.salvarDia(id, antes?.reflexao, dia)
      const el = palco.current
      if (el && !calmo()) {
        const r = el.getBoundingClientRect()
        el.querySelector('.h2-pulo')?.animate([
          { transform: 'none', easing: 'cubic-bezier(.3,0,.6,1)' },
          { transform: 'translateY(3%) scale(.93) rotate(-3deg)', offset: 0.16, easing: 'cubic-bezier(.2,.7,.3,1)' },
          { transform: 'translateY(-9%) scale(1.14) rotate(5deg)', offset: 0.5, easing: 'cubic-bezier(.5,0,.3,1)' },
          { transform: 'none' },
        ], { duration: 1150 })
        await esperar(170)
        void inundar(id, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
      }
      setAberta(true)
      if (antes && antes.carta !== id) {
        avisar(`Sua carta de hoje agora é ${carta(id).nome}.`, { desfazer: () => { acoes.atualizarDia(antes.id, { carta: antes.carta }) } })
      }
    } finally {
      await esperar(calmo() ? 0 : 900)
      ocupado.current = false
    }
  }, [aberta, dia, registro])

  const c = carta(naMesa)
  const [semana, ...resto] = dataPorExtenso(dia).split(', ')

  return (
    <div className="h2" data-fixa={!aberta || undefined}>
      <section className="heroi" ref={heroi} data-cor={aberta ? 'carta' : 'base'} data-id={naMesa}>
        <p className="heroi-canto">{semana}<br />{resto.join(', ')}</p>
        <Gigante como="h1" key={aberta ? c.id : 'fechada'} texto={aberta ? c.nomeCurto : 'Hoje'} className="heroi-nome" altura={0.19} />
        <div className="heroi-halo"><Gravura nome="raios" /></div>
        <div className="heroi-lirios" key={aberta ? 'la' : 'lf'}><Gravura nome="lirio" /><Gravura nome="lirio" /></div>
        <div className="heroi-palco" ref={palco}>
          <div className="heroi-inclina"><div className="h2-pulo"><div className="heroi-flutua">
            <CartaVisual id={naMesa} tamanho="g" virada={!aberta}
              rotulo={aberta ? `${c.id}, ${c.nome}. Abrir a ficha` : 'Virar a carta do dia'}
              onClick={() => { if (!ocupado.current) void (aberta ? abrirCarta(naMesa, palco.current) : virar(naMesa)) }} />
            {!aberta && <Espiar id={naMesa} aoRevelar={() => void virar(naMesa)} />}
          </div></div></div>
        </div>
        <div className="heroi-pe" key={aberta ? 'a' : 'f'}>
          {aberta ? (
            <p className="heroi-tema">{c.dia.tema}</p>
          ) : (
            <>
              <p>{matchMedia('(hover: hover)').matches ? 'Passe o mouse' : 'Passe o dedo'} na carta para espiar.</p>
              <BotaoRola icone="virar" onClick={() => void virar(naMesa)}>Virar a carta</BotaoRola>
              <button type="button" className="v2-link" onClick={() => setEscolhendo(true)}>Escolher a que saiu na mesa</button>
            </>
          )}
        </div>
      </section>

      {aberta && registro && (
        <>
          <Faixa palavras={c.palavrasChave} className="h2-faixa" />
          <section className="v2-bloco" data-cor="base">
            <Acende como="h2" texto={c.dia.observar} className="v2-frase" />
          </section>
          <Painel>
            <h2 className="v2-rotulo">Conselho</h2>
            <p className="v2-frase">{c.dia.conselho}</p>
          </Painel>
          <section className="v2-bloco h2-duo" data-cor="base">
            <Surge>
              <h2 className="v2-enorme">Próximas 24 horas</h2>
              <p className="texto-grande">{c.dia.proximas24h}</p>
            </Surge>
            <Surge atraso={120} className="h2-reflexao">
              <CampoSalvo valor={registro.reflexao} placeholder="Escreva o que vier" rotulo={<span className="v2-pergunta">{c.dia.pergunta}</span>}
                aoSalvar={(reflexao) => acoes.atualizarDia(registro.id, { reflexao })} />
            </Surge>
          </section>
          <section className="v2-bloco h2-fim" data-cor="carta" data-id={naMesa}>
            <Surge className="h2-fim-carta"><CartaVisual id={naMesa} tamanho="g" rotulo={`Estudar ${c.nome}`} onClick={() => void abrirCarta(naMesa, document.querySelector<HTMLElement>('.h2-fim-carta'))} /></Surge>
            <Surge atraso={100}>
              <h2 className="v2-enorme">Conheça {c.nome}</h2>
              <div className="v2-acoes">
                <BotaoRola icone="cartas" onClick={() => void abrirCarta(naMesa, document.querySelector<HTMLElement>('.h2-fim-carta'))}>Estudar esta carta</BotaoRola>
                <BotaoRola contorno icone="trocar" onClick={() => setEscolhendo(true)}>Trocar a carta de hoje</BotaoRola>
              </div>
            </Surge>
          </section>
        </>
      )}
      {aberta && <div className="v2-instalar"><Instalar /></div>}

      <SeletorCarta aberta={escolhendo} aoFechar={() => setEscolhendo(false)} titulo={registro ? 'Trocar por qual carta?' : 'Qual carta saiu na mesa?'}
        ocupadas={registro ? [registro.carta] : undefined}
        aoEscolher={(id) => {
          setEscolhendo(false)
          // fechar a folha volta uma entrada no histórico, e o navegador repõe a rolagem antiga
          setTimeout(() => { scrollTo(0, 0); void virar(id) }, 180)
        }} />
    </div>
  )
}

/** Bloco de cor que chega como cartão e cresce até encostar nas bordas da tela. */
function Painel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useRolagem(ref, (_, r) => {
    const p = limitar((innerHeight - r.top) / (innerHeight * 0.75), 0, 1)
    ref.current!.style.setProperty('--abre', p.toFixed(3))
  })
  return (
    <section className="painel" ref={ref}>
      <div className="painel-cor"><SolGravado className="painel-sol" /></div>
      <div className="painel-texto"><Surge>{children}</Surge></div>
    </section>
  )
}

/** O dedo abre manchas no verso e deixa ver a frente por baixo. Elas se fecham sozinhas; quem insiste vira a carta. */
function Espiar({ id, aoRevelar }: { id: number; aoRevelar: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const revelar = useRef(aoRevelar)
  useEffect(() => { revelar.current = aoRevelar })
  useEffect(() => {
    const tela = ref.current!
    const alvo = tela.parentElement!
    const ctx = tela.getContext('2d')
    if (!ctx || calmo()) return
    const img = new Image()
    img.src = arte(id, 'g')
    const d = Math.min(devicePixelRatio || 1, 2)
    let w = 0, h = 0
    const olho = new ResizeObserver(() => { w = tela.clientWidth; h = tela.clientHeight; tela.width = w * d; tela.height = h * d })
    olho.observe(tela)
    let manchas: { x: number; y: number; r: number; nasceu: number; f: number }[] = []
    let q = 0, ultimo: { x: number; y: number } | null = null, andou = 0, feito = false, apertou = false
    const DURA = 1500

    const desenhar = (t: number) => {
      manchas = manchas.filter((m) => t - m.nasceu < DURA)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, w, h)
      for (const m of manchas) {
        const k = (t - m.nasceu) / DURA
        const r = m.r * Math.min(1, k * 7) * (1 - Math.max(0, k - 0.35) / 0.65) ** 0.7
        if (r <= 0) continue
        ctx.beginPath()
        for (let a = 0; a <= 28; a++) {
          const g = (a / 28) * Math.PI * 2
          const rr = r * (1 + 0.13 * Math.sin(g * 3 + m.f + t / 260) + 0.07 * Math.sin(g * 5 - m.f))
          const x = m.x + Math.cos(g) * rr, y = m.y + Math.sin(g) * rr
          if (a) ctx.lineTo(x, y); else ctx.moveTo(x, y)
        }
        ctx.fillStyle = '#f6eddb'
        ctx.fill()
      }
      if (img.naturalWidth) {
        ctx.globalCompositeOperation = 'source-in'
        ctx.drawImage(img, 0, 0, w, h)
      }
      q = manchas.length ? requestAnimationFrame(desenhar) : 0
    }
    const mover = (e: PointerEvent) => {
      if (feito || (e.pointerType !== 'mouse' && !apertou)) return
      // posição nas medidas da carta, já descontada a inclinação
      const r = tela.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * w, y = ((e.clientY - r.top) / r.height) * h
      const passo = ultimo ? Math.hypot(x - ultimo.x, y - ultimo.y) : w * 0.1
      if (passo < w * 0.045) return
      if (ultimo) andou += Math.min(passo, w * 0.3)
      ultimo = { x, y }
      manchas.push({ x, y, r: w * 0.23, nasceu: performance.now(), f: Math.random() * 6 })
      q ||= requestAnimationFrame(desenhar)
      if (andou > w * 5.5) { feito = true; revelar.current() }
    }
    const baixar = () => { apertou = true; ultimo = null }
    const soltar = () => { apertou = false; ultimo = null }
    // arrastar não pode contar como toque, que viraria a carta
    let inicio = { x: 0, y: 0 }
    const marca = (e: PointerEvent) => { inicio = { x: e.clientX, y: e.clientY } }
    const clique = (e: MouseEvent) => { if (e.detail && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 10) { e.stopPropagation(); e.preventDefault() } }
    alvo.addEventListener('pointermove', mover)
    alvo.addEventListener('pointerdown', baixar)
    alvo.addEventListener('pointerdown', marca)
    alvo.addEventListener('click', clique, true)
    for (const s of ['pointerup', 'pointercancel', 'pointerleave']) alvo.addEventListener(s, soltar)
    return () => {
      cancelAnimationFrame(q); olho.disconnect()
      alvo.removeEventListener('pointermove', mover); alvo.removeEventListener('pointerdown', baixar)
      alvo.removeEventListener('pointerdown', marca); alvo.removeEventListener('click', clique, true)
      for (const s of ['pointerup', 'pointercancel', 'pointerleave']) alvo.removeEventListener(s, soltar)
    }
  }, [id])
  return <canvas ref={ref} className="espiar" aria-hidden="true" />
}
