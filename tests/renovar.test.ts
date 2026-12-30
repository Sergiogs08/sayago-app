import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { conBloque, finBloque } from '../src/dominio/bloque.ts'
import { diaSemana } from '../src/dominio/fechas.ts'
import { borradorDe, porRenovar } from '../src/dominio/renovar.ts'
import type { Rutina } from '../src/dominio/tipos.ts'

const REF = '2026-12-23', D = datosDemo(REF), base = expediente('a07', D.registros.filter((r) => r.atletaId === 'a07'), REF)!
const con = (r: Rutina, hasta?: string): Expediente => { const { hasta: _, ...p } = base.rutina!; return { ...base, planes: [], siguiente: null, dieta: null, rutina: { ...p, contenido: r, aprobado: '2026-11-02T09:00:00Z', ...(hasta && { hasta }) } } }
const suelta: Rutina = (({ bloque: _, ...r }) => r)(base.rutina!.contenido)
test('un bloque sigue el lunes de después, dura lo mismo y el original no cambia', () => {
  const r = conBloque(suelta, 4, '2026-11-30', false), x = con(r), antes = JSON.stringify(x.rutina), [p] = porRenovar([x], REF); expect(finBloque(r)).toBe('2026-12-27')
  expect([p!.fin, p!.desde, p!.hasta]).toEqual(['2026-12-27', '2026-12-28', '2027-01-24']); const b = borradorDe(p!, 'x'); expect(b.estado).toBe('borrador'); expect(b.motivo).toBe(''); expect((b.contenido as Rutina).bloque!.inicio).toBe('2026-12-28'); expect(finBloque(b.contenido as Rutina)).toBe(b.hasta)
  ;(b.contenido as Rutina).dias[0]!.nombre = 'Otro'; expect(JSON.stringify(x.rutina)).toBe(antes)
})
test('uno cortado a media semana espera al lunes, y lo ya vencido no nace en el pasado', () => {
  for (const [r, h] of [[conBloque(suelta, 4, '2026-12-07', false), '2026-12-24'], [conBloque(suelta, 4, '2026-10-05', false), undefined]] as const) { const p = porRenovar([con(r, h)], REF)[0]!; expect(diaSemana(p.desde)).toBe(1); expect(p.desde > REF || p.desde === '2026-12-28').toBe(true) }
  const s = porRenovar([con(suelta, '2026-12-20')], REF)[0]!; expect(s.desde).toBe(REF)
})
test('no se propone lo que tiene margen, ni lo que ya tiene borrador o siguiente', () => {
  expect(porRenovar([con(suelta)], REF)).toEqual([]); expect(porRenovar([con(suelta, '2027-02-20')], REF)).toEqual([])
  const x = con(suelta, '2026-12-28'); expect(porRenovar([x], REF)).toHaveLength(1); expect(porRenovar([{ ...x, planes: [{ ...x.rutina!, id: 'b', estado: 'borrador' }] }], REF)).toEqual([]); expect(porRenovar([{ ...x, siguiente: x.rutina }], REF)).toEqual([])
})
