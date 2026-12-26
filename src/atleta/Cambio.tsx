import { useMemo, useState } from 'react'
import { cargaDe, fuerzaDe, series, textoSerie, ultimaVez } from '../dominio/analisis.ts'
import { equivalencia } from '../dominio/buscar.ts'
import { hoy as deHoy, num } from '../dominio/fechas.ts'
import { MUSCULOS, type Ejercicio, type Sesion } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { FotoEj } from '../ui/FotoEj.tsx'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo, Segmento } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'

const llave = (s: string) => 'sayago-cambio:' + s
/** Lo cambiado en esta sesión antes de hacer la primera serie. En cuanto hay series, mandan ellas y llegan al preparador */
export const leeCambios = (s: string): Record<string, string> => { try { return JSON.parse(localStorage.getItem(llave(s)) ?? '{}') } catch { return {} } }
export const guardaCambio = (s: string, item: string, ej: string) => { const c = { ...leeCambios(s), [item]: ej }; localStorage.setItem(llave(s), JSON.stringify(c)); return c }
export const olvidaCambios = (s: string) => localStorage.removeItem(llave(s))

/**
 * Cambiar un ejercicio solo por hoy. Con la máquina ocupada, delante va lo que más se le parece. Si molesta, al revés: primero otro gesto
 * para el mismo músculo, y el preparador se entera en el momento con un mensaje, porque eso sí puede cambiar la rutina.
 */
export function Cambio({ ej, propio, hoy, sesion, elegir, saltar, cerrar }: { /** hoy no se hace */ saltar: () => void; ej: Ejercicio; /** el de la rutina */ propio: Ejercicio; /** los que ya tocan hoy */ hoy: Set<string>; sesion: Sesion & { id: string }; elegir: (id: string) => void; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [por, ponPor] = useState<'ocupado' | 'dolor'>('ocupado'), [donde, ponDonde] = useState(''), duele = por === 'dolor'
  const op = useMemo(() => {
    const hechos = new Set(x.sesiones.flatMap((s) => series(s).map((q) => q.ejercicioId)))
    return [...d.ejercicios.values()].filter((e) => e.id !== ej.id && e.id !== propio.id && !hoy.has(e.id) && e.primarios[0] === propio.primarios[0])
      // si el aparato está cogido, sus variantes también: van detrás de lo que se hace con otra cosa
      .map((e) => ({ e, k: duele ? (hechos.has(e.id) ? 26 : 0) - equivalencia(propio, e) : equivalencia(propio, e) + (hechos.has(e.id) ? 26 : 0) - (e.equipo === propio.equipo && !['mancuernas', 'peso corporal'].includes(e.equipo) ? 22 : 0) }))
      .sort((a, b) => b.k - a.k || a.e.nombre.localeCompare(b.e.nombre)).slice(0, 8).map((q) => q.e)
  }, [d.ejercicios, ej.id, propio.id, duele]) // eslint-disable-line
  const contar = async (sigue: string) => {
    const q = donde.trim().replace(/[.\s]+$/, '')
    await d.enviarMensaje(x.id, `Me molesta al hacer ${ej.nombre.toLowerCase()}${q ? `: ${q[0]!.toLowerCase()}${q.slice(1)}` : ''}. ${sigue}`)
    if (d.ampliado(x.id)) await guardarDia(d, x, deHoy(), { molestia: true })
    avisar('Tu preparador ya lo sabe.')
  }
  const coger = async (e: Ejercicio) => { if (duele) await contar(`Hoy lo cambio por ${e.nombre.toLowerCase()}.`); elegir(e.id) }
  const fila = (e: Ejercicio, nota?: string) => { const u = ultimaVez(x.sesiones, e.id, sesion.id)?.series[0]; return <li key={e.id}><button type="button" className="fila-boton" onClick={() => void coger(e)}><FotoEj ej={e} /><span className="crece"><b>{e.nombre}</b><br /><span className="suave chica num">{nota ?? (u ? `La última vez, ${textoSerie(u, e)}` : `${e.equipo[0]!.toUpperCase()}${e.equipo.slice(1)}. Aún no lo has hecho`)}</span></span></button></li> }
  return <Dialogo titulo="Cambiar por hoy" cerrar={cerrar}>
    <Segmento nombre="Por qué lo cambias" v={por} op={[['ocupado', 'Está ocupado'], ['dolor', 'Me molesta']]} alCambiar={ponPor} />
    {duele ? <><label className="campo"><span>Dónde y en qué momento</span><input value={donde} maxLength={200} placeholder="Hombro derecho, al bajar" onChange={(e) => ponDonde(e.target.value)} /></label>
      <p className="suave">Elige otro que puedas hacer sin dolor y con menos peso del habitual. Delante van los que más cambian el movimiento. Si es un dolor fuerte, para por hoy y consulta a un profesional sanitario.</p>
      <button type="button" className="boton lleno" onClick={() => void contar('Hoy no lo hago.').then(saltar)}>Dejarlo por hoy y avisar</button></>
    : <p className="suave">Estos trabajan lo mismo que {propio.nombre.toLowerCase()}: {MUSCULOS[propio.primarios[0]!].nombre.toLowerCase()}. El cambio vale solo para hoy y tu preparador verá lo que has hecho.</p>}
    <ul className="lista">{ej.id !== propio.id && !duele && fila(propio, 'El de tu rutina')}{op.map((e) => fila(e))}</ul>
  </Dialogo>
}

/** Ejercicio por ejercicio, la mejor serie de hoy frente a la de la última vez */
export function Comparado({ s }: { s: Sesion & { id: string } }) {
  const { d, x } = useSujeto(), qs = series(s), ids = [...new Set(qs.map((q) => q.ejercicioId))]
  if (!ids.length) return null
  const filas = ids.map((id) => {
    const c = cargaDe(x, d.ejercicios.get(id)), valor = (q: { kg: number; reps: number }) => fuerzaDe(q, c), tope = <T extends { kg: number; reps: number }>(xs: T[]) => xs.reduce((a, q) => valor(q) > valor(a) ? q : a)
    const h = tope(qs.filter((q) => q.ejercicioId === id)), p = ultimaVez(x.sesiones, id, s.id), a = p?.series.length ? tope(p.series) : null, kg = a ? Math.round((h.kg - a.kg) * 100) / 100 : 0, reps = a ? h.reps - a.reps : 0, dif = a ? valor(h) - valor(a) : 0
    const t = !a ? 'Primera vez' : !kg && !reps ? 'Igual que la última vez' : [kg && `${kg > 0 ? '+' : '−'}${num(Math.abs(kg), 2)} kg${c.ayuda ? ' de ayuda' : ''}`, reps && `${reps > 0 ? '+' : '−'}${Math.abs(reps)} ${Math.abs(reps) === 1 ? 'repetición' : 'repeticiones'}`].filter(Boolean).join(' y ')
    return { id, h, t, sube: dif > 1e-4, baja: !!a && dif < -1e-4 }
  }), n = filas.filter((f) => f.sube).length
  return <section className="pila junta"><h2>{n ? `Mejor en ${n} de ${filas.length}` : 'Frente a la última vez'}</h2><ul className="lista comparado">{filas.map((f) => <li key={f.id} className="fila"><FotoEj ej={d.ejercicios.get(f.id)} /><span className="crece"><b>{d.ejercicios.get(f.id)?.nombre ?? 'Ejercicio'}</b><br /><span className={'chica num ' + (f.sube ? 'subida' : 'suave')}>{f.t}</span></span><span className="grande num fijo">{textoSerie(f.h, d.ejercicios.get(f.id))}</span></li>)}</ul></section>
}
