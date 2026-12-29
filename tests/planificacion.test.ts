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
import {ajustar} from '../src/equipo/lote.ts'
import {pautaDe} from '../src/dominio/bloque.ts'
test('el lote respeta las descargas, AMRAP, los límites y la herencia posterior',()=>{
 const s={repMin:6,repMax:8,rir:2,rirMax:3}
 const item={id:'a',ejercicioId:'b',descanso:90,series:3,...s,semanas:[{series:[s,{...s,rir:0},{...s,amrap:true}]}]}
 const r={nombre:'R',bloque:{inicio:'2026-12-21',semanas:[{},{descarga:true},{},{}]},dias:[{nombre:'A',dia:1,id:'1',items:[item]}]}
 const {rutina,cambios}=ajustar(r,['1/a'],0,2,'rir',-1)
 expect(cambios).toBe(2)
 const i=rutina.dias[0]!.items[0]!
 expect(pautaDe(i,0).series[0]).toMatchObject({rir:1,rirMax:2})
 for(const k of [1,3])expect(pautaDe(i,k)).toEqual(pautaDe(item,k))
 expect(ajustar(r,['1/a'],0,0,'reps',1).cambios).toBe(2)
 expect(ajustar(r,[],0,3,'reps',1).cambios).toBe(0)
})
