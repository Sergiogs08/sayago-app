import {conSemanas,semanasDe,todasLasSemanas} from '../dominio/bloque.ts'
import type {Rutina} from '../dominio/tipos.ts'

export function ajustar(r:Rutina,seleccion:string[],desde:number,hasta:number,modo:'rir'|'reps',delta:number){
 let cambios=0
 const dias=r.dias.map(d=>({...d,items:d.items.map(i=>{
   if(!seleccion.includes(d.id+'/'+i.id))return i
   const antes=cambios
   const semanas=todasLasSemanas(i,semanasDe(r)).map((p,k)=>{
     if(k<desde||k>hasta||r.bloque?.semanas[k]?.descarga)return p
     return {...p,series:p.series.map(s=>{
       if(s.amrap)return s
       if(modo==='reps'){
         if(s.repMin+delta<1||s.repMax+delta>60)return s
         cambios++
         return {...s,repMin:s.repMin+delta,repMax:s.repMax+delta}
       }
       if(s.rir+delta<0||(s.rirMax??s.rir)+delta>6)return s
       cambios++
       return {...s,rir:s.rir+delta,...(s.rirMax===undefined?{}:{rirMax:s.rirMax+delta})}
     })}
   })
   return cambios===antes?i:conSemanas(i,semanas)
 })}))
 return {rutina:{...r,dias},cambios}
}
