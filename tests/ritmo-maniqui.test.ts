import {expect, test} from 'vitest'
import {cara,CICLO,momento} from '../src/maniqui/vida.ts'
import {DEMOS} from '../src/maniqui/ejercicios.ts'
import {EJERCICIOS} from '../src/dominio/biblioteca.ts'

test('cada ejercicio tiene un ciclo cerrado y continuo, sin invertir la dirección dentro de una fase',()=>{
  const fallos:string[]=[]
  for(const {id} of EJERCICIOS){
    const d=DEMOS[id]
    if(!d){fallos.push(id); continue}
    let previo=0
    for(let i=0;i<=200;i++){
      const {k,fase}=momento(i*CICLO/200,d.baja,id)
      const sentido=(d.baja ? 1 : -1)*(fase===0 ? 1 : -1)
      if(!Number.isFinite(k)||k<0||k>1||Math.abs(k-previo)>.05||
          (fase%2===0 && (k-previo)*sentido < -1e-6) || (i===200 && k!==0)){
        fallos.push(id);break
      }
      previo=k
    }
  }
  expect(fallos).toEqual([])
})
test('conserva los puntos de apoyo sin imponer una curva idéntica a todos los movimientos',()=>{
  const ids=['sentadilla','curl-barra','remo-barra','press-banca']
  expect(new Set(ids.map(id=>momento(.5,false,id).k)).size).toBe(4)
  for(const id of ids) {
    expect(momento(2.6,true,id).k).toBe(1)
    expect(momento(1.9,false,id).k).toBe(1)
  }
  expect(cara(1,0).aprieta).toBe(0)
  expect(cara(1,.5).aprieta).toBeCloseTo(.12)
})
