import type { Expediente } from '../../dominio/analisis.ts'
import type { Toca } from '../../dominio/deporte/agenda.ts'
import { metrosHechos, minutosActividad, minutosSesion } from '../../dominio/deporte/carga.ts'
import { num } from '../../dominio/fechas.ts'

const km = (m: number) => m >= 1000 ? `${num(m / 1000, 2)} km` : `${num(m, 0)} m`
/** Lo hecho, dicho corto y sin abrir la sesión */
export function hecho(x: Expediente, t: Toca): string {
  if (t.tipo === 'gym') { const s = x.sesiones.find((q) => q.id === t.registro); if (!s) return ''; const n = Object.values(s.series).filter((q) => !q.borrada).length, m = minutosSesion(s); return [`${n} de ${s.previstas} series`, m && `${m} min`, s.esfuerzo && `RPE ${num(s.esfuerzo)}`].filter(Boolean).join(', ') }
  const a = x.actividades.find((q) => q.id === t.registro); if (!a) return ''; if (a.no) return a.no; const m = metrosHechos(a), min = minutosActividad(a); return [m > 0 && km(m), min && `${num(min, 0)} min`, typeof a.v.rpe === 'number' && `RPE ${num(a.v.rpe)}`].filter(Boolean).join(', ') || 'Sin datos'
}
