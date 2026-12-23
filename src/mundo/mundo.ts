import * as THREE from 'three'
import { PANTALLA, RUIDO } from './glsl.ts'

export type Seccion = 'hoy' | 'entreno' | 'dieta' | 'cuerpo' | 'progreso' | 'revision' | 'equipo'
export interface Vista { /** entrada 0→1 */ k: number; /** recorrido 0→1 */ s: number; gx: number; gy: number; zoom: number; /** ancho/alto de la zona libre */ aspecto: number }
export interface Toma { pos: THREE.Vector3; mira: THREE.Vector3; /** apertura vertical y horizontal mínimas dentro de la zona libre, en grados */ fov: number; fovH: number }
export interface Etiqueta { id: string; titulo: string; texto?: string; punto: THREE.Vector3; /** desplazamiento de la etiqueta en px */ dx: number; dy: number; visible?: boolean; tocar?: () => void }
export interface Clima { exposicion: number; bloom: number; vineta: number; grano: number; fondo: string }
/** Un lugar del mundo. Cada uno vive en su archivo y se descarga al entrar por primera vez. */
export interface Escenario {
  escena: THREE.Scene; clima: Clima
  /** s mide el recorrido completo; 0 = sin recorrido */ recorrido: boolean; duracion: number
  toma(o: Toma, v: Vista): void
  datos(d: unknown): void
  entrar?(): void
  /** true si algo sigue moviéndose y hay que seguir pintando */
  tick(t: number, dt: number, v: Vista): boolean
  etiquetas(v: Vista): Etiqueta[]
  tocar?(rc: THREE.Raycaster): void
  luces?(r: THREE.WebGLRenderer): void
  soltar(): void
}
export interface Contexto { r: THREE.WebGLRenderer; ligero: boolean; pedir: () => void; accion: (a: string, x?: unknown) => void }
type Fabrica = (c: Contexto) => Promise<Escenario>
const FABRICAS: Record<Seccion, () => Promise<{ default: Fabrica }>> = {
  hoy: () => import('./escenas/hoy.ts'),
  entreno: () => import('./escenas/entreno.ts'),
  dieta: () => import('./escenas/hoy.ts'), cuerpo: () => import('./escenas/hoy.ts'), progreso: () => import('./escenas/hoy.ts'), revision: () => import('./escenas/hoy.ts'), equipo: () => import('./escenas/hoy.ts'),
}

const suave = (k: number) => 1 - (1 - k) ** 3
const amort = (dt: number, ms: number) => 1 - Math.exp((-dt * 1000) / ms)

export class Mundo {
  private r: THREE.WebGLRenderer
  private cam = new THREE.PerspectiveCamera(40, 1, 0.05, 220)
  private escenas = new Map<Seccion, Promise<Escenario>>()
  private listas = new Map<Seccion, Escenario>()
  private datosDe = new Map<Seccion, unknown>()
  private uso: Seccion[] = []
  private act: Escenario | null = null
  seccion: Seccion | null = null
  private ida = 0
  // Vista y gestos
  private v: Vista = { k: 1, s: 0, gx: 0, gy: 0, zoom: 1, aspecto: 1 }
  private meta = { s: 0, gx: 0, gy: 0, zoom: 1 }
  private t0 = 0
  private paso = 1 // progreso de la transición entre escenarios
  private pasoT = 0
  private exceso = 0
  private libre = { x: 0, y: 0, w: 1, h: 1 }
  private libreA = { x: 0, y: 0, w: 1, h: 1 }
  private toma: Toma = { pos: new THREE.Vector3(), mira: new THREE.Vector3(), fov: 40, fovH: 0 }
  // Imagen final
  private rt!: THREE.WebGLRenderTarget
  private previa!: THREE.WebGLRenderTarget
  private b1!: THREE.WebGLRenderTarget
  private b2!: THREE.WebGLRenderTarget
  private lienzo = new THREE.Scene()
  private orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private mFinal: THREE.ShaderMaterial
  private mBrillo: THREE.ShaderMaterial
  private mDesenf: THREE.ShaderMaterial
  private pend = 0
  private antes = 0
  private vivoHasta = 0
  private lentos: number[] = []
  private dpr = Math.min(devicePixelRatio, 2)
  private ro: ResizeObserver
  private capa: HTMLElement
  private nodos = new Map<string, { b: HTMLButtonElement; l: SVGLineElement; p: SVGCircleElement }>()
  private svg: SVGSVGElement
  private punteros = new Map<number, [number, number]>()
  private gesto: { x: number; y: number; t: number; mov: boolean; sep: number } | null = null
  quieto = false
  movimiento = true
  alAccion: (a: string, x?: unknown) => void = () => {}
  /** El recorrido se ha pasado del final (+1) o del principio (−1) */
  alSalir: (d: 1 | -1) => void = () => {}
  alLento: () => void = () => {}
  alListo: (s: Seccion) => void = () => {}

