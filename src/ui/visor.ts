import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export type Vista = 'frente' | 'espalda' | 'lado'
export const ESCAYOLA = '#d8ccb6'

type U = { uColor: { value: THREE.Color }; uTinte: { value: number }; uFibra: { value: number }; uApagado: { value: number }; uSel: { value: number } }

let cargado: Promise<THREE.Group> | null = null
const cargar = () =>
  (cargado ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/modelos/cuerpo.glb').then((g) => g.scene).catch((e) => { cargado = null; throw e }))

function material(u: U, fibras: boolean) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.62, metalness: 0, clearcoat: 0.16, clearcoatRoughness: 0.55, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color;\nattribute vec3 _fibra;\nvarying vec3 vF;\nvarying vec2 vAT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=_fibra*1.8;vAT=color.rg;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uColor;uniform float uTinte,uFibra,uApagado,uSel;varying vec3 vF;varying vec2 vAT;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float haz(vec3 q){return ruido(q*170.)*.55+ruido(q*420.)*.45;}`)
      .replace('#include <color_fragment>', `
float sFib=haz(vF);
float ten=smoothstep(.25,.85,vAT.g);
float ao=vAT.r;
vec3 base=mix(uColor,mix(uColor,vec3(.93,.89,.80),.78),ten*uTinte);
base*=mix(1.,.80+.36*sFib,uFibra*(1.-ten*.6));
vec3 hondo=mix(vec3(.30,.27,.27),uColor*.32,uTinte);
base=mix(base*hondo*1.6,base,smoothstep(.12,.92,ao));
base=mix(base,base*.42+vec3(.012,.022,.045),uApagado);
diffuseColor.rgb=base;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(uFibra>0.){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float bx=dFdx(sFib),by=dFdy(sFib);
vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
vec3 g=sign(det)*(bx*r1+by*r2);float f=.0011*uFibra*(1.-ten*.7);
normal=normalize(abs(det)*normal-f*g);}`)
      .replace('#include <opaque_fragment>', `outgoingLight*=mix(.42,1.,smoothstep(.0,.85,ao));
float borde=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
outgoingLight+=borde*uSel*vec3(1.,.82,.5)*.55;
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'sayago-cuerpo'
  void fibras
  return m
}

