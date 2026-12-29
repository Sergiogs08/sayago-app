import { molestia } from './molestia.ts'

type Entrada = { id:string; semana:string; enviada:string; molestias:string }
type Perfil = { id:string; ficha:{nombre:string}; revisiones:Entrada[]; respuestas:{has(id:string):boolean} }

export function cola(clientes:Perfil[]) {
  return clientes.flatMap(x=>x.revisiones.filter(r=>!x.respuestas.has(r.id)).map(r=>({
    cliente:x.id, nombre:x.ficha.nombre, semana:r.semana, fecha:r.enviada,
    aviso:!!molestia(r.molestias), enlace:'/equipo/'+x.id+'/revision/'+r.semana
  }))).sort((a,b)=>Number(b.aviso)-Number(a.aviso)||a.fecha.localeCompare(b.fecha)||a.enlace.localeCompare(b.enlace))
}

/** Cómo se llama el momento del día en su pantalla de Hoy */
export function tramo(hora: number, abierta: boolean, hecha: boolean) {
  if (abierta) return 'Mientras entrenas'
  if (hecha) return 'Después de entrenar'
  return hora >= 20 ? 'Antes de acostarte' : hora < 12 ? 'Esta mañana' : 'Esta tarde'
}
