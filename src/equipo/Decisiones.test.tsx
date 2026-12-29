import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { test,expect,vi } from 'vitest'
import { Decisiones } from './Decisiones.tsx'
import { redactar } from '../dominio/decisiones.ts'
const datos=vi.hoisted(()=>({notas:[] as {id:string;texto:string;at:string}[],planes:[]}))
vi.mock('../ui/contexto.tsx',()=>({useSujeto:()=>({x:datos,d:{}}),useMarco:()=>({avisar(){}})}))
vi.mock('../dominio/efecto.ts',()=>({efecto:()=>null,lineas:()=>[]}))
vi.mock('../datos/almacen.ts',()=>({nuevoId:()=> 'demo'}))
vi.mock('../dominio/fechas.ts',()=>({hoy:()=> '2026-12-29',sumar:()=> '2027-01-05',corta:(f:string)=>f,diasEntre:()=>1}))
const dibujar=(semana:string)=>renderToStaticMarkup(createElement(Decisiones,{semana}))
test('muestra la decisión anterior abierta y reserva el resultado para la revisión original',()=>{
 const d={semana:'2026-12-21',fecha:'2026-12-28',accion:'Mantener',motivo:'Comprobar el descanso',planes:'rutina v2',resultado:''}
 datos.notas=[{id:'decision-v1-a',texto:redactar(d),at:'2026-12-21'}]
 expect(dibujar('2026-12-28')).toContain('Comprobar el descanso')
 expect(dibujar('2026-12-28')).toContain('Pendiente de reevaluar')
 expect(dibujar('2026-12-14')).not.toContain('Comprobar el descanso')
 datos.notas[0]!.texto=redactar({...d,resultado:'Descanso registrado'})
 expect(dibujar('2026-12-28')).not.toContain('Comprobar el descanso')
 expect(dibujar(d.semana)).toContain('Descanso registrado')
})
