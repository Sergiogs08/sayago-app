import { describe, expect, test } from 'vitest'
import { avisos, expediente, revisionPendiente } from '../src/dominio/analisis.ts'
import { INICIAL } from '../src/dominio/inicial.ts'
import { pendientes } from '../src/dominio/pendientes.ts'
import type { Atleta, Inicial, Registro } from '../src/dominio/tipos.ts'
import { fichaCon } from '../src/equipo/ficha-con.ts'
import { validar } from '../src/dominio/validar.ts'

const F: Atleta = { nombre: 'Nora Inventada', nivel: 'principiante', fase: 'aprendizaje', objetivo: '', alta: '2026-11-01', ritmo: [-0.3, 0.3], volumen: {}, activo: true }
const I: Inicial = { meta: 'Ganar fuerza', experiencia: 'de1a3', dias: [1, 3, 5], minutos: 75, lugar: 'casa', material: 'Mancuernas', lesiones: 'Hombro derecho', alergias: 'Lactosa', comidas: 4, horario: 'mediodía', alturaCm: 168, nacimiento: 1990, enviada: '2026-12-20T10:00:00.000Z' }
const reg = (clase: string, id: string, datos: object) => ({ clase, id, atletaId: 'n', datos, at: 1, autor: 'n' }) as unknown as Registro
const exp = (...rs: Registro[]) => expediente('n', [reg('atleta', 'n', F), ...rs])!
const plan = (aprobado: string) => reg('plan', 'p', { tipo: 'rutina', estado: 'activo', version: 1, motivo: 'x', creado: aprobado, aprobado, basadoEn: null, contenido: { nombre: 'R', dias: [] } })

describe('un cliente nuevo', () => {
  test('sin plan no se le pide revisión ni se le echa en cara', () => { const x = exp(); expect(revisionPendiente(x, '2026-12-24')).toBeNull(); expect(avisos(x, new Map(), '2026-12-24').map((a) => a.clave)).toEqual(['sin-plan']) })
  test('la primera revisión es la de la semana en que empieza', () => { const x = exp(plan('2026-12-16T09:00:00.000Z')); expect(revisionPendiente(x, '2026-12-17')).toBeNull(); expect(revisionPendiente(x, '2026-12-20')).toBe('2026-12-14'); expect(revisionPendiente(x, '2026-12-22')).toBe('2026-12-14') })
  test('al enviar el cuestionario le llega al preparador, y a medias no', () => {
    const p = (x = exp()) => pendientes([x], () => [], 'c', new Date('2026-12-24T10:00:00Z')).filter((q) => q.clase === 'cuestionario'), { enviada: _, ...medias } = I
    expect(p(exp(reg('inicial', 'i', medias)))).toEqual([]); expect(p(exp(reg('inicial', 'i', I)))[0]).toMatchObject({ detalle: '«Ganar fuerza»', ir: '/equipo/n/alta' })
    expect(p(exp(reg('inicial', 'i', I), reg('aplazada', 'a', { clave: 'inicial:' + I.enviada, hasta: '9999-12-31' })))).toEqual([])
  })
  test('las respuestas pasan a la ficha sin pisar lo que escribió el preparador', () => {
    expect(fichaCon(F, I)).toMatchObject({ objetivo: 'Ganar fuerza', limitaciones: 'Hombro derecho', alturaCm: 168, nacimiento: 1990, nivel: 'intermedio' })
    expect(fichaCon({ ...F, objetivo: 'Mío', limitaciones: 'Rodilla', alturaCm: 170, nivel: 'avanzado' }, I)).toMatchObject({ objetivo: 'Mío', limitaciones: 'Rodilla', alturaCm: 170, nivel: 'avanzado' })
    expect(validar('atleta', fichaCon(F, I))).toBeTruthy()
  })
  test('se leen en una línea cada una, solo las contestadas', () => { const m = new Map(INICIAL(I)); expect(m.get('Días')).toBe('lunes, miércoles, viernes. 1 h 15 cada uno'); expect(m.get('Comidas')).toBe('4 al día. Entrena a mediodía'); expect(m.has('Salud')).toBe(false) })
  test('la validación quita lo que sobra y rechaza lo imposible', () => { expect(validar('inicial', { ...I, truco: 1 })).toEqual(I); expect(() => validar('inicial', { dias: [9] })).toThrow() })
})

test('un bloque aprobado con antelación no quita el que está haciendo', () => {
  const p = (id: string, estado: string, inicio: string, aprobado: string) => reg('plan', id, { tipo: 'rutina', estado, version: 1, motivo: 'x', creado: aprobado, aprobado, basadoEn: null, contenido: { nombre: id, dias: [], bloque: { inicio, semanas: [{}, {}] } } })
  const rs = [reg('atleta', 'n', F), p('uno', 'anterior', '2026-12-14', '2026-12-10T10:00:00.000Z'), p('dos', 'activo', '2026-12-28', '2026-12-23T10:00:00.000Z')]
  const de = (f: string) => { const x = expediente('n', rs, f)!; return [x.rutina?.id, x.siguiente?.id] }
  expect(de('2026-12-24')).toEqual(['uno', 'dos']); expect(de('2026-12-27')).toEqual(['uno', 'dos']); expect(de('2026-12-28')).toEqual(['dos', undefined])
  expect(expediente('n', [rs[0]!, rs[2]!], '2026-12-24')!.rutina?.id).toBe('dos') // sin nada anterior, puede verlo ya
})
