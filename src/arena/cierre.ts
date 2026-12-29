import type { Ejercicios, Expediente } from '../dominio/analisis.ts'
import { arena } from './estado.ts'

/** Lo que cambia al cerrar esta sesión. Si ya estaba cerrada y solo se corrige, nada. */
export function alCerrar(x: Expediente, ej: Ejercicios, s: Expediente['sesiones'][number], ref: string) {
  if (s.fin || s.fecha > ref) return null
  const otras = x.sesiones.filter((q) => q.id !== s.id), A = arena({ ...x, sesiones: otras }, ej, ref), B = arena({ ...x, sesiones: [...otras, { ...s, fin: 1 }].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio) }, ej, ref)
  if (A.ss.length === B.ss.length) return null
  const antes = new Set(A.medallas.filter((m) => m.ya).map((m) => m.id)), jefes = new Set(A.jefes.filter((j) => j.vencido).map((j) => j.id)), semana = B.sem.at(-1)
  const placa = B.jefe && A.jefe && B.jefe.id === A.jefe.id && B.jefe.rotas > A.jefe.rotas ? B.jefe : null
  return { xp: B.xp - A.xp, nivel: B.nivel > A.nivel ? B.nivel : null, en: B.en, dias: B.h.dias?.length ?? 0, antes: A, ahora: B, racha: B.racha, medallas: B.medallas.filter((m) => m.ya && !antes.has(m.id)), jefes: B.jefes.filter((j) => j.vencido && !jefes.has(j.id)), placa, semana: semana?.enCurso ? { hechos: semana.hechos, de: semana.pedidos } : null }
}
