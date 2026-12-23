import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MUSCULOS, type Musculo } from '../../dominio/tipos.ts'
import { discos } from '../../dominio/discos.ts'
import { BRONCE, Cuerpo } from '../cuerpo.ts'
import { haz, polvo, superficie } from '../materiales.ts'
import { liberar, type Contexto, type Escenario, type Etiqueta } from '../mundo.ts'

export interface DatosEntreno { musculos: Musculo[]; ayudan: Musculo[]; /** kg en la barra, si el ejercicio la usa */ barra: number | null; /** 0–1: descanso consumido; null = sin descanso */ descanso: number | null; general?: boolean; /** series guardadas: al subir, la sala responde */ guardadas?: number; marca?: boolean }

/** Sala de hierro. Un foco cae sobre el músculo del ejercicio actual y la barra lleva los discos reales. */
export default async function entreno(ctx: Contexto): Promise<Escenario> {
  const escena = new THREE.Scene()
  escena.fog = new THREE.FogExp2('#070b13', 0.085)
  escena.background = new THREE.Color('#05080f')
  const pm = new THREE.PMREMGenerator(ctx.r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture
  pm.dispose()
  escena.environment = env; escena.environmentIntensity = 0.075

  const hierro = superficie({ color: '#3b3f46', rugosidad: 0.5, metal: 0.85, escala: 5, contraste: 0.5, relieve: 0.0035, extra: 'float ox=smoothstep(.56,.74,fbm(P*2.3+5.));col=mix(col,vec3(.16,.085,.05),ox*.55);rug+=ox*.3;' })
  const negro = superficie({ color: '#1b1d21', rugosidad: 0.62, metal: 0.4, escala: 9, contraste: 0.3, relieve: 0.002 })
  const caucho = superficie({
    color: '#17191d', rugosidad: 0.7, escala: 14, contraste: 0.25, relieve: 0.0025,
    extra: `if(vNo.y>.5){vec2 g=P.xz;vec2 fr=abs(fract(g)-.5);float j=smoothstep(.488,.496,max(fr.x,fr.y));col*=1.-j*.6;alt-=j;float m=step(.86,h31(vec3(floor(P.xz*150.),1.)));col+=m*vec3(.035,.04,.05);
float r=length(P.xz);float aro=smoothstep(.012,.006,abs(r-.86));col=mix(col,vec3(.46,.33,.14),aro);rug=mix(mix(rug,.32,smoothstep(.45,.6,fbm(P*.8))),.35,aro);}`,
  })
  const suelo = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 22), caucho); suelo.position.set(0, -0.1, -2); suelo.receiveShadow = true
  const pared = superficie({ color: '#23272e', rugosidad: 0.85, escala: 1.2, contraste: 0.55, relieve: 0.02, extra: 'float ch=abs(fract(P.x*1.1)-.5);alt+=smoothstep(.40,.46,ch)*1.4;col*=1.-smoothstep(.455,.49,ch)*.5;' })
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 0.2), pared); fondo.position.set(0, 3.4, -7.2)
  escena.add(suelo, fondo)

  // Pórticos de vigas que se pierden en la niebla
  const perfil = (l: number) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.3, l, 0.045), hierro), b = a.clone(), c = new THREE.Mesh(new THREE.BoxGeometry(0.045, l, 0.26), hierro); a.position.z = 0.14; b.position.z = -0.14; g.add(a, b, c); g.traverse((o) => { o.castShadow = o.receiveShadow = true }); return g }
  for (let i = 0; i < 4; i++) { const z = 1.2 - i * 2.6; for (const x of [-3.1, 3.1]) { const c = perfil(5); c.position.set(x, 2.5, z); escena.add(c) } const v = perfil(6.5); v.rotation.z = Math.PI / 2; v.position.set(0, 4.7, z); escena.add(v) }

  // Jaula detrás de la figura
  const jaula = new THREE.Group()
  for (const x of [-0.62, 0.62]) for (const z of [-0.75, -1.85]) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.075, 2.35, 0.075, 1, 0.006), negro); p.position.set(x, 1.175, z); jaula.add(p); if (z === -0.75) for (let i = 0; i < 17; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.078, 10), new THREE.MeshBasicMaterial({ color: '#030406' })); o.rotation.x = Math.PI / 2; o.position.set(x, 0.42 + i * 0.105, z); jaula.add(o) } }
  for (const [y, z] of [[2.31, -0.75], [2.31, -1.85], [0.05, -1.85]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.07), negro); p.position.set(0, y, z); jaula.add(p) }
  for (const x of [-0.62, 0.62]) for (const y of [2.31, 0.05]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.1), negro); p.position.set(x, y, -1.3); jaula.add(p) }
  jaula.traverse((o) => { o.castShadow = o.receiveShadow = true })
  escena.add(jaula)

  // Barra olímpica
  const acero = new THREE.MeshStandardMaterial({ color: '#9aa0a8', metalness: 1, roughness: 0.3 })
  const barra = new THREE.Group(), ejeG = new THREE.CylinderGeometry(0.014, 0.014, 1.31, 16), mangaG = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 20)
  const eje = new THREE.Mesh(ejeG, acero); eje.rotation.z = Math.PI / 2; barra.add(eje)
  for (const l of [-1, 1]) { const m = new THREE.Mesh(mangaG, acero); m.rotation.z = Math.PI / 2; m.position.x = l * 0.865; barra.add(m) }
  const pilas = new THREE.Group(); barra.add(pilas)
  barra.position.set(0, 0.225, 0.95)
  escena.add(barra)
  const matDisco = superficie({ color: '#24272c', rugosidad: 0.5, metal: 0.6, escala: 12, contraste: 0.35, relieve: 0.003 }), matAro = new THREE.MeshStandardMaterial({ color: '#b8924c', metalness: 0.9, roughness: 0.42 })
  const disco = (kg: number) => {
    const r = kg >= 15 ? 0.225 : kg >= 10 ? 0.19 : kg >= 5 ? 0.15 : kg >= 2.5 ? 0.115 : 0.09, w = kg >= 20 ? 0.056 : kg >= 15 ? 0.046 : kg >= 10 ? 0.036 : kg >= 5 ? 0.028 : 0.02, h = w / 2
    const p = [[0.026, -h * 0.9], [0.055, -h], [0.065, -h * 0.55], [r * 0.76, -h * 0.55], [r * 0.82, -h], [r - 0.006, -h], [r, -h + 0.006], [r, h - 0.006], [r - 0.006, h], [r * 0.82, h], [r * 0.76, h * 0.55], [0.065, h * 0.55], [0.055, h], [0.026, h * 0.9]].map(([a, b]) => new THREE.Vector2(a, b))
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry(p, 56), matDisco); m.castShadow = m.receiveShadow = true
    g.add(m)
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(r * 0.79, 0.0035, 6, 64), matAro); a.rotation.x = Math.PI / 2; a.position.y = s * h * 0.9; g.add(a) }
    g.rotation.z = Math.PI / 2
    return { g, w }
  }
  const cargar = (kg: number | null) => {
    pilas.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); pilas.clear()
    barra.visible = kg !== null
    if (kg === null) return
    let x = 0.665
    for (const k of discos(kg).lado) { const a = disco(k), b = disco(k); a.g.position.x = x + a.w / 2; b.g.position.x = -x - a.w / 2; pilas.add(a.g, b.g); x += a.w + 0.004 }
  }

  // Luces: un foco cálido y dos contras frías
  const foco = new THREE.SpotLight('#ffe2b8', 105, 9, 0.3, 0.75, 1.7)
  foco.castShadow = true; foco.shadow.mapSize.setScalar(ctx.ligero ? 1024 : 2048); foco.shadow.bias = -0.0004; foco.shadow.normalBias = 0.012; foco.shadow.radius = 5
  Object.assign(foco.shadow.camera, { near: 0.8, far: 8 })
  const c1 = new THREE.SpotLight('#6f92d8', 60, 10, 0.7, 1, 1.6), c2 = new THREE.SpotLight('#4d6fb4', 46, 10, 0.7, 1, 1.6)
  c1.position.set(-2.6, 2.7, -2.6); c2.position.set(2.8, 1.7, -2.5); c1.target.position.set(0, 1.1, 0); c2.target.position.set(0, 1, 0)
  const relleno = new THREE.PointLight('#c79a5c', 1.5, 6, 1.6); relleno.position.set(1.6, 1.3, 2.4)
  escena.add(foco, foco.target, c1, c1.target, c2, c2.target, relleno)
  const rayo = haz(0.85, 4.4, '#ffd9a6', 0.13)
  const lampara = new THREE.Group(), copa = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.3, 32, 1, true), negro), bomb = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4, 2.8) }))
  copa.material.side = THREE.DoubleSide; bomb.rotation.x = Math.PI / 2; bomb.position.y = -0.12; lampara.add(copa, bomb)
  const motas = polvo(ctx.ligero ? 90 : 190, [3.4, 3, 3.4], '#ffe0b4', 0.009); motas.position.set(0, 1.5, 0.2)
  // Aro de descanso: se completa alrededor de la figura
  const uD = { value: 0 }, aroD = new THREE.Mesh(new THREE.RingGeometry(0.80, 0.915, 128, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uD }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float uD;void main(){float a=fract(atan(p.x,-p.y)/6.28318+.5);float s=step(a,uD);gl_FragColor=vec4(vec3(1.7,1.15,.5)*s+vec3(.10,.09,.07)*(1.-s),uD>0.?.85:0.);}' }))
  aroD.rotation.x = -Math.PI / 2; aroD.position.y = 0.004
  escena.add(rayo, lampara, motas, aroD)

  const cuerpo = await Cuerpo.crear(BRONCE)
  escena.add(cuerpo.grupo)

  let d: DatosEntreno = { musculos: ['pecho_medio'], ayudan: [], barra: null, descanso: null, general: true }, firma = '', golpe = 0, brillo = 0
  const obj = { c: new THREE.Vector3(0, 1.1, 0), alto: 1.9, ancho: 0.9, az: 0.3 }, act = { c: obj.c.clone(), alto: 2.6, ancho: 1.2, az: 0.3 }
  const enfocar = () => {
    const ms = d.musculos.length ? d.musculos : (['pecho_medio'] as Musculo[]), b = new THREE.Box3()
    ms.forEach((m) => b.union(cuerpo.caja(m)))
    b.getCenter(obj.c); const s = b.getSize(new THREE.Vector3())
    const vista = MUSCULOS[ms[0]].vista
    if (d.general) { obj.c.set(0, 1.0, 0); obj.alto = 1.95; obj.ancho = 1; obj.az = 0.35 }
    else { obj.alto = Math.max(0.62, s.y * 1.45); obj.ancho = Math.max(0.62, s.x * 1.16); obj.az = vista === 'frente' ? 0.36 : vista === 'espalda' ? Math.PI - 0.36 : 1.05 }
    const k = Math.cos(obj.az) >= 0 ? 1 : -1
    foco.position.set(0.35 * k, 4.1, 1.55 * k); foco.target.position.copy(obj.c); foco.target.updateMatrixWorld()
    foco.angle = Math.min(0.42, Math.atan(Math.max(obj.alto, obj.ancho) * 0.62 / foco.position.distanceTo(obj.c)))
    rayo.position.copy(foco.position); rayo.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), obj.c.clone().sub(foco.position).normalize())
    const r = Math.tan(foco.angle) * 4.4 * 0.95 / 0.85; rayo.scale.set(r, 1, r)
    lampara.position.copy(foco.position); lampara.quaternion.copy(rayo.quaternion)
    c1.position.z = -2.6 * k; c2.position.z = -2.5 * k; relleno.position.z = 2.4 * k
    ctx.r.shadowMap.needsUpdate = true
  }
  const dir = new THREE.Vector3()
  return {
    escena, clima: { exposicion: 1.0, bloom: 0.6, vineta: 0.62, grano: 0.05, fondo: '#05080f' }, recorrido: false, duracion: 1300,
    datos(x) {
      const antes = d.guardadas; d = x as DatosEntreno; if (antes !== undefined && (d.guardadas ?? 0) > antes) { golpe = 1; brillo = d.marca ? 1 : 0 }
      uD.value = d.descanso ?? 0
      const f = JSON.stringify([d.musculos, d.ayudan, d.barra, d.general]); if (f === firma) return; firma = f
      cuerpo.pintar({ ...Object.fromEntries(d.ayudan.map((m) => [m, { color: '#7d6235', luz: 0.06 }])), ...Object.fromEntries(d.musculos.map((m) => [m, { color: '#c08a35', luz: 0.5 }])) })
      cargar(d.barra); enfocar()
    },
    entrar() { act.c.set(0, 1.25, 0); act.alto = 3.2; act.ancho = 2; act.az = obj.az - 0.7 },
    luces(r) { r.shadowMap.needsUpdate = true },
    tick(t, dt, v) {
      (rayo.material as THREE.ShaderMaterial).uniforms.uT.value = t; (motas.material as THREE.ShaderMaterial).uniforms.uT.value = t
      const a = v.k >= 1 && Math.abs(act.alto - obj.alto) > 1 ? 1 : 1 - Math.exp(-dt / 0.26)
      act.c.lerp(obj.c, a); act.alto += (obj.alto - act.alto) * a; act.ancho += (obj.ancho - act.ancho) * a
      let g = (obj.az - act.az) % (Math.PI * 2); if (g > Math.PI) g -= Math.PI * 2; if (g < -Math.PI) g += Math.PI * 2
      act.az += g * a
      const k = cuerpo.tick(dt), vivo = golpe > 0.002
      // Serie guardada: el foco golpea y la barra rebota. Con marca nueva, el polvo se enciende en oro.
      golpe *= Math.exp(-dt / 0.32); brillo *= Math.exp(-dt / 1.3)
      foco.intensity = 105 * (1 + golpe * 0.9 + brillo * 0.7); barra.position.y = 0.225 + Math.abs(Math.sin(golpe * 9)) * golpe * 0.05
      motas.scale.setScalar(1 + brillo * 0.25); relleno.intensity = 1.5 + brillo * 14
      return vivo || brillo > 0.01 || k || Math.abs(g) > 0.002 || Math.abs(obj.alto - act.alto) > 0.002
    },
    toma(o, v) {
      const fov = 26, tan = Math.tan((fov * Math.PI) / 360), dist = Math.max(act.alto / 2 / tan, act.ancho / 2 / tan / v.aspecto) + 0.25
      const az = act.az + v.gx, el = 0.06 - v.gy * 0.5
      dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      o.mira.copy(act.c); o.pos.copy(act.c).addScaledVector(dir, dist); o.pos.y = Math.max(0.12, o.pos.y); o.fov = fov
    },
    etiquetas(v): Etiqueta[] {
      if (d.general) return []
      const lado = Math.cos(act.az + v.gx) >= 0 ? 1 : -1
      const una = (m: Musculo, i: number, sub: string): Etiqueta => { const b = cuerpo.caja(m), c = b.getCenter(new THREE.Vector3()), x = (i % 2 ? -1 : 1) * lado * Math.min(0.32, b.max.x * 0.55); return { id: m, titulo: MUSCULOS[m].nombre, texto: sub, punto: new THREE.Vector3(x, c.y, (lado > 0 ? b.max.z : b.min.z) * 0.85), dx: i % 2 ? -34 : 34, dy: i % 2 ? 30 : -46, tocar: () => ctx.accion('musculo', m) } }
      return [...d.musculos.slice(0, 2).map((m, i) => una(m, i, 'Principal')), ...(v.aspecto > 1.2 ? d.ayudan.slice(0, 2).map((m, i) => una(m, i + 1, 'Ayuda')) : [])]
    },
    tocar(rc) { const m = cuerpo.tocado(rc); if (m) ctx.accion('musculo', m) },
    soltar() { cuerpo.soltar(); escena.remove(cuerpo.grupo); liberar(escena); env.dispose() },
  }
}
