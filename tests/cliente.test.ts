import {test,expect} from 'vitest'
import {combinaciones} from '../src/atleta/despensaPlan.ts'
const comida={id:'a',nombre:'Comida',hora:'14:30',items:[{id:'p',alimentoId:'arroz',gramos:100,cambios:[{alimentoId:'patata',gramos:370}]}]}
test('solo ofrece alternativas autorizadas con su cantidad y sin modificar el plan',()=>{
 const r=combinaciones([comida],['patata'])[0]!
 expect(r.faltan).toBe(0)
 expect(r.partes[0]?.opcion.gramos).toBe(370)
 expect(comida.items[0]?.gramos).toBe(100)
 expect(combinaciones([comida],['pan'])[0]?.faltan).toBe(1)
})
test('prioriza la pauta y omite las comidas libres',()=>{
 expect(combinaciones([comida],['arroz','patata'])[0]?.partes[0]?.cambio).toBe(false)
 expect(combinaciones([{...comida,libre:true}],[])).toEqual([])
})
import {lecturaSerie} from '../src/atleta/lecturaSerie.ts'
const pauta={repMin:6,repMax:10,rir:2}
const serie={kg:60,ejercicioId:'a',rir:2,reps:9}
test('el esfuerzo y el final de la pauta tienen prioridad sobre la comparación',()=>{
 expect(lecturaSerie(serie,pauta,{...serie,reps:8},false,false)).toContain('1 repetición más')
 expect(lecturaSerie({...serie,rir:0},pauta,serie,false,false)).toContain('menos margen')
 expect(lecturaSerie({...serie,rir:null},pauta,serie,false,false)).toContain('Sin RIR')
 expect(lecturaSerie(serie,pauta,serie,true,false)).toContain('completas')
 expect(lecturaSerie(serie,pauta,serie,false,true)).toContain('descarga')
})
