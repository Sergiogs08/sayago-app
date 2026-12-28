import type {Comida} from '../dominio/tipos.ts'
export function combinaciones(comidas:Comida[], disponibles:string[]){
 const tengo=new Set(disponibles)
 return comidas.filter(c=>!c.libre&&c.items.length).map(c=>{
  const partes=c.items.map(i=>{
   const opciones=[i,...(i.cambios??[])]
   const elegido=opciones.find(a=>tengo.has(a.alimentoId))
   return {id:i.id,opcion:elegido??i,falta:!elegido,cambio:!!elegido&&elegido!==i}
  })
  return {c,partes,faltan:partes.filter(p=>p.falta).length}
 }).sort((a,b)=>a.faltan-b.faltan)
}
