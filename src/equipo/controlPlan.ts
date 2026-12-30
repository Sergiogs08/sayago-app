import {pautaDe,semanasDe,semanasSinCuadrar,seriesDeNota} from '../dominio/bloque.ts'
import type {Rutina} from '../dominio/tipos.ts'
export function control(r:Rutina){
 const avisos:string[]=[]
 for(const [j,d] of r.dias.entries()){
  if(d.dia&&r.dias.slice(0,j).some(a=>a.dia===d.dia))avisos.push(d.nombre+' comparte día de la semana con otra sesión.')
  if(!d.items.length)avisos.push(d.nombre+' no tiene ejercicios.')
  if(new Set(d.items.map(i=>i.ejercicioId)).size!==d.items.length)avisos.push(d.nombre+' contiene ejercicios repetidos.')
 }
 for(let w=0;w<semanasDe(r);w++){
  const ss=r.dias.flatMap(d=>d.items.flatMap(i=>pautaDe(i,w).series))
  if(!ss.length)avisos.push('Semana '+(w+1)+' sin series.')
  if(ss.some(s=>s.repMin>s.repMax||s.rir>(s.rirMax??s.rir)))avisos.push('Semana '+(w+1)+' con un rango invertido.')
 }
 // una nota que habla de series se escribe para una semana y se queda en todas: se señala, no se cambia
 for(const d of r.dias)for(const i of d.items){
  const ks=semanasSinCuadrar(i,semanasDe(r)),n=semanasDe(r)
  if(ks.length)avisos.push(d.nombre+': la nota «'+(i.nota??'').slice(0,60)+'» habla de '+seriesDeNota(i.nota)+' series y '+(n===1?'la pauta tiene '+pautaDe(i,0).series.length:ks.length===n?'ninguna semana las tiene':(ks.length===1?'la semana ':'las semanas ')+ks.map(k=>k+1).join(', ')+(ks.length===1?' pide otras':' piden otras'))+'.')
 }
 return avisos
}
export function reordenar<T>(lista:T[],origen:number,destino:number){
 if(![origen,destino].every(i=>Number.isInteger(i)&&i>=0&&i<lista.length)||origen===destino)return lista
 const copia=lista.slice()
 copia.splice(destino,0,copia.splice(origen,1)[0]!)
 return copia
}
