import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Musculo } from '../../dominio/tipos.ts'
import { Cuerpo, ESCAYOLA } from '../cuerpo.ts'
import { RUIDO } from '../glsl.ts'
import { oro, polvo, superficie } from '../materiales.ts'
import { liberar, type Contexto, type Escenario, type Etiqueta, type Vista } from '../mundo.ts'

export interface DatosHoy { bloques: { id: string; nombre: string; detalle: string; series: number; hechas: number }[]; musculos: Musculo[]; ayudan: Musculo[] }
const PASO = 1.35
const SOL = new THREE.Vector3(0.16, 0.055, -1).normalize()

const CIELO = `${RUIDO}
vec3 cielo(vec3 d,vec3 sol,float t){
float h=d.y;vec3 c=mix(vec3(.93,.60,.36),vec3(.50,.45,.48),smoothstep(-.02,.17,h));c=mix(c,vec3(.10,.16,.30),smoothstep(.08,.48,h));c=mix(c,vec3(.022,.045,.10),smoothstep(.35,.95,h));
float s=max(dot(d,sol),0.);c+=vec3(1.,.55,.22)*pow(s,7.)*.42+vec3(1.,.72,.40)*pow(s,60.)*.9+vec3(1.,.86,.62)*smoothstep(.99935,.9997,s)*9.;
float n=fbm(vec3(d.x*2.2/(h+.22),t*.012,h*16.));c=mix(c,mix(vec3(1.,.66,.42),vec3(.26,.27,.38),smoothstep(.05,.36,h)),smoothstep(.50,.78,n)*smoothstep(.02,.09,h)*(1.-smoothstep(.25,.6,h))*.62);
return c;}`

