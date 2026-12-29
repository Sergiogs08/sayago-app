import { expect,test } from 'vitest'
import { csvMovimientos } from './movimientos.ts'
test('exporta céntimos, protege celdas y distingue estados',()=>{
 const base={nombre:' =1+1',concepto:'Plan "A"; enero',centimos:4590,vence:'2026-01-01',cobro:'',anulada:false}
 const csv=csvMovimientos([base,{...base,anulada:true},{...base,cobro:'2026-01-04'}],'2026-01-05')
 expect(csv.includes("' =1+1")).toBe(true)
 expect(csv.includes('Plan ""A""; enero')).toBe(true)
 expect(csv.includes('45,90')).toBe(true)
 expect(csv.split('\r\n').slice(1).map(l=>l.split(';').at(-1))).toEqual(['"Vencida"','"Anulada"','"Cobrada"'])
})
