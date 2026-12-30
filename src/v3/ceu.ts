import lua from './lua.webp'

/* O céu é um só para todas as telas: estrelas em profundidade e a lua pintada, iluminada de verdade.
   As telas só dizem onde a lua deve estar; molas cuidam do caminho. */

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export interface PoseLua { x: number; y: number; r: number; alfa: number }

const VERTICE = 'attribute vec2 a;varying vec2 p;void main(){p=a*1.3;gl_Position=vec4(a,0.,1.);}'
const FRAGMENTO = `precision highp float;varying vec2 p;uniform sampler2D foto;uniform float fase,giro,px;uniform vec3 escuro,halo;
vec2 onde(vec3 n){float c=cos(giro),s=sin(giro);vec3 t=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);return vec2(t.x,-t.y)*.49+.5;}
void main(){
  float d=length(p);
  vec3 L=normalize(vec3(-sin(fase),.22*sin(fase),cos(fase)));
  float cheia=.5+.5*cos(fase);
  float lado=.5+.5*dot(p/max(d,.001),L.xy/max(length(L.xy),.001));
  float g=smoothstep(1.3,1.,d)*smoothstep(1.3,1.,d)*(.10+.34*cheia)*mix(lado,1.,cheia);
  vec4 fora=vec4(halo*g,g);
  if(d<1.){
    vec3 n=vec3(p,sqrt(1.-d*d));
    vec2 u=onde(n);
    vec3 c=texture2D(foto,u).rgb;
    float a=dot(c,vec3(.33)),b=dot(texture2D(foto,u+vec2(-L.x,L.y)*.012).rgb,vec3(.33));
    float claro=smoothstep(-.07,.30,dot(n,L)+(a-b)*1.4*(1.-cheia));
    vec3 cor=mix(escuro*(.72+.42*a),c*(.86+.16*n.z),claro);
    float borda=smoothstep(1.,1.-px*2.,d);
    gl_FragColor=mix(fora,vec4(cor,1.),borda);
  } else gl_FragColor=fora;
}`

class Mola {
  v = 0
  x: number
  alvo: number
  constructor(x: number) { this.x = this.alvo = x }
  passo(dt: number, w: number) {
    this.v += (w * w * (this.alvo - this.x) - 2 * w * this.v) * dt
    this.x += this.v * dt
  }
  ir() { this.x = this.alvo; this.v = 0 }
  get parada() { return Math.abs(this.alvo - this.x) < 0.002 && Math.abs(this.v) < 0.002 }
}

const hex = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.trim().slice(i, i + 2), 16) / 255 || 0)

class Ceu {
  private tela: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private gl: WebGLRenderingContext | null = null
  private u: Record<string, WebGLUniformLocation | null> = {}
  private pontos: { x: number; y: number; z: number; t: number }[] = []
  private w = 0
  private h = 0
  private q = 0
  private antes = 0
  private pintou = 0
  private forca = 0
  private lado = new Mola(0)
  private mx = new Mola(0)
  private my = new Mola(0)
  private mr = new Mola(1)
  private ma = new Mola(0)
  private luz = new Mola(0.02)
  private colocada = false
  /** giro que o baralho passa para a lua */
  volta = 0
  private foto: HTMLImageElement | null = null
  private cor = ''
  private corEstrela = '#fff'