/** Terraza de piedra al amanecer. Cada bloque es un ejercicio de hoy; su altura son las series previstas. */
export default async function hoy(ctx: Contexto): Promise<Escenario> {
  const escena = new THREE.Scene()
  escena.fog = new THREE.FogExp2('#9c8578', 0.028)
  const uT = { value: 0 }, uSol = { value: SOL }
  const domo = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT, uSol },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 uSol;uniform float uT;${CIELO}void main(){gl_FragColor=vec4(cielo(normalize(d),uSol,uT),1.);}`,
  }))
  escena.add(domo)
  // El propio cielo ilumina y se refleja en la piedra húmeda
  const pm = new THREE.PMREMGenerator(ctx.r), aux = new THREE.Scene()
  aux.add(domo.clone())
  const env = pm.fromScene(aux, 0.02, 0.1, 400).texture
  pm.dispose()
  escena.environment = env
  escena.environmentIntensity = 0.62

  const sol = new THREE.DirectionalLight('#ffb978', 3.4)
  sol.position.copy(SOL).multiplyScalar(14).add(new THREE.Vector3(3.2, 3.2, 0))
  sol.castShadow = true
  sol.shadow.mapSize.setScalar(ctx.ligero ? 1024 : 2048)
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4, near: 1, far: 40 })
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4
  const relleno = new THREE.DirectionalLight('#8fa4d0', 0.7); relleno.position.set(-4, 5, 7)
  escena.add(sol, sol.target, relleno)

  // Montañas entre la niebla
  for (const [z, alto, color, semilla] of [[-120, 13, '#6d6470', 3], [-85, 8.5, '#54505f', 11], [-58, 5.2, '#3a3d50', 27]] as const) {
    const n = 160, f = new THREE.Shape(); f.moveTo(-130, -30)
    for (let i = 0; i <= n; i++) { const x = -130 + (i / n) * 260, h = (Math.sin(x * 0.045 + semilla) + Math.sin(x * 0.11 + semilla * 2.1) * 0.5 + Math.sin(x * 0.31 + semilla) * 0.18 + Math.sin(x * 0.83) * 0.06) * 0.42 + 0.35; f.lineTo(x, -3 + alto * Math.max(0, h) * (0.55 + 0.45 * Math.min(1, Math.abs(x - 14) / 40))) }
    f.lineTo(130, -30)
    const m = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, b: { value: alto } }, vertexShader: 'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 c;uniform float b;void main(){gl_FragColor=vec4(mix(vec3(.86,.60,.42),c*.75,smoothstep(-4.,b*.8,y)),1.);}' }))
    m.position.z = z
    escena.add(m)
  }
  // Mar de niebla bajo la terraza y jirones que cruzan
  const niebla = (w: number, h: number, x: number, y: number, z: number, a: number, tumbada = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT, a: { value: a }, s: { value: x * 3.1 + z } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float uT,a,s;${RUIDO}void main(){float n=fbm(vec3(v*vec2(5.,2.2)+vec2(uT*.018,0.)+s,uT*.02));vec2 q=smoothstep(0.,.28,v)*smoothstep(0.,.28,1.-v);gl_FragColor=vec4(mix(vec3(.62,.50,.47),vec3(1.,.74,.52),n),smoothstep(.34,.82,n)*q.x*q.y*a);}`,
    }))
    m.position.set(x, y, z); if (tumbada) m.rotation.x = -Math.PI / 2
    escena.add(m)
  }
  niebla(150, 60, 0, -2.2, -46, 1, true); niebla(60, 9, -6, 0.2, -24, 0.75); niebla(46, 6, 9, -0.3, -17, 0.6)

  // Terraza
  const losa = superficie({
    color: '#a89c8a', rugosidad: 0.66, escala: 1.7, contraste: 0.34, relieve: 0.006,
    extra: `if(vNo.y>.5){vec2 g=P.xz/vec2(1.5,1.5);vec2 id=floor(g),fr=abs(fract(g)-.5);float t=h31(vec3(id,3.));col*=.86+.24*t;
float j=smoothstep(.484,.4935,max(fr.x,fr.y));col*=1.-j*.72;alt-=j*2.2;float agua=smoothstep(.50,.62,fbm(P*.55+4.)+(t-.5)*.1);rug=mix(rug,.09,agua*(1.-j));alt=mix(alt,.5,agua*.9);col*=1.-agua*.42;}`,
  })
  const suelo = new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.2, 27), losa)
  suelo.position.set(0, -0.6, -4.5); suelo.receiveShadow = true
  const canto = superficie({ color: '#94887a', rugosidad: 0.8, escala: 3, contraste: 0.4, relieve: 0.01 })
  for (const x of [-6.1, 6.1]) for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.5 + (i % 2) * 0.1, 3.4, 2, 0.03), canto); p.position.set(x, 0.24, 4 - i * 4.4); p.castShadow = p.receiveShadow = true; escena.add(p) }
  const polvillo = polvo(140, [10, 3.4, 16], '#ffd3a0', 0.014)
  polvillo.position.set(0, 1.6, -5)
  escena.add(suelo, polvillo)

  const piedra = superficie({ color: '#c9bca6', rugosidad: 0.72, escala: 2.6, contraste: 0.26, relieve: 0.007 })
  const matOro = oro(), hueco = new THREE.MeshStandardMaterial({ color: '#2a2620', roughness: 0.9 })
  const encendida = new THREE.MeshStandardMaterial({ color: '#b8924c', metalness: 0.6, roughness: 0.35, emissive: '#d89a3c', emissiveIntensity: 1.5 })
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.42, 72), piedra)
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.635, 0.012, 8, 96), matOro); aro.rotation.x = Math.PI / 2; aro.position.y = 0.21
  pedestal.add(aro); pedestal.castShadow = pedestal.receiveShadow = true
  escena.add(pedestal)

  let d: DatosHoy = { bloques: [], musculos: [], ayudan: [] }, bloques: { g: THREE.Group; alto: number; x: number; z: number }[] = [], cuerpo: Cuerpo | null = null, firma = '', subida = 9, fin = -4
  const elegir = (id: string) => ctx.accion('ejercicio', id)
  void Cuerpo.crear(ESCAYOLA).then((c) => { cuerpo = c; escena.add(c.grupo); colocar(); pintar(); ctx.r.shadowMap.needsUpdate = true; ctx.pedir() }).catch(() => {})
  const pintar = () => cuerpo?.pintar(Object.fromEntries([...d.ayudan.map((m) => [m, { color: '#cfae72', luz: 0.05 }]), ...d.musculos.map((m) => [m, { color: '#b4822f', luz: 0.42 }])]), true, 0.08)
  const colocar = () => { fin = d.bloques.length ? -d.bloques.length * PASO - 1.5 : -2.4; pedestal.position.set(0, 0.21, fin); cuerpo?.grupo.position.set(0, 0.42, fin); sol.target.position.set(0, 0, fin / 2); sol.position.copy(SOL).multiplyScalar(14).add(new THREE.Vector3(3.2, 3.6, fin / 2)) }

  const rehacer = () => {
    bloques.forEach((b) => { escena.remove(b.g); b.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()) })
    bloques = d.bloques.map((b, i) => {
      const alto = 0.34 + b.series * 0.115, ancho = 1.02, x = (i % 2 ? 1 : -1) * 0.66, z = -i * PASO, g = new THREE.Group()
      const m = new THREE.Mesh(new RoundedBoxGeometry(ancho, alto, 0.86, 3, 0.022), piedra); m.position.y = alto / 2; m.castShadow = m.receiveShadow = true
      const filo = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.86, 0.008, 0.72), matOro); filo.position.y = alto + 0.001
      const tapa = new THREE.Mesh(new RoundedBoxGeometry(ancho * 0.84, 0.03, 0.70, 2, 0.008), piedra); tapa.position.y = alto + 0.008; tapa.receiveShadow = true
      g.add(m, filo, tapa)
      // Una muesca por serie: se enciende al registrarla
      const w = Math.min(0.15, 0.78 / b.series)
      for (let s = 0; s < b.series; s++) { const q = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.11, 0.02), s < b.hechas ? encendida : hueco); q.position.set((s - (b.series - 1) / 2) * w, alto - 0.14, 0.432); g.add(q) }
      g.userData.id = b.id; g.position.set(x, 0, z); escena.add(g)
      return { g, alto, x, z }
    })
    colocar()
  }
  const toma = new THREE.Vector3()
  return {
    escena, clima: { exposicion: 0.86, bloom: 0.55, vineta: 0.42, grano: 0.035, fondo: '#1a2238' }, recorrido: true, duracion: 1400,
    datos(x) { d = x as DatosHoy; const f = JSON.stringify(d); if (f === firma) return; firma = f; rehacer(); pintar(); ctx.r.shadowMap.needsUpdate = true },
    entrar() { subida = 0 },
    luces(r) { r.shadowMap.needsUpdate = true },
    tick(t, dt, v) {
      uT.value = t; (polvillo.material as THREE.ShaderMaterial).uniforms.uT.value = t
      const vivo = subida < 1.35
      subida = v.k >= 1 ? 9 : subida + dt
      bloques.forEach((b, i) => { const k = Math.min(1, Math.max(0, (subida - 0.12 - i * 0.09) / 0.6)), e = 1 - (1 - k) ** 4; b.g.position.y = -(b.alto + 0.06) * (1 - e) })
      if (vivo) ctx.r.shadowMap.needsUpdate = true
      const c = cuerpo?.tick(dt) ?? false
      return vivo || c
    },
    toma(o, v) {
      const n = bloques.length, retrato = v.aspecto < 1, e = 1 - v.k, s = v.s
      const z0 = n ? (retrato ? 4.3 : 3.5) : 2.6, z1 = fin + (retrato ? 3.6 : 3.1)
      const z = z0 + (z1 - z0) * s + e * 2.6
      const g = Math.max(-0.5, Math.min(0.5, v.gx * 0.45))
      o.pos.set(Math.sin(g) * 2.4 + (retrato ? 0 : 0.5) * (1 - s), 1.62 + 0.5 * (1 - s) + e * 1.5, z)
      toma.set(0, n ? 0.95 + 0.42 * s : 1.3, Math.min(z - 3.4, fin * (0.42 + 0.58 * s)))
      o.mira.copy(toma); o.fov = retrato ? 46 : 38; o.fovH = 38
    },
    etiquetas(v: Vista): Etiqueta[] {
      const f = v.s * (d.bloques.length - 1 + 0.6), retrato = v.aspecto < 1, max = retrato ? 3 : 6
      return d.bloques.map((b, i) => ({ id: b.id, titulo: b.nombre, texto: b.detalle, punto: new THREE.Vector3(bloques[i].x, bloques[i].alto + bloques[i].g.position.y + 0.03, bloques[i].z), dx: i % 2 ? (retrato ? 18 : 46) : retrato ? -18 : -46, dy: retrato ? -58 : -48, visible: i >= Math.floor(f - 0.4) && i < f - 0.4 + max, tocar: () => elegir(b.id) }))
    },
    tocar(rc) { const h = rc.intersectObjects(bloques.map((b) => b.g), true)[0]; if (h) { let o: THREE.Object3D | null = h.object; while (o && !o.userData.id) o = o.parent; if (o) return elegir(o.userData.id as string) } const m = cuerpo?.tocado(rc); if (m) ctx.accion('musculo', m) },
    soltar() { cuerpo?.soltar(); if (cuerpo) escena.remove(cuerpo.grupo); liberar(escena); env.dispose() },
  }
}
