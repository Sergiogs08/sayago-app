import { expect,it } from 'vitest'
import { puntosDias, type Cerrada } from '../src/progreso/calculo.ts'
const dia=(fecha:string,dia='a'):Cerrada=>({fecha,dia,id:fecha+dia,plan:'p',completa:true,traida:false,filas:[]})
it('conserva los puntos anteriores y limita repeticiones del mismo día de rutina',()=>{
 expect(puntosDias([dia('2026-12-21'),dia('2026-12-22')])).toBe(200)
 expect(puntosDias([dia('2026-12-28'),dia('2026-12-29'),dia('2027-01-04')])).toBe(200)
 expect(puntosDias([dia('2026-12-28'),dia('2026-12-29')],'2026-12-29')).toBe(0)
 expect(puntosDias([dia('2026-12-28'),dia('2026-12-28','b')])).toBe(100)
})