export class Visor {
  private r: THREE.WebGLRenderer
  private esc = new THREE.Scene()
  private cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20)
  private ctl: OrbitControls
  private ro: ResizeObserver
  private piezas = new Map<string, { malla: THREE.Mesh; u: U }>()
  private colores: Record<string, string> = {}
  private sel: string | null = null
  private giro: { desde: number; hasta: number; t0: number } | null = null
  private pendiente = 0
  private abajo: [number, number, number] | null = null
  private muerto = false
  onSelect: (id: string | null) => void = () => {}

  constructor(private caja: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.r.toneMapping = THREE.ACESFilmicToneMapping
    this.r.toneMappingExposure = 0.8
    const c = this.r.domElement
    c.setAttribute('aria-hidden', 'true')
    caja.appendChild(c)
    const pm = new THREE.PMREMGenerator(this.r)
    this.esc.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture
    this.esc.environmentIntensity = 0.34
    pm.dispose()
    const luz = (color: string, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(color, i); l.position.set(x, y, z); this.cam.add(l); this.cam.add(l.target); l.target.position.set(0, 0, -5) }
    luz('#fff1dc', 2.5, -2.6, 3.2, 0.5)
    luz('#9db6e6', 0.75, 3.4, 0.4, 0)
    luz('#ffd79a', 1.5, 2.4, 2.2, -8.5)
    this.esc.add(this.cam)
    this.ctl = new OrbitControls(this.cam, c)
    this.ctl.enablePan = false
    this.ctl.enableDamping = true
    this.ctl.dampingFactor = 0.09
    this.ctl.minPolarAngle = Math.PI * 0.28
    this.ctl.maxPolarAngle = Math.PI * 0.62
    this.ctl.enableZoom = matchMedia('(pointer: coarse)').matches // con ratón, la rueda desplaza la página
    c.style.touchAction = 'pan-y'
    this.ctl.addEventListener('change', this.pedir)
    this.ctl.addEventListener('start', () => { this.giro = null })
    c.addEventListener('pointerdown', (e) => { this.abajo = [e.clientX, e.clientY, performance.now()] })
    c.addEventListener('pointerup', this.toque)
    c.addEventListener('webglcontextlost', (e) => e.preventDefault())
    this.ro = new ResizeObserver(() => this.medir())
    this.ro.observe(caja)
  }

  async iniciar() {
    const g = (await cargar()).clone(true)
    if (this.muerto) return
    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const id = m.name || m.parent!.name
      const mus = !id.startsWith('_') || id === '_musculo'
      const u: U = { uColor: { value: new THREE.Color(ESCAYOLA) }, uTinte: { value: 1 }, uFibra: { value: mus ? 1 : 0 }, uApagado: { value: 0 }, uSel: { value: 0 } }
      m.material = material(u, mus)
      this.piezas.set(id, { malla: m, u })
    })
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v;void main(){float a=smoothstep(.5,.0,length(v));gl_FragColor=vec4(.01,.02,.05,a*a*.6);}',
    }))
    sombra.rotation.x = -Math.PI / 2
    sombra.position.set(0, 0.002, 0.03)
    this.esc.add(g, sombra)
    this.aplicar()
    this.medir()
  }

  private medir() {
    const { clientWidth: w, clientHeight: h } = this.caja
    if (!w || !h) return
    this.r.setSize(w, h)
    this.cam.aspect = w / h
    const alto = 1.86, ancho = 0.8, tan = Math.tan((this.cam.fov * Math.PI) / 360)
    const d = Math.max(alto / 2 / tan, ancho / 2 / tan / this.cam.aspect)
    this.cam.updateProjectionMatrix()
    this.ctl.target.set(0, 0.878, 0)
    this.ctl.minDistance = d * 0.35
    this.ctl.maxDistance = d * 1.1
    if (this.cam.position.lengthSq() < 0.01) this.cam.position.set(Math.sin(0.32) * d, 1.0, Math.cos(0.32) * d)
    else this.cam.position.sub(this.ctl.target).setLength(d).add(this.ctl.target)
    this.ctl.update()
    this.pintar()
  }

  private aplicar() {
    for (const [id, { u }] of this.piezas) {
      const color = this.colores[id]
      u.uColor.value.set(color ?? (id === '_hueso' ? '#cdbfa5' : id === '_tendon' ? '#e6dcc8' : ESCAYOLA))
      u.uApagado.value = this.sel && this.sel !== id ? (id.startsWith('_') ? 0.55 : 0.5) : 0
      u.uSel.value = this.sel === id ? 1 : 0
    }
    this.pedir()
  }
  pintarMusculos(c: Record<string, string>) { this.colores = c; this.aplicar() }
  seleccionar(id: string | null, vista?: Vista) { this.sel = id; this.aplicar(); if (vista) this.mirar(vista) }
  mirar(v: Vista) {
    const hasta = { frente: 0.28, espalda: Math.PI + 0.28, lado: Math.PI / 2 }[v]
    const desde = this.ctl.getAzimuthalAngle()
    let d = (hasta - desde) % (Math.PI * 2)
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.azimut(desde + d); return }
    this.giro = { desde, hasta: desde + d, t0: performance.now() }
    this.pedir()
  }
  private azimut(a: number) {
    const o = this.cam.position.clone().sub(this.ctl.target), r = Math.hypot(o.x, o.z)
    this.cam.position.set(Math.sin(a) * r, o.y, Math.cos(a) * r).add(this.ctl.target)
    this.ctl.update()
    this.pedir()
  }

  private pedir = () => { if (!this.pendiente && !this.muerto) this.pendiente = requestAnimationFrame(() => { this.pendiente = 0; this.pintar() }) }
  private pintar() {
    if (this.muerto) return
    if (this.giro) {
      const k = Math.min(1, (performance.now() - this.giro.t0) / 620), e = 1 - (1 - k) ** 3
      const { desde, hasta } = this.giro
      if (k === 1) this.giro = null
      this.azimut(desde + (hasta - desde) * e)
    } else this.ctl.update()
    this.r.render(this.esc, this.cam)
  }
  private toque = (e: PointerEvent) => {
    const a = this.abajo
    this.abajo = null
    if (!a || Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 7 || performance.now() - a[2] > 600) return
    const b = this.r.domElement.getBoundingClientRect()
    const rc = new THREE.Raycaster()
    rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.cam)
    const h = rc.intersectObjects([...this.piezas.values()].map((p) => p.malla), false)
    // Un tendón o fascia fina por delante no debe impedir elegir el músculo que tapa
    const id = h.slice(0, 4).filter((x) => x.distance - h[0].distance < 0.02).map((x) => this.nombre(x.object)).find((n) => n && !n.startsWith('_'))
    this.onSelect(id ?? null)
  }
  private nombre(o: THREE.Object3D) { for (const [id, p] of this.piezas) if (p.malla === o) return id; return null }

  destruir() {
    this.muerto = true
    cancelAnimationFrame(this.pendiente)
    this.ro.disconnect()
    this.ctl.dispose()
    this.piezas.forEach((p) => (p.malla.material as THREE.Material).dispose())
    this.esc.environment?.dispose()
    this.r.dispose()
    this.r.forceContextLoss()
    this.r.domElement.remove()
  }
}
