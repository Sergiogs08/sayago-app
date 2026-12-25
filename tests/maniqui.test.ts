import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { FALLOS, conFallo, sitio } from '../src/maniqui/fallos.ts'
import { tieneFallo, VER_FOTO } from '../src/maniqui/indice.ts'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { plantea, recorrido } from '../src/maniqui/escena.ts'
import { resolver } from '../src/maniqui/esqueleto.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { CUBIERTA, IDS_PARTE, PARTES } from '../src/escena/partes.ts'
import { MUSCULOS } from '../src/dominio/tipos.ts'
import { gira, type V } from '../src/maniqui/mates.ts'

describe('demostraciones en 3D', () => {
  it('cada ejercicio de la biblioteca tiene la suya, y no sobra ninguna', () => { expect(Object.keys(DEMOS).sort()).toEqual(EJERCICIOS.map((e) => e.id).sort()) })
  it('cada ejercicio tiene su foto, ligera, y no sobra ninguna', () => { const c = `public/maniqui/foto${VER_FOTO}/`, f = readdirSync(c); expect(f.sort()).toEqual(EJERCICIOS.map((e) => e.id + '.webp').sort()); for (const q of f) { const n = statSync(c + q).size; expect(n, q).toBeGreaterThan(1500); expect(n, q).toBeLessThan(25000) } })
  it('no hay ejercicios repetidos', () => { expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(EJERCICIOS.length); expect(new Set(EJERCICIOS.map((e) => e.nombre)).size).toBe(EJERCICIOS.length) })
})

