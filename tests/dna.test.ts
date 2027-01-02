import assert from 'node:assert/strict'
import { it } from 'vitest'
import { tendencia, escenario, desvio, interpretarNota } from '../src/dominio/dna.ts'
it('DNA respeta mínimos, límites y ambigüedades',()=>{
const xs=[1,2,3,4].map(i=>({fecha:'2026-12-0'+i,rm:i<=2?100:110,fiable:true}))
const t=(a:typeof xs)=>tendencia(a,xs[2].fecha)
assert.equal(Math.round(t(xs)!.pct),10)
assert.equal(t([xs[0],...xs.slice(2),xs[0]]),null)
assert.equal(t([...xs.slice(0,3),{...xs[3],fiable:false}]),null)
assert.equal(t([]),null)
assert.equal(escenario(80,0,8),80)
assert.equal(escenario(80,-1,1),79.2)
for(const v of [[80,3,4],[80,0,9],[NaN,1,1],[0,1,4]])assert.equal(escenario(v[0],v[1],v[2]),null)
assert.equal(desvio(1100,1000),false)
assert.equal(desvio(1101,1000),true)
assert.equal(interpretarNota("Cuatro días, bajar 100 calorías, RIR a 2").length,3)
for(const s of ['no bajar 100 kcal','dolor, dos días','dos días o tres días','RIR 2 o RIR 3'])assert.deepEqual(interpretarNota(s),[])
})