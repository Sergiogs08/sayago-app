import {it,expect} from 'vitest'
import {contraste,patron} from '../src/dominio/patron.ts'
const datos=Array.from({length:8},(_,i)=>({horas:i<4?6:8,reps:i+5}))
it('calcula medianas y conserva los empates',()=>{
 expect(contraste(datos)).toEqual({corte:7,grupos:[{n:4,reps:6.5},{n:4,reps:10.5}]})
 expect(contraste(datos.map(d=>({...d,reps:8})))?.grupos[0]?.reps).toBe(8)
})
it('evita muestras escasas y sin contraste',()=>{
 expect(contraste(datos.slice(1))).toBeNull()
 expect(contraste(datos.map(d=>({...d,horas:7})))).toBeNull()
})
it('descarta importaciones, cambios de carga, días duplicados y registros incompletos',()=>{
 const dias=datos.map((d,i)=>({fecha:'2026-01-0'+(i+1),sueno:d.horas}))
 const sesiones=dias.map((d,i)=>({...d,inicio:i,fin:i+1,series:{a:{kg:20,rir:0,reps:8,ejercicioId:'a'}}}))
 const probar=(extra:object)=>patron({dias,sesiones:[{...sesiones[0],...extra},...sesiones.slice(1)]} as unknown as Parameters<typeof patron>[0],'2026-01-09',()=>true)
 expect(probar({})?.rir).toBe(0)
 for(const cambio of [{traida:true},{fin:null},{fecha:dias[1]!.fecha},{series:{a:{kg:22,rir:0,reps:8,ejercicioId:'a'}}}])expect(probar(cambio)).toBeNull()
})
