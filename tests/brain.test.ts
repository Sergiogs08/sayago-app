import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Alimentos, type Ejercicios, type Expediente } from '../src/dominio/analisis.ts'
import { redactar } from '../src/dominio/decisiones.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { informe } from '../src/dominio/informe.ts'
import { DECISION } from '../src/dominio/notas.ts'

const REF = '2026-12-23', D = datosDemo(REF), mapa = (c: string) => new Map(D.registros.filter((r) => r.clase === c).map((r) => [r.id, { ...(r.datos as object), id: r.id }])), EJ = mapa('ejercicio') as unknown as Ejercicios, AL = mapa('alimento') as unknown as Alimentos
const XS = Array.from({ length: 12 }, (_, i) => 'a' + String(i + 1).padStart(2, '0')).map((id) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!), de = (x: Expediente) => informe(x, EJ, AL, REF)
/** Las cargas de las tres últimas semanas, un tanto por ciento más bajas */
const baja = (x: Expediente, k: number): Expediente => ({ ...x, sesiones: x.sesiones.map((s) => s.fecha > sumar(REF, -21) ? { ...s, series: JSON.parse(JSON.stringify(s.series), (c, v) => c === 'kg' && typeof v === 'number' ? v * k : v) } : s) }) as Expediente

test('toda propuesta trae los seis puntos y una fecha que está por llegar', () => {
  const ps = XS.flatMap((x) => de(x).propuestas); expect(ps.length).toBeGreaterThan(8)
  for (const p of ps) { expect(p.titulo && p.porque.length && p.limite && p.minima && p.vuelve.que).toBeTruthy(); expect(p.vuelve.fecha).toBe(sumar(REF, p.vuelve.dias)); if (p.area !== 'mantener') expect(p.otras.length).toBeGreaterThan(0) }
})
test('nunca dice a la vez que mantenga y que cambie, ni mantener si el rendimiento cae', () => {
  for (const x of [...XS, ...XS.map((q) => baja(q, 0.88))]) { const f = de(x), m = f.propuestas.some((p) => p.area === 'mantener'); if (m) expect(f.propuestas).toHaveLength(1); if (f.senales.some((s) => s.id === 'caida')) expect(m).toBe(false) }
  const f = de(baja(XS[6]!, 0.88)); expect(f.senales.some((s) => s.id === 'caida')).toBe(true); expect(f.propuestas.some((p) => p.id === 'caida' || p.id === 'recuperar')).toBe(true)
})
test('con un ajuste en marcha, lo primero que ofrece es esperar', () => {
  const quien = XS.find((x) => de(x).propuestas.some((p) => p.id === 'estanca' || p.id === 'kcal' || p.id === 'volumen'))!, texto = redactar({ semana: '2026-12-14', fecha: '2026-12-30', accion: 'Ajustar entrenamiento', motivo: 'Una serie más de espalda', planes: 'rutina v2', resultado: '' })
  const f = de({ ...quien, notas: [{ id: DECISION + 'x', texto, at: '2026-12-20T09:00:00Z' }] }), p = f.propuestas.find((q) => ['estanca', 'kcal', 'volumen'].includes(q.id))!
  expect(p.otras[0]).toBe('Esperar al 30 dic antes de tocar nada'); expect(p.limite).toMatch(/^Ya hay un cambio en marcha/)
})