  ligar(estrelas: HTMLCanvasElement, tela: HTMLCanvasElement) {
    this.tela = tela
    this.ctx = estrelas.getContext('2d')
    tela.width = tela.height = Math.min(820, Math.round(Math.min(innerWidth, 620) * Math.min(devicePixelRatio || 1, 2)))
    const medir = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      this.w = innerWidth; this.h = innerHeight
      estrelas.width = this.w * d; estrelas.height = this.h * d
      this.ctx?.setTransform(d, 0, 0, d, 0, 0)
      const n = Math.min(300, Math.round((this.w * this.h) / 2300))
      while (this.pontos.length < n) this.pontos.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 0.06 + Math.random() * 0.94, t: Math.random() * 7 })
      this.pontos.length = n
      this.desenharEstrelas(0, 0)
    }
    medir()
    const img = new Image()
    img.src = lua
    img.onload = () => { this.foto = img; this.prepararLua(); this.desenharLua() }
    const perdeu = (e: Event) => { e.preventDefault(); this.gl = null }
    const voltou = () => { this.prepararLua(); this.desenharLua() }
    const visivel = () => { if (!document.hidden) this.andar() }
    addEventListener('resize', medir)
    document.addEventListener('visibilitychange', visivel)
    tela.addEventListener('webglcontextlost', perdeu)
    tela.addEventListener('webglcontextrestored', voltou)
    this.andar()
    return () => {
      cancelAnimationFrame(this.q); this.q = 0
      removeEventListener('resize', medir); document.removeEventListener('visibilitychange', visivel)
      tela.removeEventListener('webglcontextlost', perdeu); tela.removeEventListener('webglcontextrestored', voltou)
      this.gl = null; this.tela = null; this.colocada = false
    }
  }

  /** Cores da paleta em uso. */
  pintar() {
    const c = getComputedStyle(document.documentElement)
    this.cor = `${c.getPropertyValue('--superficie2')}|${c.getPropertyValue('--papel')}`
    this.corEstrela = c.getPropertyValue(c.colorScheme.includes('light') ? '--destaque' : '--texto').trim()
    this.desenharLua()
    this.desenharEstrelas(0, 0)
  }

  /** Quanto dela já está anotado, de 0 a 1: a lua enche. Nunca some de todo. */
  encher(parte: number) { this.luz.alvo = 0.13 + 0.87 * parte; if (calmo()) this.luz.ir(); this.andar(); this.desenharLua() }

  lua(p: PoseLua, ja = false) {
    this.mx.alvo = p.x; this.my.alvo = p.y; this.mr.alvo = p.r; this.ma.alvo = p.alfa
    if (!this.colocada || ja || calmo()) {
      this.mx.ir(); this.my.ir(); this.mr.ir()
      if (calmo() || ja) this.ma.ir()
      this.colocada = true
    }
    this.colocar()
    this.andar()
  }

  /** Dobra: as estrelas correm como na partida de uma nave. */
  impulso(f = 1) { if (!calmo()) this.forca = Math.max(this.forca, f) }
  /** O céu acompanha o arrasto. */
  deslizar(x: number) { this.lado.alvo = x }

  private andar() { if (!this.q && this.tela && !document.hidden) { this.antes = 0; this.q = requestAnimationFrame(this.quadro) } }

  private quadro = (t: number) => {
    this.q = 0
    const dt = Math.min(0.04, this.antes ? (t - this.antes) / 1000 : 0.016)
    const molas = [this.mx, this.my, this.mr, this.ma]
    const viva = this.forca > 0.02 || !molas.every((m) => m.parada) || !this.luz.parada || !this.lado.parada
    // parado, o céu respira a 30 quadros para poupar bateria
    if (!viva && this.antes && t - this.antes < 32) { this.q = requestAnimationFrame(this.quadro); return }
    this.antes = t
    for (const m of molas) m.passo(dt, 7.5)
    this.luz.passo(dt, 2.6)
    this.lado.passo(dt, 11)
    this.forca *= Math.exp(-dt * 2.7)
    this.colocar()
    this.desenharEstrelas(dt, t)
    if (t - this.pintou > (this.luz.parada ? 60 : 15)) { this.pintou = t; this.desenharLua(t) }
    if (!calmo()) this.q = requestAnimationFrame(this.quadro)
  }

  private colocar() {
    if (!this.tela) return
    // a tela da lua tem 1,3 raio para cada lado, por causa do halo
    this.tela.style.transform = `translate3d(${this.mx.x}px,${this.my.x}px,0) translate(-50%,-50%) scale(${(this.mr.x * 2.6) / this.tela.offsetWidth})`
    this.tela.style.opacity = String(Math.max(0, Math.min(1, this.ma.x)))
  }

  private desenharEstrelas(dt: number, t: number) {
    const { ctx, w, h } = this
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = ctx.fillStyle = this.corEstrela
    ctx.lineCap = 'round'
    const foco = Math.max(w, h) * 0.32
    const anda = dt * (0.012 + this.forca * 1.5)
    const cx = w / 2, cy = h * 0.4
    for (const s of this.pontos) {
      const z0 = s.z
      s.z -= anda
      if (s.z < 0.05) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; continue }
      const l = this.lado.x * 0.16
      const x = cx + ((s.x * 1.7 + l) / s.z) * foco, y = cy + ((s.y * 1.7) / s.z) * foco
      if (x < -40 || x > w + 40 || y < -40 || y > h + 40) { if (s.z < 0.4) s.z = 0.7 + Math.random() * 0.3; continue }
      const perto = 1 - s.z
      ctx.globalAlpha = Math.min(1, 0.18 + perto * 0.75) * (0.75 + 0.25 * Math.sin(t / 900 + s.t))
      const tam = 0.6 + perto * 1.5
      if (this.forca > 0.05) {
        const rastro = Math.min(1, z0 + this.forca * 0.05)
        ctx.lineWidth = tam
        ctx.beginPath()
        ctx.moveTo(cx + ((s.x * 1.7 + l) / rastro) * foco, cy + ((s.y * 1.7) / rastro) * foco)
        ctx.lineTo(x, y)
        ctx.stroke()
      } else { ctx.beginPath(); ctx.arc(x, y, tam * 0.8, 0, 6.3); ctx.fill() }
    }
    ctx.globalAlpha = 1
  }

  private prepararLua() {
    const { tela, foto } = this
    if (!tela || !foto) return
    const gl = tela.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true })
    if (!gl) {
      // sem WebGL: a lua cheia pintada, sem fases
      const c = tela.getContext('2d')
      const n = tela.width, r = n / 2.6
      if (c) { c.beginPath(); c.arc(n / 2, n / 2, r, 0, 7); c.clip(); c.drawImage(foto, n / 2 - r, n / 2 - r, r * 2, r * 2) }
      return
    }
    const parte = (tipo: number, texto: string) => { const s = gl.createShader(tipo)!; gl.shaderSource(s, texto); gl.compileShader(s); return s }
    const prog = gl.createProgram()!
    gl.attachShader(prog, parte(gl.VERTEX_SHADER, VERTICE))
    gl.attachShader(prog, parte(gl.FRAGMENT_SHADER, FRAGMENTO))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(a)
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    for (const n of ['fase', 'giro', 'px', 'escuro', 'halo']) this.u[n] = gl.getUniformLocation(prog, n)
    this.gl = gl
  }

  private desenharLua(t = performance.now()) {
    const { gl, u, tela } = this
    if (!gl || !tela || gl.isContextLost()) return
    const [escuro, halo] = (this.cor || '#512338|#f6eddb').split('|')
    gl.viewport(0, 0, tela.width, tela.height)
    // a parte iluminada cresce na mesma medida das anotações
    gl.uniform1f(u.fase, Math.acos(Math.max(-1, Math.min(1, 2 * this.luz.x - 1))))
    gl.uniform1f(u.giro, (calmo() ? 0 : Math.sin(t / 21000) * 0.3) + Math.sin(this.volta * 0.4) * 0.32)
    gl.uniform1f(u.px, 2.6 / tela.width)
    gl.uniform3fv(u.escuro, hex(escuro))
    gl.uniform3fv(u.halo, hex(halo))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

export const ceu = new Ceu()
