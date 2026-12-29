import {expect,test} from 'vitest'
import {cargaSemanal} from '../src/dominio/balance.ts'
const datos=(fecha:string,fin:number|null)=>({fecha,fin,series:{a:{rir:0},b:{rir:null},c:{rir:4,borrada:true},d:{rir:2}}})
test('solo cuenta las series realizadas de sesiones finalizadas en los siete días',()=>{
 const ss=[datos('2026-12-20',1),datos('2026-12-21',1),datos('2026-12-24',null),datos('2026-12-27',1),datos('2026-12-28',1)]
 expect(cargaSemanal(ss as unknown as Parameters<typeof cargaSemanal>[0],'2026-12-21')).toMatchObject({series:6,conRir:4,rir:1})
})
test('ausencia de RIR no equivale a fallo',()=>expect(cargaSemanal([],'2026-12-21').rir).toBeNull())
