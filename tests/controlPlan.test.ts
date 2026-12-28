import {expect,test} from 'vitest'
import {control,reordenar} from '../src/equipo/controlPlan.ts'
test('el orden del borrador conserva los datos y el original',()=>{
 const a=['press','remo','curl']
 expect(reordenar(a,2,0)).toEqual(['curl','press','remo'])
 expect(reordenar(a,-1,1)).toBe(a)
 expect(a[0]).toBe('press')
})
test('avisa de semanas en blanco y conflictos de día',()=>{
 const dia={id:'a',dia:1,nombre:'A',items:[]}
 expect(control({nombre:'R',dias:[dia,{...dia,id:'b'}]})).toHaveLength(4)
})
