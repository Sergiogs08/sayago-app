import { expect, test } from 'vitest'
import { cola, tramo } from './jornada.ts'

const entrada=(id:string,molestias='')=>({id,semana:id,enviada:id+'T12:00:00Z',molestias})
const perfil={id:'a',ficha:{nombre:'A'},respuestas:new Set(['2026-12-07']),revisiones:[
  entrada('2026-12-07','texto'),entrada('2026-12-14','  '),entrada('2026-12-21','texto')
]}
test('primero anotaciones, después antigüedad, sin respuestas ya guardadas',()=>{
 const lista=cola([perfil,{...perfil,id:'b',revisiones:[entrada('2026-11-30')]}])
 expect(lista.map(q=>q.semana)).toEqual(['2026-12-21','2026-11-30','2026-12-14'])
 expect(lista[0]?.enlace).toBe('/equipo/a/revision/2026-12-21')
 expect(lista[2]?.aviso).toBe(false)
 expect(cola([])).toEqual([])
})
test('la sesión prevalece sobre la hora',()=>{
 expect(tramo(22,true,false,true)).toBe('En entrenamiento')
 expect(tramo(22,false,true,false)).toBe('Después del entreno')
 expect(tramo(22,false,false,true)).toBe('Entreno pendiente')
 expect(tramo(20,false,false,false)).toBe('Cierre del día')
 expect(tramo(9,false,false,false)).toBe('Esta mañana')
})
