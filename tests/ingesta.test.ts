import { describe, expect, it } from 'vitest'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { comidaYCuerpo, vistazo } from '../src/dominio/ingesta.ts'
import type { Registro } from '../src/dominio/tipos.ts'

const al = new Map(ALIMENTOS.map((a) => [a.id, a])), A = 'atleta-1', H = '2026-03-18', T = '2026-01-01T10:00:00Z'
const reg = (clase: string, id: string, datos: unknown) => ({ clase, id, atletaId: A, datos, at: 1, autor: 'x' }) as Registro
const ficha = reg('atleta', A, { nombre: 'Prueba', nivel: 'intermedio', fase: 'definición', objetivo: '', alta: '2026-01-01', ritmo: [-1, 0], volumen: {}, activo: true })
const dieta = reg('plan', 'd1', { tipo: 'dieta', estado: 'activo', version: 1, motivo: 'x', basadoEn: null, creado: T, aprobado: T, contenido: { nombre: 'F', modo: 'flexible', dias: [{ id: 'e', nombre: 'Todos', cuando: 'siempre', meta: { kcal: 2000, p: 150, h: 200, g: 66 }, comidas: [] }] } })
const dia = (f: string, kcal: number | null, p = 150, mas: object = {}) => reg('dia', `${A}:${f}`, { fecha: f, comidas: {}, m: {}, extras: kcal === null ? {} : { a: { id: 'a', nombre: 'x', kcal, p, h: 0, g: 0 } }, ...mas })
const ver = (rs: Registro[]) => vistazo(expediente(A, [ficha, dieta, ...rs], H)!, al, H), semana = (kcal: number, p = 150, n = 7) => Array.from({ length: n }, (_, i) => dia(sumar(H, -1 - i), kcal, p))

describe('vistazo del preparador', () => {
  it('un día sin apuntar es un hueco, no cero calorías', () => { const v = ver(semana(2000, 150, 5)); expect(v.con).toBe(5); expect(v.media).toBe(2000); expect(v.dias.filter((d) => d.kcal === null)).toHaveLength(2); expect(v.aviso).toBe('En su objetivo') })
  it('hoy no cuenta: aún no ha terminado', () => expect(ver([...semana(2000), dia(H, 300)]).media).toBe(2000))
  it('avisa por orden de urgencia', () => {
    expect(ver([]).aviso).toBe('No ha apuntado nada en un mes'); expect(ver([dia(sumar(H, -5), 2000)]).aviso).toBe('Lleva 4 días sin apuntar')
    expect(ver(semana(2000, 90)).aviso).toBe('Se queda en el 60 % de la proteína'); expect(ver(semana(2500)).aviso).toBe('Come un 25 % más de lo previsto'); expect(ver(semana(1500)).aviso).toBe('Come un 25 % menos de lo previsto')
    expect(ver(semana(2000, 150, 3)).aviso).toBe('Solo 3 de 7 días apuntados'); expect(vistazo(expediente(A, [ficha], H)!, al, H).aviso).toBe('Sin dieta todavía')
  })
  it('un objetivo de un día suelto se compara con ese día', () => { const f = sumar(H, -2); const v = ver([...semana(2000).filter((r) => !r.id.endsWith(f)), dia(f, 3000), reg('excepcion', 'e1', { fecha: f, meta: { kcal: 3000, p: 150, h: 400, g: 70 }, motivo: 'Recarga', creada: T })]); expect(v.dias.find((d) => d.f === f)).toEqual({ f, kcal: 3000, meta: 3000 }); expect(v.aviso).toBe('En su objetivo') })
})
describe('comida y cuerpo', () => {
  it('una semana con menos de tres días apuntados no da media, y sin datos no hay fila', () => {
    const x = expediente(A, [ficha, dieta, dia('2026-03-02', 2000, 150, { peso: 80 }), dia('2026-03-03', 2200, 150, { peso: 81 }), dia('2026-03-04', 2400), dia('2026-03-09', 9000, 150, { peso: 80 }), dia('2026-03-10', null, 0, { peso: 79 }), dia('2026-02-23', 1800), dia('2026-02-24', 1800), dia('2026-02-25', 1800)], H)!
    const t = comidaYCuerpo(x, al, H), k = t.semanas.indexOf('2026-03-02'), f = (id: string) => t.filas.find((q) => q.id === id)
    expect(f('kcal')!.v[k]).toBe(2200); expect(f('kcal')!.v[k + 1]).toBeNull(); expect(t.apuntados[k + 1]).toBe(1); expect(f('peso')!.v.slice(k, k + 2)).toEqual([80.5, 79.5]); expect(f('pasos')).toBeUndefined(); expect(f('kilos')).toBeUndefined()
  })
})