describe('el cuerpo', () => {
  const b = readFileSync('public/maniqui/atleta14.bin'), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), K = [0, 0.25, 0.5, 0.75, 1]
  it('la malla es válida: índices dentro, pesos completos y las 45 porciones presentes', () => {
    let max = 0; for (const i of c.tri) if (i > max) max = i
    expect(max).toBeLessThan(c.v); expect(c.pos.some((q) => q !== 0)).toBe(true)
    const hay = new Set<number>(); for (let i = 0; i < c.v; i++) hay.add(c.trato[i * 4 + 3]!)
    expect(IDS_PARTE).toHaveLength(45); IDS_PARTE.forEach((q, i) => expect(hay.has(i + 1) || !!CUBIERTA[q], q).toBe(true))
  })
  it('el fallo típico se ve, no rompe la postura y la lista ligera coincide', () => {
    expect(EJERCICIOS.map((e) => e.id).filter(tieneFallo).sort()).toEqual(Object.keys(FALLOS).sort()); expect(Object.keys(FALLOS).length).toBeGreaterThan(150)
    const mal: string[] = []
    for (const [id, f] of Object.entries(FALLOS)) { const d = DEMOS[id]!, x = conFallo(d, f, 1, c); let mueve = 0
      for (const k of K) { const a = resolver(c, d.postura(k)), b = resolver(c, x.postura(k)); for (const h in a.p) { const v = b.p[h]!; if (!v.every(Number.isFinite)) mal.push(`${id} ${h} roto`); mueve = Math.max(mueve, Math.hypot(...v.map((q, i) => q - a.p[h]![i]!) as V)) } if (!sitio(b, f).every(Number.isFinite)) mal.push(`${id} sin sitio`) }
      // medio decímetro como poco: si no, nadie lo vería. Los que fallan en la velocidad se notan en marcha
      if (!f.prisa && f.hueso !== 'cuello' /* la cabeza gira sin mudarse de sitio */ && mueve < 0.5) mal.push(`${id} solo mueve ${mueve.toFixed(2)}`)
      expect(conFallo(d, f, 0, c)).toBe(d); expect(f.bien.length).toBeLessThan(90) }
    expect(mal).toEqual([])
  })
  it('cada músculo de la app tiene al menos una porción', () => { const de = new Set(IDS_PARTE.map((q) => PARTES[q].de)); for (const m of Object.keys(MUSCULOS)) expect(de.has(m as never), m).toBe(true) })
  it('la carga dibuja un camino continuo en todos los ejercicios con movimiento', { timeout: 40000 }, () => {
    const mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) { const cs = recorrido(c, d, false, EJERCICIOS.find((e) => e.id === id)!.equipo === 'barra' ? 10 : 0); if (!!d.quieto !== !cs.length) mal.push(`${id}: ${cs.length} caminos`)
      for (const { x } of cs) { const l = x.slice(1).map((q, i) => Math.hypot(...q.map((v, j) => v - x[i]![j]!) as V)), to = l.reduce((a, b) => a + b, 0); if (!l.every(Number.isFinite) || Math.max(...l) > to * 0.16 + 0.02) mal.push(`${id}: salto de ${Math.max(...l).toFixed(2)} en ${to.toFixed(2)}`) } }
    expect(mal).toEqual([])
  })
  it('ni la piel ni las zapatillas atraviesan el suelo', { timeout: 60000 }, () => {
    const mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) for (const k of [0, 0.5, 1]) { const { r } = plantea(c, d, k, false, 60, 1); let bajo = 9
      for (let i = 0; i < c.v; i += 5) { let y = 0; for (let e = 0; e < 4; e++) { const w = c.peso[i * 8 + 4 + e]! / 255; if (!w) continue; const h = c.huesos[c.peso[i * 8 + e]!]!, q = h.startsWith('pie2') ? h.replace('pie2', 'pie1') : h, j = c.juntas[q]!, g = gira(r.q[q]!, [0, 1, 2].map((x) => (c.pos[i * 4 + x]! * c.escala) / 32767 - j[x]!) as V); y += w * (r.p[q]![1] + g[1]) } bajo = Math.min(bajo, y) }
      if (bajo < -0.1) mal.push(`${id} ${k} baja a ${bajo.toFixed(2)}`) }
    expect(mal).toEqual([])
  })
  it('ningún codo ni rodilla se dobla más de lo que da una persona', { timeout: 40000 }, () => {
    const dobla = (a: V, b: V, d: V) => { const u = a.map((x, i) => x - b[i]!) as V, v = d.map((x, i) => x - b[i]!) as V; return 180 - (Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI }, mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) for (const k of K) { const { r } = plantea(c, d, k, false, 60, 1); for (const l of ['L', 'R']) { const co = dobla(r.p['bra1.' + l]!, r.p['ant1.' + l]!, r.p['mano.' + l]!), ro = dobla(r.p['mus1.' + l]!, r.p['pie1.' + l]!, r.p['pie.' + l]!); if (co > 152) mal.push(`${id} ${k} codo ${co.toFixed(0)}`); if (ro > 155) mal.push(`${id} ${k} rodilla ${ro.toFixed(0)}`) } }
    expect(mal).toEqual([])
  })
  it('la espalda va a lo largo de su respaldo y lo toca', { timeout: 60000 }, () => {
    const mal: string[] = [], libre = new Set(['crunch-maquina', 'lumbar-maquina', 'fondos-maquina']); let vistos = 0
    for (const [id, d] of Object.entries(DEMOS)) { if (libre.has(id)) continue; for (const k of [0, 1]) { const { r, piezas } = plantea(c, d, k, false, 60, 1)
      for (const p of piezas) { if (!/^cojin.*escudo$/.test(p.g?.clave ?? '')) continue; vistos++; const z = gira(p.q, [0, 0, 1]), a = r.T('pelvis', [0, 1, 0]), b = r.T('esp3', [0, 7, 0]), u = b.map((v, i) => v - a[i]!) as V, co = Math.abs(z[0] * u[0] + z[1] * u[1] + z[2] * u[2]) / Math.hypot(...u); if (co < 0.93) mal.push(`${id} ${k}: respaldo a ${Math.round((Math.acos(co) * 180) / Math.PI)} grados de la espalda`)
        const q = [-p.q[0], -p.q[1], -p.q[2], p.q[3]] as typeof p.q; let cerca = 9; for (let i = 0; i < c.v; i += 4) { const s: V = [0, 0, 0]; for (let e = 0; e < 4; e++) { const w = c.peso[i * 8 + 4 + e]! / 255; if (!w) continue; const h = c.huesos[c.peso[i * 8 + e]!]!, j = c.juntas[h]!, g = gira(r.q[h]!, [0, 1, 2].map((x) => (c.pos[i * 4 + x]! * c.escala) / 32767 - j[x]!) as V); for (let x = 0; x < 3; x++) s[x]! += w * (r.p[h]![x]! + g[x]!) } const l = gira(q, s.map((v, x) => v - p.c[x]!) as V); if (Math.abs(l[0]) < 1.2 && Math.abs(l[2]) < p.g!.hi[2] - 0.2) cerca = Math.min(cerca, Math.abs(l[1])) }
        if (cerca > p.g!.hi[1] + 0.15) mal.push(`${id} ${k}: espalda a ${(cerca - p.g!.hi[1]).toFixed(2)} del respaldo`) } } }
    expect(vistos).toBeGreaterThan(20); expect(mal).toEqual([])
  })
  it('en todos los ejercicios las manos llegan a su agarre y los pies no atraviesan el suelo', { timeout: 40000 }, () => {
    const mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) for (const k of K) { const { r } = plantea(c, d, k, false, 60, 1)
      ;(['L', 'R'] as const).forEach((l, i) => { const m = r.manos[i]; if (!m) return; const a = r.T('mano.' + l, c.juntas[(m.cara ? 'palma.' : 'agarre.') + l]!), e = Math.hypot(...a.map((v: number, j: number) => v - m.p[j]!) as V); if (e > 0.12) mal.push(`${id} ${k} mano ${l} a ${e.toFixed(2)}`) })
      for (const l of ['L', 'R']) for (const h of ['pie.', 'dedos.']) { const y = r.T(h + l, c.juntas[h + l]!)[1]; if (y < 0) mal.push(`${id} ${k} ${h}${l} a ${y.toFixed(2)} del suelo`) } }
    expect(mal).toEqual([])
  })
})
