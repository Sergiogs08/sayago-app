import type { Cuerpo, Jefe } from '../jefes.ts'
import { aro, az, caja, cil, en, junta, M, malla, mano, mat, placa, plato, roca, rueda, T } from './plato.ts'

/* Ocho jefes hechos por código, sin modelos descargados. Cada uno es un cuerpo con su núcleo de brasa y tantas placas como semanas tiene el mesociclo. */
interface Molde { cuerpo: T.Group; /** dónde va cada placa y con qué forma */ placa: (i: number, n: number) => T.Object3D; vive?: (t: number, libre: number) => void; /** altura del núcleo */ y: number; radio: number }
const PI = Math.PI
/** Reparte n sitios alrededor del frente, en dos filas si son muchos */
const reparte = (i: number, n: number, abre: number, alto: number): [a: number, y: number] => { const filas = n > 4 ? 2 : 1, por = Math.ceil(n / filas), f = Math.floor(i / por), k = i % por, m = f === filas - 1 ? n - por * (filas - 1) : por; return [m > 1 ? -abre / 2 + (abre * k) / (m - 1) : 0, filas > 1 ? alto / 2 - alto * f : 0] }
const ojos = (color: string, x: number, y: number, z: number, w = 0.15) => { const m = M.luz(color, 5); return junta(caja(w, 0.035, 0.03, m, -x, y, z, 0, 0, -0.18), caja(w, 0.035, 0.03, m, x, y, z, 0, 0, 0.18)) }
const MOLDES: Record<Cuerpo, (c: string) => Molde> = {
  lastre: (c) => {
    const h = M.hierro(), o = mat('#2a2e34', 0.7, 0.7), g = junta(caja(1.05, 0.52, 0.8, h, 0, 0.3, 0, 0, 0.2), caja(0.9, 0.5, 0.72, o, 0.06, 0.84, 0, 0, -0.15, 0.04), caja(0.7, 0.42, 0.6, h, -0.03, 1.72, 0, 0, 0.1, -0.05), ojos(c, 0.16, 1.74, 0.32))
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(aro(0.11, 0.033, M.acero(), 7, s * (0.66 + Math.sin(i * 0.9) * 0.05), 1.55 - i * 0.17, 0.12, 0, (i % 2) * PI / 2, 0))
    for (const s of [-1, 1]) g.add(cil(0.24, 0.24, 0.16, o, 20, s * 0.72, 0.42, 0.14, PI / 2, 0, 0))
    return { cuerpo: g, y: 1.24, radio: 0.3, placa: (i, n) => { const [a, y] = reparte(i, n, 1.9, 0.44); return en(caja(0.44, 0.4, 0.13, mat('#565d67', 0.45, 0.9)), Math.sin(a) * 0.56, 1.24 + y, Math.cos(a) * 0.56, a) } }
  },
  cantera: (c) => {
    const p = () => M.piedra('#6f6a62'), g = junta(roca(0.62, 1, 0.12, 3, p(), 0, 1.06, 0), roca(0.27, 1, 0.12, 8, p(), 0.02, 1.88, 0.06), roca(0.27, 1, 0.16, 5, p(), -0.86, 1.18, 0.05), roca(0.27, 1, 0.16, 6, p(), 0.86, 1.18, 0.05), roca(0.33, 1, 0.14, 7, p(), -0.96, 0.6, 0.2), roca(0.33, 1, 0.14, 9, p(), 0.96, 0.6, 0.2), roca(0.3, 1, 0.14, 11, p(), -0.32, 0.26, 0), roca(0.3, 1, 0.14, 12, p(), 0.32, 0.26, 0), ojos(c, 0.1, 1.9, 0.3, 0.1))
    return { cuerpo: g, y: 1.1, radio: 0.34, placa: (i, n) => { const [a, y] = reparte(i, n, 2, 0.5), q = roca(0.29, 1, 0.16, 20 + i, M.piedra('#a39a8a')); q.scale.set(1, 0.95, 0.5); return en(junta(q), Math.sin(a) * 0.66, 1.12 + y, Math.cos(a) * 0.62, a) } }
  },
  oxido: (c) => {
    const x = mat('#7c4426', 0.82, 0.55), h = mat('#3a2a22', 0.7, 0.7), a = rueda(0.74, 16, 0.24, x, 0, 1.12, -0.12), b = rueda(0.34, 9, 0.2, h, -0.86, 1.62, -0.06), d = rueda(0.42, 11, 0.2, h, 0.88, 0.68, -0.06), g = junta(a, b, d, cil(0.1, 0.16, 0.5, h, 8, 0, 0.24, -0.12), caja(1.1, 0.12, 0.6, h, 0, 0.06, 0), cil(0.05, 0.05, 1.1, M.acero(), 10, -0.62, 0.7, 0.1, 0, 0, 0.35), ojos(c, 0.15, 1.72, 0.12, 0.13), caja(0.52, 0.2, 0.3, h, 0, 1.76, -0.06))
    return { cuerpo: g, y: 1.12, radio: 0.24, vive: (t, k) => { const q = t * (0.1 + 0.5 * k); a.rotation.z = q; b.rotation.z = -q * 1.8; d.rotation.z = -q * 1.45 }, placa: (i, n) => { const an = (PI * 2) / n - 0.1, s = new T.Shape(); s.absarc(0, 0, 0.62, 0, an, false); s.absarc(0, 0, 0.32, an, 0, true); const e = new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 10 }); return malla(e, mat('#a35a2c', 0.62, 0.7), [0, 1.12, 0.08, 0, 0, (i * PI * 2) / n + PI / 2]) } }
  },
  pendulo: (c) => {
    const h = M.hierro(), brazo = new T.Group(); brazo.position.set(0, 2.2, 0); brazo.add(cil(0.028, 0.028, 1.1, M.acero(), 8, 0, -0.52, 0), malla(new T.SphereGeometry(0.4, 28, 20), mat('#8a6a38', 0.35, 1), [0, -1.2, 0]), ojos(c, 0.13, -1.1, 0.38, 0.12))
    const g = junta(brazo, caja(1.9, 0.12, 0.2, h, 0, 2.24, 0), cil(0.045, 0.06, 2.3, h, 8, -0.9, 1.1, 0.3, -0.14, 0, 0.06), cil(0.045, 0.06, 2.3, h, 8, 0.9, 1.1, 0.3, -0.14, 0, -0.06), cil(0.045, 0.06, 2.3, h, 8, -0.9, 1.1, -0.3, 0.14, 0, 0.06), cil(0.045, 0.06, 2.3, h, 8, 0.9, 1.1, -0.3, 0.14, 0, -0.06), caja(2.1, 0.08, 0.9, h, 0, 0.04, 0))
    const ps = new T.Group(); brazo.add(ps)
    return { cuerpo: g, y: 1, radio: 0.2, vive: (t, k) => { brazo.rotation.z = Math.sin(t * 1.5) * 0.42 * (1 - k) }, placa: (i, n) => { const a = -1.3 + (2.6 * i) / Math.max(1, n - 1), q = malla(new T.SphereGeometry(0.47, 8, 10, -0.26, 0.5, 0.75, 1.5), mat('#c9a05a', 0.3, 1, { side: 2 })), o = new T.Group(); q.rotation.y = PI / 2; o.add(q); o.rotation.y = a; o.position.set(0, -1.2, 0); o.userData.cuelga = ps; return o } }
  },
  escarcha: (c) => {
    const hielo = (k = 1) => mat('#6fb0dc', 0.1, 0.1, { emissive: '#14507f', emissiveIntensity: 0.3 * k, transparent: true, opacity: 0.86, flatShading: true }), q = (r: number, h: number, x: number, z: number, rz: number, rx = 0) => malla(new T.ConeGeometry(r, h, 5), hielo(), [x, h / 2 - 0.05, z, rx, x * 3, rz]), g = junta(q(0.42, 2.05, 0, 0, 0), q(0.26, 1.4, -0.46, 0.02, 0.32), q(0.26, 1.5, 0.48, -0.02, -0.3), q(0.2, 0.9, -0.76, 0.16, 0.6), q(0.2, 0.95, 0.78, 0.14, -0.58), q(0.2, 0.8, 0.18, 0.4, -0.1, 0.35), ojos('#dff3ff', 0.09, 1.42, 0.2, 0.1)); void c
    return { cuerpo: g, y: 0.86, radio: 0.24, placa: (i, n) => { const a = -1.25 + (2.5 * i) / Math.max(1, n - 1), o = malla(new T.OctahedronGeometry(0.3, 0), hielo(1.6), [Math.sin(a) * 0.66, 0.86 + (i % 2 ? 0.2 : -0.12), Math.cos(a) * 0.62, 0, a, 0]); o.scale.set(0.8, 1.35, 0.42); return o } }
  },
  yunque: (c) => {
    const h = mat('#474c55', 0.42, 0.95), g = junta(placa([[-1.05, 1.56], [-0.62, 1.2], [-0.36, 1.12], [-0.3, 0.66], [-0.62, 0.36], [-0.62, 0.1], [0.62, 0.1], [0.62, 0.36], [0.3, 0.66], [0.36, 1.12], [0.74, 1.24], [0.74, 1.62], [-1.05, 1.62]], 0.6, h, 0.05), caja(1.5, 0.14, 0.9, M.madera('#4a3423'), 0, 0.03, 0), ojos(c, 0.17, 1.42, 0.36, 0.16))
    return { cuerpo: g, y: 0.86, radio: 0.22, placa: (i, n) => { const s = i % 2 ? 1 : -1, f = Math.floor(i / 2), filas = Math.ceil(n / 2); return caja(0.36, 0.86 / filas, 0.12, mat('#707884', 0.35, 1), s * 0.27, 1.02 - (0.86 / filas + 0.04) * f, 0.42, 0, s * 0.1, 0) } }
  },
  ceniza: (c) => {
    const n0 = () => mat('#191512', 0.95, 0.1), g = junta(cil(0.09, 0.13, 1.9, n0(), 7, 0, 1.05, -0.32), roca(0.24, 1, 0.12, 4, n0(), 0, 1.98, -0.02), ojos(c, 0.09, 2, 0.21, 0.1), roca(0.42, 1, 0.1, 14, n0(), 0, 0.2, -0.1))
    for (let i = 0; i < 5; i++) g.add(aro(0.5 - Math.abs(i - 2) * 0.05, 0.045, n0(), 4.4, 0, 0.72 + i * 0.22, 0, PI / 2, 0, -PI / 2 - 2.2 + PI))
    return { cuerpo: g, y: 1.12, radio: 0.3, placa: (i, n) => { const [a, y] = reparte(i, n, 2, 0.46), q = placa([[-0.2, 0.22], [0.2, 0.22], [0.24, -0.06], [0, -0.3], [-0.24, -0.06]], 0.06, mat('#3d332d', 0.7, 0.3), 0.02); q.rotation.x = -0.12; return en(junta(q), Math.sin(a) * 0.62, 1.16 + y, Math.cos(a) * 0.62, a) } }
  },
  espejo: (c) => {
    const s = () => mat('#cfd6de', 0.06, 1, { flatShading: true }), g = junta(roca(0.21, 1, 0.03, 2, s(), 0, 1.96, 0), malla(new T.CylinderGeometry(0.44, 0.26, 0.86, 7), s(), [0, 1.28, 0]), malla(new T.CylinderGeometry(0.27, 0.24, 0.26, 7), s(), [0, 0.8, 0]), ojos(c, 0.075, 1.98, 0.19, 0.08)); for (const q of [-1, 1]) g.add(malla(new T.CapsuleGeometry(0.105, 0.62, 2, 6), s(), [q * 0.58, 1.2, 0, 0, 0, q * 0.2]), malla(new T.CapsuleGeometry(0.14, 0.62, 2, 6), s(), [q * 0.18, 0.4, 0, 0, 0, q * 0.06]))
    return { cuerpo: g, y: 1.36, radio: 0.2, placa: (i, n) => { const [a, y] = reparte(i, n, 1.9, 0.46), r = az(i + 40), q = placa([[-0.2 - r() * 0.06, 0.24], [0.16 + r() * 0.08, 0.28], [0.25, -0.12], [0.02, -0.3 - r() * 0.05], [-0.26, -0.1]], 0.02, mat('#eef2f6', 0.03, 1), 0.012); return en(junta(q), Math.sin(a) * 0.68, 1.26 + y, Math.cos(a) * 0.68, a) } }
  },
}
export interface EscenaJefe { suelta: () => void; golpe: () => void }
export function escenaJefe(lz: HTMLCanvasElement, j: Jefe, op: { alTocar?: (i: number) => void; /** placas que se rompen delante de la persona */ nuevas?: number[] } = {}): EscenaJefe {
  const p = plato(lz, { sombra: true, luzAmbiente: 0.42 }), { escena, camara } = p, m = MOLDES[j.tipo.id](j.tipo.color), todo = new T.Group(), vencido = j.fase === 3
  escena.fog = new T.Fog('#090a0c', 6, 13); escena.add(todo); todo.add(m.cuerpo)
  const cuentan = j.placas.filter((q) => q.estado !== 'neutra'), n = Math.max(1, cuentan.length), suelo = malla(new T.CircleGeometry(4.4, 48), mat('#121417', 0.62, 0.25), [0, 0, 0, -PI / 2, 0, 0]); suelo.castShadow = false; escena.add(suelo)
  const nuc = roca(m.radio, 1, 0.1, 31, mat('#2a0d04', 0.9, 0, { emissive: j.tipo.color, emissiveIntensity: 0.4 }), 0, m.y, 0.12), nm = nuc.material as T.MeshStandardMaterial, brasa = new T.PointLight(j.tipo.color, 0, 5, 1.6); brasa.position.set(0, m.y, 0.9); todo.add(nuc, brasa)
  const luz = new T.SpotLight('#fff2e0', 60, 14, 0.6, 0.6, 1.8); luz.position.set(-2.6, 4.6, 3.6); luz.target.position.set(0, 1, 0); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -0.0008; escena.add(luz, luz.target); const contra = new T.DirectionalLight(j.tipo.color, 1.7); contra.position.set(2.4, 2.2, -3); escena.add(contra)
  const cae: { o: T.Mesh; v: T.Vector3; g: T.Vector3; t: number }[] = []
  /** Lo que queda de una placa rota: esquirlas en el suelo, delante y a los lados */
  const esquirlas = (i: number, base: T.Material, desde?: T.Vector3) => { const r = az(i * 13 + 5); for (let k = 0; k < 5; k++) { const a = (i / n) * 3.6 - 1.8 + (r() - 0.5) * 0.5, d = 1.15 + r() * 0.7, o = roca(0.05 + r() * 0.08, 0, 0.3, i * 9 + k, base.clone(), Math.sin(a) * d, 0.05, Math.cos(a) * d, r() * 3, r() * 3); escena.add(o); if (desde && !p.quieto) { cae.push({ o, v: new T.Vector3((r() - 0.5) * 3 + Math.sin(a) * 1.6, 2 + r() * 2.2, 1.4 + r() * 1.8), g: o.position.clone(), t: 0 }); o.position.copy(desde) } } }
  const material = (o: T.Object3D) => { let q: T.Material | null = null; o.traverse((z) => { if (!q && (z as T.Mesh).isMesh) q = (z as T.Mesh).material as T.Material }); return q! }
  const rompe: { o: T.Object3D; i: number }[] = []
  cuentan.forEach((q, i) => {
    const o = m.placa(i, n), idx = j.placas.indexOf(q); o.userData.toca = true; o.userData.i = idx; const nueva = op.nuevas?.includes(idx) && !p.quieto
    if (q.estado === 'rota' && !nueva) { esquirlas(i, material(o)); return }
    if (q.estado === 'ahora' && q.v > 0) o.traverse((z) => { const mm = (z as T.Mesh).material as T.MeshStandardMaterial | undefined; if (mm?.emissive) { mm.emissive.set(j.tipo.color); mm.emissiveIntensity = 0.12 + 0.4 * q.v } }) // la que se está rompiendo se calienta
    ;(o.userData.cuelga as T.Object3D | undefined ?? todo).add(o); if (nueva) rompe.push({ o, i })
  })
  const calor = vencido ? 0.12 : 0.35 + 2.4 * (j.rotas / n), libre = j.rotas / n
  nm.emissiveIntensity = calor; brasa.intensity = vencido ? 0.3 : 0.8 + 4 * libre
  if (vencido) { todo.rotation.z = j.tipo.id === 'pendulo' ? 0 : 0.05; m.cuerpo.traverse((z) => { const q = (z as T.Mesh).material as T.MeshStandardMaterial | undefined; if (q?.emissiveIntensity && q.emissiveIntensity > 2) q.emissiveIntensity = 0 }) } // ojos apagados
  const giro = mano(p, { de: -0.32 }); p.alMedir((w, h) => { const a = w / h; camara.fov = 32; camara.position.set(0, 1.45, a < 1 ? 4.3 / Math.max(0.72, a) : 4.6); camara.lookAt(0, 0.92, 0) })
  let sacude = 0; const golpe = () => { if (p.quieto) return; sacude = 1; p.pide() }
  p.toca((o) => { golpe(); op.alTocar?.(o.userData.i as number) })
  let reloj = 0; p.anima((t, dt) => {
    todo.rotation.y = giro.giro; if (p.quieto) return false;
    m.vive?.(t, vencido ? 1 : libre); if (!vencido) { todo.position.y = Math.sin(t * 1.1) * 0.018; nm.emissiveIntensity = calor * (0.86 + 0.14 * Math.sin(t * 2.3)) }
    if (rompe.length && (reloj += dt) > 0.9) { reloj = 0.45; const { o, i } = rompe.shift()!, d = new T.Vector3(); o.getWorldPosition(d); if (d.lengthSq() < 0.01) d.set(0, m.y, 0.7); esquirlas(i, material(o), d); o.removeFromParent(); sacude = 1.6 }
    for (let i = cae.length - 1; i >= 0; i--) { const q = cae[i]!; q.t += dt; q.v.y -= 9 * dt; q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += dt * 7; if (q.o.position.y < 0.05) { q.o.position.y = 0.05; q.v.multiplyScalar(0.4); q.v.y = Math.abs(q.v.y); if (q.t > 1.3) cae.splice(i, 1) } }
    if (sacude > 0.01) { sacude *= Math.exp(-dt * 6); camara.position.x = Math.sin(t * 70) * 0.05 * sacude } else camara.position.x = 0
    return true
  })
  return { suelta: p.suelta, golpe }
}
