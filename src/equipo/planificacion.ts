import { pautaDe, semanasDe } from '../dominio/bloque.ts'
import type { Rutina } from '../dominio/tipos.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { revisionPendiente } from '../dominio/analisis.ts'
import { lunes, sumar } from '../dominio/fechas.ts'
import { proximoControl } from '../dominio/seguimiento.ts'

export function mapa(r:Rutina){
 return Array.from({length:semanasDe(r)},(_,k)=>{
  const dias=r.dias.map(d=>d.items.flatMap(i=>pautaDe(i,k).series))
  const series=dias.flat(), rir=series.flatMap(s=>s.amrap?[]:[s.rir,s.rirMax??s.rir])
  return {k, dias:dias.filter(d=>d.length).length, total:series.length,
    descarga:r.bloque?.semanas[k]?.descarga,
    rango:rir.length?[...new Set([Math.min(...rir),Math.max(...rir)])].join('–'):'—'}
 })
}
export function agenda(xs:Expediente[],hoy:string,offset:number){
 const inicio=sumar(lunes(hoy),7*offset), fin=sumar(inicio,6)
 return xs.flatMap(x=>{
  const eventos:{fecha:string;nombre:string;url:string;titulo:string}[]=[]
  function add(fecha:string|undefined,titulo:string,ruta:string){
   if(fecha && fecha>=inicio && fecha<=fin)eventos.push({fecha,nombre:x.ficha.nombre,url:'/equipo/'+x.id+'/'+ruta,titulo})
  }
  const rev=x.revisiones.find(r=>r.semana===inicio)
  const fecha=sumar(inicio,(x.ficha.diaRevision??7)-1)
  if(rev)add(fecha,x.respuestas.has(rev.id)?'Revisión respondida':'Responder revisión','revision/'+inicio)
  else if(revisionPendiente(x,fecha))add(fecha,fecha<hoy?'Sin recibir':'Revisión prevista','revision')
  for(const o of x.objetivos??[])if(o.estado==='abierto'&&o.para)add(o.para,'Objetivo · '+o.titulo,'tareas')
  add(x.rutina?.hasta,'Fin de rutina','rutina')
  add(x.siguiente?.contenido.bloque?.inicio,'Inicio del bloque','rutina')
  add(x.dieta?.hasta,'Fin de dieta','dieta')
  add(proximoControl(x,hoy)?.prevista,'Control de medidas','seguimiento/medidas')
  return eventos
 }).sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.nombre.localeCompare(b.nombre,'es'))
}
