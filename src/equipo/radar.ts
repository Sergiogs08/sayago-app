import type { Pendiente } from '../dominio/pendientes.ts'
import type { Aviso } from '../dominio/analisis.ts'

export function señalesUnicas(avisos: Aviso[], tareas: Pendiente[]) {
  return avisos.filter(a => {
    if (a.clave === 'molestia') return a.ir !== 'revisiones' || !tareas.some(p => p.clase === 'revision')
    if (a.clave === 'sin-entrenos') return !tareas.some(p => p.clase === 'sin-registrar')
    return !tareas.some(p => p.clase === a.clave)
  })
}

export function agrupar(ps: Pendiente[]) {
  const grupos = new Map<string, Pendiente[]>()
  for (const p of ps) {
    const grupo = grupos.get(p.atletaId)
    if (grupo) grupo.push(p)
    else grupos.set(p.atletaId, [p])
  }
  return [...grupos.values()]
}
export const normalizar = (s:string) => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
