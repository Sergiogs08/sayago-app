import type { Expediente } from './analisis.ts'
import { sumar } from './fechas.ts'
import { semana } from './seguimiento.ts'

export function cargaSemanal(sesiones: Expediente['sesiones'], inicio:string) {
  const fin=sumar(inicio,6)
  const completas=sesiones.filter(s=>s.fin && s.fecha>=inicio && s.fecha<=fin)
  const series=completas.flatMap(s=>Object.values(s.series).filter(q=>!q.borrada))
  const rir=series.flatMap(s=>s.rir===null?[]:[s.rir])
  return {completas,series:series.length,conRir:rir.length,rir:rir.length?rir.reduce((a,b)=>a+b,0)/rir.length:null}
}
export function balance(x:Expediente,inicio:string){
  return {...semana(x,inicio),...cargaSemanal(x.sesiones,inicio)}
}
