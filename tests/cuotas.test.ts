import {test,expect} from 'vitest'
import {resumen} from '../src/dominio/cuotas.ts'
import {puedeVer} from '../src/dominio/operaciones.ts'
const base={concepto:'A',centimos:5599,cobro:'',vence:'2026-12-01',anulada:false}
test('separa fechas, vencimientos y anulaciones sin redondear euros',()=>{
 const qs=[base,{...base,anulada:true},{...base,cobro:'2027-01-02'}]
 expect(resumen(qs,'2026-12','2026-12-02')).toEqual({pendiente:5599,cobrado:0,vencido:5599})
 expect(resumen(qs,'2027-01','2027-01-03').cobrado).toBe(5599)
})
test('un atleta no puede leer cuotas propias ni ajenas',()=>{
 for(const atletaId of ['a','b'])expect(puedeVer({id:'a',atletaId:'a',nombre:'A',rol:'atleta'},{id:'cuota-v1-x',atletaId,clase:'nota',datos:{texto:'x',at:''},autor:'p',at:1})).toBe(false)
})
test('un pago anulado no entra en el total y el día de vencimiento no genera demora',()=>{
 expect(resumen([{...base,anulada:true,cobro:'2026-12-01'},base],'2026-12','2026-12-01')).toEqual({pendiente:5599,cobrado:0,vencido:0})
})
