import {test,expect} from 'vitest'
import {agenda,mapa} from '../src/equipo/planificacion.ts'
import type {Expediente} from '../src/dominio/analisis.ts'
test('el mapa conserva rangos y excluye AMRAP del RIR',()=>{
 const s={repMin:6,repMax:8,rir:2,rirMax:3}
 const item={id:'a',ejercicioId:'b',descanso:90,series:2,...s,semanas:[{series:[s,{...s,rir:0,amrap:true}]}]}
 expect(mapa({nombre:'R',bloque:{inicio:'2026-12-21',semanas:[{}]},dias:[{nombre:'A',dia:1,id:'1',items:[item]}]})[0]).toMatchObject({total:2,dias:1,rango:'2–3'})
})
test('agenda separa semanas y respeta el día de revisión',()=>{
 const x={id:'a',ficha:{nombre:'Ejemplo',alta:'2026-12-01',diaRevision:6},planes:[{aprobado:'2026-12-01'}],pausas:[],medidas:[],revisiones:[],dieta:{hasta:'2026-12-28'}} as unknown as Expediente
 const eventos=agenda([x],'2026-12-27',0)
 expect(eventos.some(e=>e.fecha==='2026-12-26'&&e.titulo==='Sin recibir')).toBe(true)
 expect(eventos.some(e=>e.titulo==='Fin de dieta')).toBe(false)
 expect(agenda([x],'2026-12-27',1).some(e=>e.titulo==='Fin de dieta')).toBe(true)
})
