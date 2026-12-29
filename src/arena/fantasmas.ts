import { type Expediente, rutinaVigente } from '../dominio/analisis.ts'
import { semanaBloque } from '../dominio/bloque.ts'
import { diasEntre, sumar } from '../dominio/fechas.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import type { Fila } from '../progreso/calculo.ts'

/* Ghost Mode: el único rival es uno mismo otro día. Para que la comparación sea justa, los dos días tienen que parecerse; si no, se dice en qué no se parecen. */
export interface Condicion { nombre: string; /** null: no hay datos para saberlo */ ok: boolean | null; detalle: string }
const media = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
const orden = (x: Expediente, f: Fila, ej: string) => { const s = x.sesiones.find((q) => q.id === f.id); if (!s) return null; const v: string[] = []; for (const z of Object.values(s.series).filter((q) => !q.borrada).sort((a, b) => a.orden - b.orden)) if (!v.includes(z.ejercicioId)) v.push(z.ejercicioId); return v.indexOf(ej) }
const descarga = (x: Expediente, fecha: string) => { const r = rutinaVigente(x, fecha), b = r && semanaBloque(r, fecha); return !!b && !b.antes && !b.despues && b.descarga }
const coma = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 })
export function condiciones(x: Expediente, ej: Ejercicio, hoy: Fila, antes: Fila): Condicion[] {
  const r = (f: Fila) => media(f.filas.flatMap((z) => z.rir === null ? [] : [z.rir])), a = r(antes), b = r(hoy), oa = orden(x, antes, ej.id), ob = orden(x, hoy, ej.id), da = descarga(x, antes.fecha), db = descarga(x, hoy.fecha), dia = (f: string) => x.dias.find((d) => d.fecha === f), sa = dia(antes.fecha)?.sueno, sb = dia(hoy.fecha)?.sueno
  return [
    { nombre: 'Esfuerzo', ok: a === null || b === null ? null : Math.abs(a - b) <= 1, detalle: a === null || b === null ? 'Falta el RIR en uno de los dos días' : `RIR medio ${coma(a)} entonces, ${coma(b)} ahora` },
    { nombre: 'Repeticiones', ok: Math.abs(antes.mejor.reps - hoy.mejor.reps) <= 3, detalle: `${antes.mejor.reps} entonces, ${hoy.mejor.reps} ahora` },
    { nombre: 'Lugar en la sesión', ok: oa === null || ob === null ? null : Math.abs(oa - ob) <= 1, detalle: oa === null || ob === null ? 'No se sabe' : `${oa + 1}.º entonces, ${ob + 1}.º ahora` },
    { nombre: 'Tipo de semana', ok: da === db, detalle: da === db ? (da ? 'Las dos, de descarga' : 'Las dos, de trabajo') : da ? 'Aquella era de descarga' : 'Esta es de descarga' },
    { nombre: 'Sueño', ok: sa === undefined || sb === undefined ? null : Math.abs(sa - sb) <= 1.5, detalle: sa === undefined || sb === undefined ? 'Sin apuntar en alguno de los dos días' : `${coma(sa)} h entonces, ${coma(sb)} h ahora` },
  ]
}
export interface Fantasma { id: string; nombre: string; f: Fila; cond: Condicion[]; /** todo lo que se sabe coincide */ justo: boolean }
/** Los días contra los que tiene sentido medirse. De cada distancia se elige el más parecido, no el más fácil. */
export function fantasmasDe(x: Expediente, ej: Ejercicio, filas: Fila[]): { hoy: Fila; ellos: Fantasma[] } | null {
  const hoy = filas.at(-1), otras = filas.slice(0, -1); if (!hoy || !otras.length) return null
  const fallos = (c: Condicion[]) => c.filter((q) => q.ok === false).length, ellos: Fantasma[] = [], usa = (id: string, nombre: string, fs: Fila[], centro: string) => {
    const m = fs.map((f) => ({ f, c: condiciones(x, ej, hoy, f) })).sort((a, b) => fallos(a.c) - fallos(b.c) || Math.abs(diasEntre(a.f.fecha, centro)) - Math.abs(diasEntre(b.f.fecha, centro)))[0]
    if (m && !ellos.some((e) => e.f.id === m.f.id)) ellos.push({ id, nombre, f: m.f, cond: m.c, justo: fallos(m.c) === 0 })
  }
  usa('ultima', 'La vez anterior', otras.slice(-1), hoy.fecha)
  for (const [id, n, s] of [['mes', 'Hace un mes', 4], ['trimestre', 'Hace tres meses', 13], ['ano', 'Hace un año', 52]] as const) { const c = sumar(hoy.fecha, -7 * s), m = Math.max(10, s * 1.5); usa(id, n, otras.filter((f) => Math.abs(diasEntre(f.fecha, c)) <= m), c) }
  usa('primero', 'Tu primer día', otras.slice(0, 1), otras[0]!.fecha)
  return { hoy, ellos }
}
