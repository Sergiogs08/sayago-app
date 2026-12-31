import { useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { diceRegla } from '../dominio/aprender.ts'
import { flujoDe, FLUJOS, type Que } from '../dominio/flujos.ts'
import type { Regla } from '../dominio/tipos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

type Va = Pick<Regla, 'que' | 'de' | 'n'>
interface Pregunta { t: string; q: string; /** qué reglas gobierna */ de: { que: Regla['que']; de?: string }[]; op: { t: string; d: string; r: Va[] }[] }
/** Un criterio por pregunta, con lo que hace la app si no se toca. Elegir guarda reglas normales: se ven, se cambian y se apagan como cualquier otra. */
const PREGUNTAS: Pregunta[] = [
  { t: 'Calorías: cuánto mover cada vez', q: 'Cuando el ritmo de peso no es el que buscas.', de: [{ que: 'tope' }, { que: 'mitad' }], op: [
    { t: 'Lo que salga de las cuentas', d: 'La app nunca pasa de 250 kcal por cambio.', r: [] }, { t: 'Pasos cortos', d: 'Como mucho 150 kcal por cambio.', r: [{ que: 'tope', n: 150 }] }, { t: 'Muy poco a poco', d: 'Propone primero la mitad, y nunca más de 150 kcal.', r: [{ que: 'tope', n: 150 }, { que: 'mitad', de: 'kcal' }] }] },
  { t: 'Datos mínimos para tocar la dieta', q: 'Con menos, no propone mover calorías y te dice qué falta.', de: [{ que: 'registros' }], op: [
    { t: 'Los que usa la app', d: 'Ocho pesajes y diez días de comida en tres semanas.', r: [] }, { t: 'Diez días de los últimos catorce', d: 'Con peso y comida, además de lo anterior.', r: [{ que: 'registros', n: 10 }] }, { t: 'Doce de los últimos catorce', d: 'Solo con un seguimiento casi completo.', r: [{ que: 'registros', n: 12 }] }] },
  { t: 'Antes de bajar comida', q: 'Si hay que gastar más de lo que se come.', de: [{ que: 'pasos' }], op: [
    { t: 'Ajustar la dieta', d: 'Los pasos quedan como alternativa.', r: [] }, { t: 'Subir los pasos', d: 'Primero más pasos; la dieta, si no basta.', r: [{ que: 'pasos' }] }] },
  { t: 'Cuándo está parado un ejercicio', q: 'Sesiones seguidas sin mejorar la mejor serie.', de: [{ que: 'parado' }], op: [
    { t: 'Tres sesiones', d: 'Lo que usa la app.', r: [] }, { t: 'Cuatro', d: 'Da un margen más.', r: [{ que: 'parado', n: 4 }] }, { t: 'Seis', d: 'Solo estancamientos largos.', r: [{ que: 'parado', n: 6 }] }] },
  { t: 'Cuánto dura un bloque', q: 'Para los borradores de rutina que prepara la app.', de: [{ que: 'bloque' }], op: [
    { t: 'Según su nivel', d: 'Seis semanas; con descarga si no es principiante.', r: [] }, { t: 'Cuatro semanas', d: 'Tres de trabajo y una de descarga.', r: [{ que: 'bloque', n: 4 }] }, { t: 'Ocho semanas', d: 'Siete de trabajo y una de descarga.', r: [{ que: 'bloque', n: 8 }] }] },
  { t: 'Con cuánta seguridad proponer', q: 'Con menos, la opción sigue ahí, pero no va marcada.', de: [{ que: 'confianza' }], op: [
    { t: 'Siempre que haya motivo', d: 'Te dice en cada caso cuánta confianza tiene.', r: [] }, { t: 'Media o alta', d: 'Deja fuera lo que se apoya en pocos datos.', r: [{ que: 'confianza', n: 1 }] }, { t: 'Solo alta', d: 'Verás muchas menos propuestas.', r: [{ que: 'confianza', n: 2 }] }] },
]
const AVISOS: Que[] = ['cuestionario', 'revision', 'registros', 'tras', 'vence', 'cobro']
const mismas = (a: Va[], b: Va[]) => a.length === b.length && a.every((q) => b.some((z) => z.que === q.que && z.n === q.n && (z.de ?? '') === (q.de ?? '')))

/** Primera vez, o para repasarlos: seis criterios y los avisos que quiere encontrarse escritos. Hasta «Guardar» no cambia nada, y el resumen dice exactamente qué va a cambiar. */
export function Criterios({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), rs = d.reglas, deP = (p: Pregunta) => rs.filter((r) => r.activa && p.de.some((q) => q.que === r.que)), ini = PREGUNTAS.map((p) => p.op.findIndex((o) => mismas(o.r, deP(p)))), [n, ponN] = useState(0), [v, pon] = useState<number[]>(ini), [av, ponAv] = useState<Que[]>(AVISOS.filter((q) => flujoDe(d.flujos, q).activo)), [ocupado, ocupa] = useState(false)
  const p = PREGUNTAS[n], fin = n > PREGUNTAS.length, cambian = PREGUNTAS.flatMap((q, i) => v[i] !== ini[i] && v[i]! >= 0 ? [{ q, o: q.op[v[i]!]!, i }] : []), avisos = AVISOS.filter((q) => av.includes(q) !== flujoDe(d.flujos, q).activo)
  const guarda = async () => {
    ocupa(true); let bien = true
    for (const { q, o } of cambian) { const deben = [...o.r]; for (const r of rs.filter((z) => q.de.some((k) => k.que === z.que))) { const i = deben.findIndex((z) => z.que === r.que && (z.de ?? '') === (r.de ?? '')), { id, ...resto } = r; if (i < 0) { if (r.activa) bien = await d.guardar('regla', id, null, { ...resto, activa: false }) && bien } else bien = await d.guardar('regla', id, null, { ...resto, ...deben.splice(i, 1)[0]!, activa: true }) && bien } for (const r of deben) bien = await d.guardar('regla', nuevoId(), null, { ...r, activa: true, creada: new Date().toISOString() }) && bien }
    for (const q of avisos) { const { solo: _s, autorizado: _a, ...z } = flujoDe(d.flujos, q) as ReturnType<typeof flujoDe> & { id?: string }; delete z.id; bien = await d.guardar('flujo', `flujo-${q}`, null, { ...z, activo: av.includes(q), solo: false }) && bien }
    ocupa(false); if (bien) { avisar('Criterios guardados. Ya cuentan en las propuestas.'); cerrar() }
  }
  return <Dialogo titulo={fin ? 'Así queda' : p ? p.t : 'Avisos que quieres encontrar escritos'} cerrar={cerrar}><div className="pila criterios">
    <div className="avance-cuest" role="progressbar" aria-label="Avance" aria-valuemin={1} aria-valuemax={PREGUNTAS.length + 2} aria-valuenow={n + 1}><i style={{ width: `${((n + 1) / (PREGUNTAS.length + 2)) * 100}%` }} /></div>
    {p ? <><p className="suave">{p.q}{ini[n]! < 0 && ' Ahora tienes otra cosa puesta a mano: si no eliges, se queda.'}</p><div className="opciones" role="group" aria-label={p.t}>{p.op.map((o, i) => <button key={o.t} type="button" aria-pressed={v[n] === i} onClick={() => pon(v.map((q, k) => k === n ? i : q))}><b>{o.t}</b><span className="suave chica">{o.d}</span></button>)}</div></>
      : !fin ? <><p className="suave">Cuando a alguien le toque, lo tendrás en el Radar ya redactado. Los envías tú: nada sale solo.</p><ul className="lista">{AVISOS.map((q) => <li key={q}><label className="marcar"><input type="checkbox" checked={av.includes(q)} onChange={(e) => ponAv(e.target.checked ? [...av, q] : av.filter((z) => z !== q))} /><i /><span><b>{FLUJOS[q].t}</b><br /><span className="suave chica">{FLUJOS[q].cuando(flujoDe(d.flujos, q).dias)}</span></span></label></li>)}</ul></>
      : cambian.length + avisos.length ? <><p className="suave">Solo cambia esto. Lo demás sigue como estaba.</p><ul className="lista">{cambian.map(({ q, o }) => <li key={q.t}><b>{q.t}</b><br /><span className="suave chica">{o.r.length ? o.r.map((r) => diceRegla({ ...r, activa: true, creada: '' })).join('. ') : `${o.t}. ${o.d}`}</span></li>)}{avisos.map((q) => <li key={q}><b>{FLUJOS[q].t}</b><br /><span className="suave chica">{av.includes(q) ? 'Se prepara; lo envías tú.' : 'Deja de prepararse.'}</span></li>)}</ul></> : <p>No has cambiado nada. Todo sigue como estaba.</p>}
    <div className="fila">{n > 0 && <button type="button" className="boton" onClick={() => ponN(n - 1)}>Atrás</button>}{fin ? <button type="button" className="boton principal crece" disabled={ocupado} onClick={() => cambian.length + avisos.length ? void guarda() : cerrar()}>{cambian.length + avisos.length ? 'Guardar criterios' : 'Cerrar'}</button> : <button type="button" className="boton principal crece" onClick={() => ponN(n + 1)}>Siguiente</button>}</div></div></Dialogo>
}