  constructor(private caja: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = THREE.PCFShadowMap
    this.r.shadowMap.autoUpdate = false
    this.r.domElement.setAttribute('aria-hidden', 'true')
    this.capa = document.createElement('div')
    this.capa.className = 'etiquetas'
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    this.svg.setAttribute('aria-hidden', 'true')
    this.capa.append(this.svg)
    caja.append(this.r.domElement, this.capa)
    const tx = { value: null as THREE.Texture | null }
    this.mBrillo = new THREE.ShaderMaterial({ uniforms: { t: tx }, vertexShader: PANTALLA, fragmentShader: 'varying vec2 vUv;uniform sampler2D t;void main(){vec3 c=min(texture2D(t,vUv).rgb,vec3(8.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.8,l),1.);}' })
    this.mDesenf = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: PANTALLA, fragmentShader: 'varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.196;c+=(texture2D(t,vUv+d*1.41).rgb+texture2D(t,vUv-d*1.41).rgb)*.297;c+=(texture2D(t,vUv+d*3.29).rgb+texture2D(t,vUv-d*3.29).rgb)*.095;c+=(texture2D(t,vUv+d*5.8).rgb+texture2D(t,vUv-d*5.8).rgb)*.01;gl_FragColor=vec4(c,1.);}' })
    this.mFinal = new THREE.ShaderMaterial({
      uniforms: { a: { value: null }, p: { value: null }, b: { value: null }, uK: { value: 1 }, uT: { value: 0 }, uB: { value: 0.5 }, uE: { value: 1 }, uEp: { value: 1 }, uV: { value: 0.5 }, uG: { value: 0.04 }, uA: { value: 1 }, uM: { value: 0 } },
      vertexShader: PANTALLA,
      fragmentShader: `varying vec2 vUv;uniform sampler2D a,p,b;uniform float uK,uT,uB,uE,uEp,uV,uG,uA,uM;${RUIDO}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 toma(sampler2D s,vec2 u,float ca){return vec3(texture2D(s,u+vec2(ca,0.)).r,texture2D(s,u).g,texture2D(s,u-vec2(ca,0.)).b);}
void main(){vec2 u=vUv,c=(u-.5)*vec2(uA,1.);
float onda=sin(uK*3.14159);vec2 q=u;vec3 col;
if(uK<1.){float n=fbm(vec3(u*vec2(uA,1.)*2.6,uT*.6));vec2 d=vec2(n-.5,fbm(vec3(u*2.6+9.,uT*.6))-.5);
float r=length(c);float m=smoothstep(0.,.34,uK*1.5-r*.55-n*.42);
vec2 zu=(u-.5);vec3 A=toma(p,.5+zu*(1.-uK*.16)+d*.11*uK,.006*onda)*uEp;vec3 B=toma(a,.5+zu*(1.+(1.-uK)*.10)+d*.09*(1.-uK),.006*onda)*uE;
col=mix(A,B,m)+vec3(.72,.52,.25)*pow(m*(1.-m)*4.,3.)*.22;}
else{float ca=dot(c,c)*.0016+uM*.002;col=toma(a,q,ca)*uE;}
col+=texture2D(b,q).rgb*uB*uE;
col*=1.-uV*smoothstep(.25,1.05,length(c*vec2(.95/max(uA,.55),1.)));
col=aces(col);col=pow(col,vec3(1./2.2));
col+=(h31(vec3(gl_FragCoord.xy,fract(uT)*61.))-.5)*uG;
gl_FragColor=vec4(col,1.);}`,
    })
    this.quad.frustumCulled = false
    this.lienzo.add(this.quad)
    this.ro = new ResizeObserver(() => this.medir())
    this.ro.observe(caja)
    this.medir()
    const c = this.r.domElement
    c.style.touchAction = 'none'
    c.addEventListener('pointerdown', this.baja)
    c.addEventListener('pointermove', this.mueve)
    c.addEventListener('pointerup', this.sube)
    c.addEventListener('pointercancel', this.sube)
    c.addEventListener('wheel', this.rueda, { passive: false })
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.alLento() })
    document.addEventListener('visibilitychange', this.pedir)
  }

  // ——— Navegación ———
  /** Viaja a una sección. El escenario se descarga la primera vez; mientras, el actual sigue visible. */
  async ir(s: Seccion) {
    if (s === this.seccion) return
    this.seccion = s
    const turno = ++this.ida
    let p = this.escenas.get(s)
    if (!p) {
      p = FABRICAS[s]().then((m) => m.default({ r: this.r, ligero: this.dpr < 1.3, pedir: this.despertar, accion: (a, x) => this.alAccion(a, x) }))
      this.escenas.set(s, p)
      p.catch(() => this.escenas.delete(s))
    }
    const e = await p
    if (turno !== this.ida) return
    this.listas.set(s, e)
    this.uso = [s, ...this.uso.filter((x) => x !== s)]
    for (const x of this.uso.splice(3)) { this.listas.get(x)?.soltar(); this.listas.delete(x); this.escenas.delete(x) }
    if (this.datosDe.has(s)) e.datos(this.datosDe.get(s))
    this.compilar(e)
    const habia = this.act
    if (habia) { this.pintarEscena(); [this.rt, this.previa] = [this.previa, this.rt]; this.mFinal.uniforms.uEp.value = habia.clima.exposicion }
    this.act = e
    this.v = { ...this.v, k: this.movimiento ? 0 : 1, s: 0, gx: 0, gy: 0, zoom: 1 }
    this.meta = { s: 0, gx: 0, gy: 0, zoom: 1 }
    this.exceso = 0
    this.paso = habia && this.movimiento ? 0 : 1
    this.t0 = this.pasoT = performance.now()
    e.entrar?.()
    e.luces?.(this.r)
    this.caja.dataset.seccion = s
    this.alListo(s)
    this.despertar()
  }
  private compilar(e: Escenario) { this.r.setRenderTarget(this.rt); this.r.compile(e.escena, this.cam); this.r.setRenderTarget(null) }
  datos(s: Seccion, d: unknown) { this.datosDe.set(s, d); this.listas.get(s)?.datos(d); if (this.listas.get(s) === this.act) this.act?.luces?.(this.r); this.despertar() }
  /** Mueve el recorrido a un punto concreto (0–1) */
  recorrer(s: number) { this.meta.s = Math.max(0, Math.min(1, s)); if (!this.movimiento) this.v.s = this.meta.s; this.despertar() }
  /** Rectángulo de pantalla que no tapan los paneles */
  zonaLibre(x: number, y: number, w: number, h: number, yaMismo = false) { this.libreA = { x, y, w: Math.max(60, w), h: Math.max(60, h) }; if (yaMismo || !this.movimiento) this.libre = { ...this.libreA }; this.despertar() }
  saltar() { this.t0 = this.pasoT = -1e9; this.pedir() }

  // ——— Gestos: arrastrar o rueda en vertical avanza; en horizontal gira; pellizco acerca ———
  private baja = (e: PointerEvent) => {
    if (this.paso < 1 || this.v.k < 1) this.saltar()
    this.punteros.set(e.pointerId, [e.clientX, e.clientY]); this.r.domElement.setPointerCapture(e.pointerId)
    this.gesto = { x: e.clientX, y: e.clientY, t: performance.now(), mov: this.punteros.size > 1, sep: this.separacion() }
  }
  private separacion() { const [a, b] = [...this.punteros.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0 }
  private mueve = (e: PointerEvent) => {
    const p = this.punteros.get(e.pointerId), g = this.gesto
    if (!p || !g) return
    const dx = e.clientX - p[0], dy = e.clientY - p[1]
    this.punteros.set(e.pointerId, [e.clientX, e.clientY])
    if (!g.mov && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return
    g.mov = true
    if (this.punteros.size > 1) { const s = this.separacion(); if (g.sep) this.meta.zoom = Math.max(0.7, Math.min(2.4, this.meta.zoom * (s / g.sep))); g.sep = s }
    else { this.meta.gx -= dx / 220; if (this.act?.recorrido) this.avanzar(-dy / Math.max(260, this.libre.h * 1.4)); else this.meta.gy = Math.max(-0.6, Math.min(0.6, this.meta.gy + dy / 420)) }
    this.despertar()
  }
  private sube = (e: PointerEvent) => {
    const g = this.gesto
    this.punteros.delete(e.pointerId)
    if (!g || this.punteros.size) return
    this.gesto = null
    if (Math.abs(this.exceso) > 0.16) { const d = this.exceso > 0 ? 1 : -1; this.exceso = 0; this.alSalir(d) } else this.exceso = 0
    if (g.mov || performance.now() - g.t > 600 || !this.act?.tocar) return
    const b = this.caja.getBoundingClientRect(), rc = new THREE.Raycaster()
    rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.cam)
    this.act.tocar(rc)
    this.despertar()
  }
  private ruedaT = 0
  private rueda = (e: WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey) { this.meta.zoom = Math.max(0.7, Math.min(2.4, this.meta.zoom * Math.exp(-e.deltaY / 240))); return this.despertar() }
    if (this.act?.recorrido) this.avanzar(e.deltaY / 1400)
    else { this.exceso += e.deltaY / 1400 }
    clearTimeout(this.ruedaT)
    this.ruedaT = window.setTimeout(() => { this.exceso = 0 }, 260)
    if (Math.abs(this.exceso) > 0.3 && this.paso >= 1) { const d = this.exceso > 0 ? 1 : -1; this.exceso = 0; this.alSalir(d) }
    this.despertar()
  }
  private avanzar(d: number) { const s = this.meta.s + d; this.meta.s = Math.max(0, Math.min(1, s)); this.exceso = s > 1 || s < 0 ? this.exceso + d : 0; if (!this.movimiento) this.v.s = this.meta.s }

  // ——— Pintado ———
  private medir() {
    const w = this.caja.clientWidth, h = this.caja.clientHeight
    if (!w || !h) return
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h)
    const W = Math.round(w * this.dpr), H = Math.round(h * this.dpr), ligero = this.dpr < 1.3
    for (const t of [this.rt, this.previa, this.b1, this.b2]) t?.dispose()
    const op = { type: THREE.HalfFloatType, samples: ligero ? 2 : 4 }
    this.rt = new THREE.WebGLRenderTarget(W, H, op); this.previa = new THREE.WebGLRenderTarget(W, H, op)
    const q = { type: THREE.HalfFloatType, depthBuffer: false }
    this.b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, q); this.b2 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, q)
    this.mFinal.uniforms.uA.value = w / h
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    this.despertar()
  }
  /** Mantiene el pintado continuo unos segundos: después el ambiente se detiene y no gasta batería */
  despertar = () => { this.vivoHasta = performance.now() + 5000; this.pedir() }
  pedir = () => { if (!this.pend && !document.hidden) this.pend = requestAnimationFrame(this.cuadro) }

  private cuadro = (ahora: number) => {
    this.pend = 0
    const e = this.act
    if (!e) return
    const bruto = (ahora - this.antes) / 1000, dt = Math.min(0.05, Math.max(0.001, bruto))
    this.antes = ahora
    const v = this.v, m = this.meta
    const k = Math.min(1, (performance.now() - this.t0) / e.duracion)
    v.k = this.movimiento ? suave(Math.max(0, k)) : 1
    const pk = this.movimiento ? Math.min(1, Math.max(0, (performance.now() - this.pasoT) / 850)) : 1
    this.paso = pk < 0.5 ? 2 * pk * pk : 1 - (-2 * pk + 2) ** 2 / 2
    let mov = k < 1 || pk < 1
    for (const c of ['s', 'gx', 'gy', 'zoom'] as const) { const d = m[c] - v[c]; if (Math.abs(d) > 0.0004) { v[c] += this.movimiento ? d * amort(dt, c === 's' ? 170 : 110) : d; mov = true } else v[c] = m[c] }
    for (const c of ['x', 'y', 'w', 'h'] as const) { const d = this.libreA[c] - this.libre[c]; if (Math.abs(d) > 0.4) { this.libre[c] += this.movimiento ? d * amort(dt, 130) : d; mov = true } else this.libre[c] = this.libreA[c] }
    v.aspecto = this.libre.w / this.libre.h
    const sigue = e.tick(ahora / 1000, dt, v)
    this.pintarEscena()
    this.final(ahora / 1000)
    this.rotular()
    if (bruto < 0.4 && (mov || sigue)) this.medirRitmo(bruto)
    if (this.quieto && !mov && !sigue) return
    if (mov || sigue || (this.movimiento && ahora < this.vivoHasta)) this.pedir()
  }
  private pintarEscena() {
    const e = this.act!, t = this.toma, W = this.caja.clientWidth, H = this.caja.clientHeight, L = this.libre
    t.fovH = 0
    e.toma(t, this.v)
    const c = this.cam, tan = (g: number) => Math.tan((g * Math.PI) / 360)
    const alto = Math.max(tan(t.fov), tan(t.fovH) / (L.w / L.h)) / this.v.zoom
    c.aspect = W / H
    c.fov = (Math.atan(alto * (H / L.h)) * 360) / Math.PI
    c.position.copy(t.pos)
    c.setViewOffset(W, H, W / 2 - (L.x + L.w / 2), H / 2 - (L.y + L.h / 2), W, H)
    c.lookAt(t.mira)
    c.updateMatrixWorld()
    this.r.setRenderTarget(this.rt)
    this.r.setClearColor(e.clima.fondo)
    this.r.clear()
    this.r.render(e.escena, c)
  }
  private pase(m: THREE.ShaderMaterial, a: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(a); this.r.render(this.lienzo, this.orto) }
  private final(t: number) {
    const u = this.mFinal.uniforms, c = this.act!.clima
    const bloom = c.bloom > 0
    if (bloom) {
      this.mBrillo.uniforms.t.value = this.rt.texture; this.pase(this.mBrillo, this.b1)
      for (const f of [1, 2.2]) {
        const d = this.mDesenf.uniforms
        d.t.value = this.b1.texture; d.d.value.set(f / this.b1.width, 0); this.pase(this.mDesenf, this.b2)
        d.t.value = this.b2.texture; d.d.value.set(0, f / this.b1.height); this.pase(this.mDesenf, this.b1)
      }
    }
    u.a.value = this.rt.texture; u.p.value = this.previa.texture; u.b.value = this.b1.texture
    u.uK.value = this.paso; u.uT.value = t % 100; u.uB.value = c.bloom * (this.paso < 1 ? this.paso : 1); u.uE.value = c.exposicion; u.uV.value = c.vineta; u.uG.value = c.grano
    u.uM.value = Math.min(1, Math.abs(this.meta.s - this.v.s) * 6)
    this.pase(this.mFinal, null)
  }
  /** Baja la resolución si el teléfono no llega; si aun así va mal, avisa para ofrecer la versión sin 3D */
  private medirRitmo(s: number) {
    this.lentos.push(s)
    if (this.lentos.length < 40) return
    const med = this.lentos.sort((a, b) => a - b)[20]
    this.lentos = []
    if (med > 0.024 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.35); this.medir() } else if (med > 0.09 && this.dpr <= 1) this.alLento()
  }

  private proy = new THREE.Vector3()
  private rotular() {
    const W = this.caja.clientWidth, H = this.caja.clientHeight, L = this.libre
    const es = this.paso < 0.75 || this.v.k < 0.6 ? [] : this.act!.etiquetas(this.v)
    const vistas = new Set<string>(), puestas: { x: number; y: number; w: number }[] = []
    for (const e of es) {
      const p = this.proy.copy(e.punto).project(this.cam)
      const x = ((p.x + 1) / 2) * W, y = ((1 - p.y) / 2) * H
      if (e.visible === false || p.z > 1 || x < L.x + 4 || x > L.x + L.w - 4 || y < L.y + 30 || y > L.y + L.h) continue
      vistas.add(e.id)
      let n = this.nodos.get(e.id)
      if (!n) {
        const b = document.createElement('button'), l = document.createElementNS(this.svg.namespaceURI, 'line') as SVGLineElement, c = document.createElementNS(this.svg.namespaceURI, 'circle') as SVGCircleElement
        b.type = 'button'; b.className = 'etiqueta'; c.setAttribute('r', '2.5')
        this.svg.append(l, c); this.capa.append(b)
        n = { b, l, p: c }; this.nodos.set(e.id, n)
      }
      const { b } = n, txt = e.titulo + '\n' + (e.texto ?? '')
      if (b.dataset.t !== txt) { b.dataset.t = txt; b.replaceChildren(Object.assign(document.createElement('b'), { textContent: e.titulo }), ...(e.texto ? [Object.assign(document.createElement('span'), { textContent: e.texto })] : [])); b.dataset.w = '' }
      b.onclick = e.tocar ?? null; b.disabled = !e.tocar
      const w = +(b.dataset.w || (b.dataset.w = String(b.offsetWidth)))
      const izq = e.dx < 0
      let bx = x + e.dx - (izq ? w : 0); bx = Math.max(L.x + 14, Math.min(L.x + L.w - w - 14, bx))
      let by = Math.max(L.y + 56, Math.min(L.y + L.h - 44, y + e.dy))
      // Si pisa a otra, baja; si no cabe, sube
      const choca = () => puestas.find((q) => bx < q.x + q.w + 6 && q.x < bx + w + 6 && Math.abs(by - q.y) < 40)
      for (let i = 0, q; i < 6 && (q = choca()); i++) by = q.y + 40
      if (by > L.y + L.h - 44) { by = L.y + L.h - 44; for (let i = 0, q; i < 6 && (q = choca()); i++) by = q.y - 40 }
      puestas.push({ x: bx, y: by, w })
      b.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`
      const ex = x < bx ? bx : x > bx + w ? bx + w : x
      n.l.setAttribute('x1', x.toFixed(1)); n.l.setAttribute('y1', y.toFixed(1)); n.l.setAttribute('x2', ex.toFixed(1)); n.l.setAttribute('y2', (by + (ex === x ? (y < by ? 0 : 34) : 9)).toFixed(1))
      n.p.setAttribute('cx', x.toFixed(1)); n.p.setAttribute('cy', y.toFixed(1))
    }
    for (const [id, n] of this.nodos) if (!vistas.has(id)) { n.b.remove(); n.l.remove(); n.p.remove(); this.nodos.delete(id) }
  }
  destruir() {
    cancelAnimationFrame(this.pend); this.ro.disconnect(); document.removeEventListener('visibilitychange', this.pedir)
    this.listas.forEach((e) => e.soltar()); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); this.capa.remove(); this.act = null; this.ida++
  }
}
export function liberar(raiz: THREE.Object3D) {
  raiz.traverse((o) => { const m = o as THREE.Mesh; if (!m.geometry || m.userData.id || m.name.startsWith('_')) return; m.geometry.dispose(); for (const x of [m.material].flat()) x?.dispose?.() })
}
