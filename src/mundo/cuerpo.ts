import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Musculo } from '../dominio/tipos.ts'
import { RELIEVE, RUIDO } from './glsl.ts'

let cargado: Promise<THREE.Group> | null = null
export const cargarCuerpo = () =>
  (cargado ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/modelos/cuerpo.glb').then((g) => g.scene).catch((e) => { cargado = null; throw e }))

export interface Acabado { base: string; hueso?: string; tendon?: string; metal: number; rugosidad: number; tinteTendon: number; fibra?: number }
export const ESCAYOLA: Acabado = { base: '#d8ccb6', hueso: '#cdbfa5', tendon: '#e6dcc8', metal: 0, rugosidad: 0.62, tinteTendon: 0.78 }
export const BRONCE: Acabado = { base: '#4a4640', hueso: '#3a3734', tendon: '#615a4f', metal: 0.55, rugosidad: 0.46, tinteTendon: 0.12 }

interface Pieza { malla: THREE.Mesh; u: Record<'uColor' | 'uTinte' | 'uFibra' | 'uSel' | 'uLuz' | 'uTen', { value: never }>; de: THREE.Color; a: THREE.Color; luzDe: number; luzA: number; retraso: number }

/** Una figura anatómica. La geometría se comparte entre escenarios; el acabado es de cada uno. */
export class Cuerpo {
  readonly grupo = new THREE.Group()
  private piezas = new Map<string, Pieza>()
  private t = 9
  private constructor(private ac: Acabado) {}

  static async crear(ac: Acabado) {
    const c = new Cuerpo(ac), g = (await cargarCuerpo()).clone(true)
    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const id = m.name || m.parent!.name, musculo = !id.startsWith('_') || id === '_musculo'
      const u = { uColor: { value: new THREE.Color(c.neutro(id)) }, uTinte: { value: ac.tinteTendon }, uFibra: { value: musculo ? ac.fibra ?? 1 : 0 }, uSel: { value: 0 }, uLuz: { value: 0 }, uTen: { value: new THREE.Color(ac.tendon ?? '#ece2cd') } } as unknown as Pieza['u']
      m.material = c.material(u)
      m.castShadow = m.receiveShadow = true
      c.piezas.set(id, { malla: m, u, de: new THREE.Color(c.neutro(id)), a: new THREE.Color(c.neutro(id)), luzDe: 0, luzA: 0, retraso: 0 })
    })
    c.grupo.add(g)
    return c
  }
  private neutro(id: string) { return id === '_hueso' || id === '_craneo' ? this.ac.hueso ?? this.ac.base : id === '_tendon' ? this.ac.tendon ?? this.ac.base : this.ac.base }

  /** Tiñe músculos. `luz` es el brillo propio, que se nota sobre todo en escenarios oscuros. */
  pintar(colores: Partial<Record<Musculo, { color: string; luz?: number }>>, animar = true, escalonado = 0) {
    let i = 0
    for (const [id, p] of this.piezas) {
      const c = colores[id as Musculo]
      p.de.copy(p.u.uColor.value); p.luzDe = p.u.uLuz.value
      p.a.set(c?.color ?? this.neutro(id)); p.luzA = c?.luz ?? 0
      p.retraso = c && escalonado ? i++ * escalonado : 0
    }
    this.t = animar ? 0 : 9
    this.tick(0)
  }
  elegir(id: string | null) { for (const [k, p] of this.piezas) (p.u.uSel as { value: number }).value = k === id ? 1 : 0 }
  /** Avanza el cambio de color; devuelve true mientras siga cambiando */
  tick(dt: number) {
    if (this.t > 2.5) { if (this.t === 9) { for (const p of this.piezas.values()) { (p.u.uColor.value as THREE.Color).copy(p.a); (p.u.uLuz as { value: number }).value = p.luzA } this.t = 10 } return false }
    this.t += dt
    for (const p of this.piezas.values()) { const k = Math.min(1, Math.max(0, (this.t - p.retraso) / 0.55)), e = k * k * (3 - 2 * k); (p.u.uColor.value as THREE.Color).lerpColors(p.de, p.a, e); (p.u.uLuz as { value: number }).value = p.luzDe + (p.luzA - p.luzDe) * e }
    return this.t < 2.5
  }
  /** Centro y tamaño de un músculo, en el espacio de la figura */
  caja(id: Musculo) { const m = this.piezas.get(id)!.malla; m.geometry.computeBoundingBox(); m.updateWorldMatrix(true, false); return m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld).applyMatrix4(this.grupo.matrixWorld.clone().invert()) }
  tocado(rc: THREE.Raycaster): Musculo | null {
    const mallas = [...this.piezas].map(([id, p]) => ((p.malla.userData.id = id), p.malla)), h = rc.intersectObjects(mallas, false)
    // Un tendón o una fascia fina por delante no debe impedir elegir el músculo que tapa
    return (h.slice(0, 5).filter((x) => x.distance - h[0].distance < 0.02).map((x) => x.object.userData.id as string).find((n) => !n.startsWith('_')) as Musculo) ?? null
  }
  soltar() { this.piezas.forEach((p) => (p.malla.material as THREE.Material).dispose()) }

  private material(u: Pieza['u']) {
    const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: this.ac.rugosidad, metalness: this.ac.metal, clearcoat: 0.16, clearcoatRoughness: 0.55 })
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 color;attribute vec3 _fibra;varying vec3 vF;varying vec2 vAT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=_fibra*1.8;vAT=color.rg;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform vec3 uColor,uTen;uniform float uTinte,uFibra,uSel,uLuz;varying vec3 vF;varying vec2 vAT;${RUIDO}${RELIEVE}float gFib,gAo,gTen;`)
        .replace('#include <color_fragment>', `gFib=ruido(vF*170.)*.55+ruido(vF*420.)*.45;gTen=smoothstep(.25,.85,vAT.g);gAo=vAT.r;
vec3 base=mix(uColor,uTen,gTen*uTinte);base*=mix(1.,.80+.36*gFib,uFibra*(1.-gTen*.6));
base=mix(base*uColor*.5,base,smoothstep(.12,.92,gAo));diffuseColor.rgb=base;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uFibra>0.)normal=relieve(normal,-vViewPosition,gFib,.0011*uFibra*(1.-gTen*.7));')
        .replace('#include <opaque_fragment>', `outgoingLight*=mix(.38,1.,smoothstep(0.,.85,gAo));
float bo=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
outgoingLight+=uColor*uLuz*(.35+.65*gAo)*(1.-gTen*.8)*(.7+.6*gFib)+bo*uSel*vec3(1.,.8,.48)*.8;
#include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'sayago-cuerpo'
    return m
  }
}
