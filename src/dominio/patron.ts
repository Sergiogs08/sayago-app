import {series,type Expediente} from './analisis.ts'
import {sumar} from './fechas.ts'

export function contraste(datos:{horas:number,reps:number}[]){
 const mediana=(vs:number[])=>{
  vs.sort((a,b)=>a-b)
  return (vs[Math.floor(vs.length/2)]!+vs[Math.floor((vs.length-1)/2)]!)/2
 }
 if(datos.length<8)return null
 const corte=mediana(datos.map(d=>d.horas))
 const bajo=datos.filter(d=>d.horas<corte), alto=datos.filter(d=>d.horas>=corte)
 if(Math.min(bajo.length,alto.length)<4)return null
 return {corte,grupos:[bajo,alto].map(g=>({n:g.length,reps:mediana(g.map(d=>d.reps))}))}
}

export function patron(x:Pick<Expediente,'dias'|'sesiones'>,fin:string,admite:(id:string)=>boolean){
 const desde=sumar(fin,-111)
 const horas=new Map(x.dias.map(d=>[d.fecha,d.sueno]))
 const grupos=new Map<string,{id:string,kg:number,rir:number,datos:{horas:number,reps:number}[]}>()
 const fechas=new Set<string>()
 for(const s of [...x.sesiones].sort((a,b)=>a.inicio-b.inicio)){
  const h=horas.get(s.fecha)
  if(!s.fin||s.traida||s.fecha<desde||s.fecha>fin||!h||h<=0||h>24||fechas.has(s.fecha))continue
  fechas.add(s.fecha)
  const vistos=new Set<string>()
  for(const q of series(s)){
   const id=q.ejercicioId
   if(vistos.has(id))continue
   vistos.add(id)
   if(!admite(id)||q.rir==null||q.extra||q.kg<=0)continue
   const clave=JSON.stringify([s.planId,s.diaId,q.itemId,id,q.kg,q.rir])
   if(!grupos.has(clave))grupos.set(clave,{id,kg:q.kg,rir:q.rir,datos:[]})
   grupos.get(clave)!.datos.push({horas:h,reps:q.reps})
  }
 }
 // Seleccionar por cobertura, nunca por la magnitud de la diferencia.
 for(const g of [...grupos.values()].sort((a,b)=>b.datos.length-a.datos.length)){
  const r=contraste(g.datos)
  if(r)return {...g,...r}
 }
 return null
}
