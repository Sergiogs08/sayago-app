import { expect, test } from 'vitest'
import { agrupar, normalizar, señalesUnicas } from '../src/equipo/radar.ts'
import type { Pendiente } from '../src/dominio/pendientes.ts'
import type { Aviso } from '../src/dominio/analisis.ts'
const rev={atletaId:'1',clase:'revision',que:'Revisión sin responder'} as Pendiente
const otra={...rev,atletaId:'2'}
const dolor={clave:'molestia',ir:'seguimiento'} as Aviso
test('mantiene la prioridad de entrada y todas las tareas de cada cliente',()=>{
 const mensaje={...rev,clase:'mensajes'} as Pendiente
 expect(agrupar([rev,otra,mensaje])).toEqual([[rev,mensaje],[otra]])
})
test('conserva molestias diarias aunque haya una revisión ordinaria',()=>{
 expect(señalesUnicas([dolor,{clave:'revision'} as Aviso],[rev])).toEqual([dolor])
 expect(señalesUnicas([{...dolor,ir:'revisiones'}],[rev])).toEqual([])
})
test('busca sin tildes y sin distinguir mayúsculas',()=>expect(normalizar('  ÁNGEL ')).toBe('angel'))
