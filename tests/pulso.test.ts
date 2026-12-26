import { expect, test } from 'vitest'
import type { Ejercicio, Sesion } from '../src/dominio/tipos.ts'
import { carrera, cerradas, comparar, ghost, historial, resumen, revision } from '../src/progreso/motor.ts'

const ej: Ejercicio = { id:'b', equipo:'barra', nombre:'Banca', primarios:['pecho_medio'], secundarios:[], salto:2.5, preparacion:'', claves:[], error:'' }
const fecha = '2026-03-30'
function dia(id: string, reps=8, kg=100, rir: number|null=1): Sesion & { id:string } {
  return { id, fecha:id, inicio:1, fin:2, nombre:'', diaId:'', planId:id < fecha ? 'a':'b', previstas:1, m:{},
    series:{ s:{ id, ejercicioId:'b', itemId:'', orden:1, at:1, reps, kg, rir } } }
}
const a = dia('2026-03-23')
const b = dia(fecha,9)
const datos = (...ss: ReturnType<typeof dia>[]) => historial(cerradas(ss,fecha),ej,{dias:[]})

test('filtra abiertas, futuras, duplicadas y series borradas',()=>{
  const s = dia('2026-03-22')
  s.series.s.borrada = true
  expect(cerradas([s,a,a,{...b,fin:null},dia('2026-03-31')],fecha)).toHaveLength(1)
})
test('racha en cambio de hora, semana en curso y huecos',()=>{
  const ss = cerradas([a,b],fecha)
  expect(carrera(ss,'2026-04-06')).toMatchObject({racha:2,xp:600})
  const c = carrera(ss,'2026-04-13')
  expect(c.racha).toBe(0)
  expect(c.hitos[3][1]).toBe(2)
})
test('primera sesión y empates no son récords',()=>{
  expect(datos(a,dia(fecha)).records).toBe(0)
  expect(datos(a,b).records).toBe(1)
  expect(datos(a,b).rango).toBe(1)
})
test('Ghost usa la misma carga y distingue el RIR ausente',()=>{
  expect(ghost(datos(a,dia(fecha,8,105)).filas,false)).toBeUndefined()
  expect(ghost(datos(a,dia(fecha,8,100,2)).filas,false)?.supera).toBe(true)
  expect(ghost(datos(a,dia(fecha,8,100,null)).filas,false)?.supera).toBe(false)
})
test('Ghost histórico y última sesión pueden dar distinto resultado',()=>{
  const {filas}=datos(dia('2026-03-20',10),a,b)
  expect(ghost(filas,true)?.delta).toBe(-1)
  expect(ghost(filas,false)?.delta).toBe(1)
})
test('dos planes y dos ventanas sin doble conteo',()=>{
  for (const modo of [true,false]) expect(comparar(datos(a,b).filas,modo,1,fecha).map(v=>v?.series)).toEqual([1,1])
})
test('caída sostenida y umbral del preparador',()=>{
  const {filas}=datos(dia('2026-03-20',10),a,dia(fecha,8))
  expect(revision(filas,3,2)).toContain('Revisar')
  expect(revision(filas,3,3)).toContain('Sin caída')
})
test('resumen solo con totales y fechas del periodo',()=>{
  expect(resumen(cerradas([a,b],fecha),fecha,fecha)).toBe('SAYAGO · 2026-03-30 — 2026-03-30\n1 sesión\n1 serie\n1 ejercicio')
})
test('más asistencia no da récord de peso ni rango sin peso corporal',()=>{
  const h=historial(cerradas([dia(a.fecha,8,20),dia(fecha,9,30)],fecha),
    {...ej,equipo:'peso corporal',nombre:'Dominadas asistidas'},{dias:[]})
  expect(h.records).toBe(0)
  expect(h.pct).toBeNull()
})

import { ascenso, banca, grado, tendencia } from '../src/progreso/motor.ts'
test('banca plana se clasifica por carga real, no por una extrapolación',()=>{
  const e={...ej,id:'press-banca'}
  const s={...b.series.s,ejercicioId:e.id,kg:100,reps:15}
  expect(ascenso(e,s,[])).toContain('Avanzado')
  expect(ascenso({...e,equipo:'multipower'},s,[])).toBe('')
  expect(ascenso(e,s,[{...a,series:{a:{...s,id:'otra'}}}])).toBe('')
  expect(banca[grado(139.99)][1]).toBe('Experto')
  expect(banca[grado(140)][1]).toBe('Élite')
  expect(banca[grado(200)][1]).toBe('Olympia')
})
test('un día con dos sesiones no duplica XP',()=>{
  const c=carrera(cerradas([b,{...b,id:'doble'}],fecha),fecha)
  expect(c.xp).toBe(300)
})
test('tendencia ordenada y limitada a la carga de referencia',()=>{
  expect(tendencia(datos(b,a,dia('2026-03-22',4,120)).filas).map(q=>q.reps)).toEqual([8,9])
})
test('una serie borrada deja de sumar en la vitrina',()=>{
  const s={...b.series.s, ejercicioId:'press-banca',kg:200,borrada:true}
  expect(carrera(cerradas([{...b,series:{s}}],fecha),fecha).bancaKg).toBe(0)
})
