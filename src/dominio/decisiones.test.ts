import { expect,test } from 'vitest'
import { decisiones,redactar } from './decisiones.ts'
const d={semana:'2026-12-21',fecha:'2027-01-03',accion:'Mantener',motivo:'Ver adherencia',planes:'rutina v2',resultado:''}
const nota={id:'decision-v1-a',texto:redactar(d),at:'2026-12-29'}
test('recupera decisión y conserva versión al cerrar',()=>{
 expect(decisiones([nota])).toEqual([{id:nota.id,...d}])
 const cierre={...d,resultado:'Se completaron las sesiones'}
 expect(decisiones([{...nota,texto:redactar(cierre)}])).toEqual([{id:nota.id,...cierre}])
})
test('descarta cobros, notas libres y registros incompletos',()=>{
 expect(decisiones([{...nota,id:'cuota-v1-a'},{...nota,id:'otra'},{...nota,texto:'mal'}])).toEqual([])
})
test('rechaza fecha imposible o texto excesivo y evita inyectar un cierre',()=>{
 expect(redactar({...d,fecha:'2027-02-29'})).toBe('')
 expect(redactar({...d,motivo:'x'.repeat(3001)})).toBe('')
 expect(decisiones([{...nota,texto:redactar({...d,motivo:'algo\nResultado · prueba'})}])[0]?.resultado).toBe('')
})
test('ordena fechas entre años',()=>{
 const previa={...nota,id:'decision-v1-b',texto:redactar({...d,fecha:'2026-12-31'})}
 expect(decisiones([nota,previa]).map(q=>q.id)).toEqual([previa.id,nota.id])
})
