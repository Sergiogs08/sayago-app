import { useMemo } from 'react'
import { series, ultimaVez } from '../dominio/analisis.ts'
import { equivalencia } from '../dominio/buscar.ts'
import { num } from '../dominio/fechas.ts'
import { MUSCULOS, type Ejercicio, type Sesion } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { FotoEj } from '../ui/FotoEj.tsx'
import { Dialogo } from '../ui/piezas.tsx'

const llave = (s: string) => 'sayago-cambio:' + s
/** Lo cambiado en esta sesión antes de hacer la primera serie. En cuanto hay series, mandan ellas y llegan al preparador */
export const leeCambios = (s: string): Record<string, string> => { try { return JSON.parse(localStorage.getItem(llave(s)) ?? '{}') } catch { return {} } }
export const guardaCambio = (s: string, item: string, ej: string) => { const c = { ...leeCambios(s), [item]: ej }; localStorage.setItem(llave(s), JSON.stringify(c)); return c }
export const olvidaCambios = (s: string) => localStorage.removeItem(llave(s))

/** La máquina está ocupada: lo que más se le parece, con lo que ya ha levantado en cada cosa. Vale para hoy; la rutina no cambia */
export function Cambio({ ej, propio, hoy, sesion, elegir, cerrar }: { ej: Ejercicio; /** el de la rutina */ propio: Ejercicio; /** los que ya tocan hoy */ hoy: Set<string>; sesion: Sesion & { id: string }; elegir: (id: string) => void; cerrar: () => void }) {
  const { d, x } = useSujeto()
  const op = useMemo(() => {
    const hechos = new Set(x.sesiones.flatMap((s) => series(s).map((q) => q.ejercicioId)))
    return [...d.ejercicios.values()].filter((e) => e.id !== ej.id && e.id !== propio.id && !hoy.has(e.id) && e.primarios[0] === propio.primarios[0])
      // si el aparato está cogido, sus variantes también: van detrás de lo que se hace con otra cosa
      .map((e) => ({ e, k: equivalencia(propio, e) + (hechos.has(e.id) ? 26 : 0) - (e.equipo === propio.equipo && !['mancuernas', 'peso corporal'].includes(e.equipo) ? 22 : 0) }))
      .sort((a, b) => b.k - a.k || a.e.nombre.localeCompare(b.e.nombre)).slice(0, 8).map((q) => q.e)
  }, [d.ejercicios, ej.id, propio.id]) // eslint-disable-line
  const fila = (e: Ejercicio, nota?: string) => { const u = ultimaVez(x.sesiones, e.id, sesion.id)?.series[0]; return <li key={e.id}><button type="button" className="fila-boton" onClick={() => elegir(e.id)}><FotoEj ej={e} /><span className="crece"><b>{e.nombre}</b><br /><span className="suave chica num">{nota ?? (u ? `La última vez, ${num(u.kg, 2)} kg × ${u.reps}` : `${e.equipo[0]!.toUpperCase()}${e.equipo.slice(1)}. Aún no lo has hecho`)}</span></span></button></li> }
  return <Dialogo titulo="¿Está ocupado?" cerrar={cerrar}>
    <p className="suave">Estos trabajan lo mismo que {propio.nombre.toLowerCase()}: {MUSCULOS[propio.primarios[0]!].nombre.toLowerCase()}. El cambio vale solo para hoy y tu preparador verá lo que has hecho.</p>
    <ul className="lista">{ej.id !== propio.id && fila(propio, 'El de tu rutina')}{op.map((e) => fila(e))}</ul>
  </Dialogo>
}

/** Ejercicio por ejercicio, la mejor serie de hoy frente a la de la última vez */
export function Comparado({ s }: { s: Sesion & { id: string } }) {
  const { d, x } = useSujeto(), qs = series(s), ids = [...new Set(qs.map((q) => q.ejercicioId))], valor = (q: { kg: number; reps: number }) => q.kg > 0 ? q.kg * (1 + q.reps / 30) : q.reps, tope = <T extends { kg: number; reps: number }>(xs: T[]) => xs.reduce((a, q) => valor(q) > valor(a) ? q : a)
  if (!ids.length) return null
  const filas = ids.map((id) => {
    const h = tope(qs.filter((q) => q.ejercicioId === id)), p = ultimaVez(x.sesiones, id, s.id), a = p?.series.length ? tope(p.series) : null, kg = a ? Math.round((h.kg - a.kg) * 100) / 100 : 0, reps = a ? h.reps - a.reps : 0, dif = a ? valor(h) - valor(a) : 0
    const t = !a ? 'Primera vez' : !kg && !reps ? 'Igual que la última vez' : [kg && `${kg > 0 ? '+' : '−'}${num(Math.abs(kg), 2)} kg`, reps && `${reps > 0 ? '+' : '−'}${Math.abs(reps)} ${Math.abs(reps) === 1 ? 'repetición' : 'repeticiones'}`].filter(Boolean).join(' y ')
    return { id, h, t, sube: dif > 0.01, baja: !!a && dif < -0.01 }
  }), n = filas.filter((f) => f.sube).length
  return <section className="pila junta"><h2>{n ? `Mejor en ${n} de ${filas.length}` : 'Frente a la última vez'}</h2><ul className="lista comparado">{filas.map((f) => <li key={f.id} className="fila"><FotoEj ej={d.ejercicios.get(f.id)} /><span className="crece"><b>{d.ejercicios.get(f.id)?.nombre ?? 'Ejercicio'}</b><br /><span className={'chica num ' + (f.sube ? 'subida' : 'suave')}>{f.t}</span></span><span className="grande num fijo">{num(f.h.kg, 2)} × {f.h.reps}</span></li>)}</ul></section>
}
