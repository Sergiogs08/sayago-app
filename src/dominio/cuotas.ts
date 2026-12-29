import type {Expediente} from './analisis.ts'
import {CUOTA as prefijo} from './notas.ts'
export {CUOTA as prefijo} from './notas.ts'
export type Cuota={centimos:number;vence:string;cobro:string;concepto:string;anulada:boolean}
export function cuotas(xs:Expediente[]){
 return xs.flatMap(x=>x.notas.flatMap(n=>{
  if(!n.id.startsWith(prefijo))return []
  try{
   const q=JSON.parse(n.texto) as Cuota
   if(!Number.isSafeInteger(q.centimos)||q.centimos<=0||typeof q.concepto!=='string'||typeof q.cobro!=='string'||typeof q.vence!=='string')return []
   return [{...q,id:n.id,cliente:x.id,nombre:x.ficha.nombre}]
  }catch{return []}
 })).sort((a,b)=>a.vence.localeCompare(b.vence))
}
export function resumen(qs:Cuota[],mes:string,hoy:string){
 const suma=(fn:(q:Cuota)=>boolean)=>qs.reduce((s,q)=>s+(!q.anulada&&fn(q)?q.centimos:0),0)
 return {cobrado:suma(q=>q.cobro.startsWith(mes)),pendiente:suma(q=>!q.cobro&&q.vence.startsWith(mes)),vencido:suma(q=>!q.cobro&&q.vence<hoy)}
}
