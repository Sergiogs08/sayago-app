import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { signo } from '../dominio/analisis.ts'
import { lineas } from '../dominio/efecto.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { cuentas, DECIDE, describe, finPrueba, medir, MIRA, partida, pruebas, type Mira, type Opcion, type Prueba } from '../dominio/laboratorio.ts'
import { PRUEBA } from '../dominio/notas.ts'
import { MUSCULOS, type Musculo } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Dialogo, Fecha, Segmento } from '../ui/piezas.tsx'
import './laboratorio.css'

const nombre = (m: Musculo) => MUSCULOS[m].nombre, LETRA = ['A', 'B', 'C']
type Num = Exclude<keyof Opcion, 'musculo'>
/** Lo que se puede mover en cada opción, con pasos que tienen sentido */
const MANDOS: { k: Num; t: string; u: string; paso: number; min: number; max: number; de: number; plan: 'dieta' | 'rutina' | '' }[] = [
  { k: 'kcal', t: 'Energía', u: 'kcal al día', paso: 50, min: -1000, max: 1000, de: 0, plan: 'dieta' }, { k: 'p', t: 'Proteína', u: 'g al día', paso: 5, min: -100, max: 100, de: 0, plan: 'dieta' }, { k: 'g', t: 'Grasa', u: 'g al día', paso: 5, min: -80, max: 80, de: 0, plan: 'dieta' },
  { k: 'pasos', t: 'Pasos', u: 'al día', paso: 500, min: -10000, max: 10000, de: 0, plan: '' }, { k: 'cardio', t: 'Cardio', u: 'kcal por semana', paso: 100, min: -3000, max: 3000, de: 0, plan: '' },
  { k: 'volumen', t: 'Series', u: '% de las actuales', paso: 10, min: 0, max: 200, de: 100, plan: 'rutina' }, { k: 'dias', t: 'Días de entreno', u: 'por semana', paso: 1, min: 1, max: 7, de: 0, plan: 'rutina' }, { k: 'rir', t: 'RIR medio', u: '', paso: 0.5, min: 0, max: 5, de: 0, plan: 'rutina' }, { k: 'semanas', t: 'Duración', u: 'semanas', paso: 1, min: 1, max: 12, de: 4, plan: '' }]

export function Laboratorio() {
  const { x, d } = useSujeto(), ref = hoy(), b = partida(x, d.ejercicios, d.alimentos, ref), [os, pon] = useState<Opcion[]>([{ semanas: 4 }, { semanas: 4 }]), [prueba, probar] = useState<Opcion | null>(null), [una, elige] = useState('0')
  const base = (k: Num) => k === 'dias' ? b.dias : k === 'rir' ? Math.round((b.rir ?? 2) * 2) / 2 : MANDOS.find((m) => m.k === k)!.de, mueve = (i: number, k: Num, dir: number) => pon(os.map((o, j) => { if (j !== i) return o; const m = MANDOS.find((q) => q.k === k)!, v = Math.max(m.min, Math.min(m.max, Math.round(((o[k] ?? base(k)) + dir * m.paso) * 10) / 10)); if (v === base(k) && k !== 'semanas' && (k !== 'rir' || o.rir !== undefined)) { const { [k]: _, ...r } = o; return r as Opcion } return { ...o, [k]: v } }))
  const mandos = MANDOS.filter((m) => m.plan === 'dieta' ? b.kcal !== null : m.plan === 'rutina' ? b.series > 0 : true), ahora = cuentas(b, { semanas: 1 }, x.ficha.volumen), cs = os.map((o) => cuentas(b, o, x.ficha.volumen)), filas = [...new Set([ahora, ...cs].flatMap((c) => c.map((q) => q.t)))]
  const c0 = (t: string) => ahora.find((q) => q.t === t)?.v, texto = (o: Opcion, k: Num, u: string) => { const v = o[k], rel = !['volumen', 'dias', 'rir', 'semanas'].includes(k); return v === undefined ? rel ? 'Igual' : k === 'volumen' ? '100 %' : k === 'rir' ? 'Igual' : num(base(k), 1) : rel ? signo(v, 0) : k === 'volumen' ? `${num(v, 0)} %` : num(v, 1) + (k === 'semanas' ? ` ${u}` : '') }
  // De lo que supone, solo se enseña lo que cambia o pide una mirada; el resto, si se quiere ver
  const cambian = filas.filter((t) => cs.some((c) => c.find((q) => q.t === t)?.v !== c0(t)) || cs.some((c) => c.find((q) => q.t === t)?.ojo)), movida = os.some((o) => Object.keys(o).some((k) => k !== 'semanas' && k !== 'musculo')), iguales = filas.filter((t) => !cambian.includes(t))
  const fila = (t: string) => <div key={t} className="labo-fila res"><span>{t}</span>{[ahora, ...cs].map((c, i) => { const q = c.find((z) => z.t === t); return <span key={i} className={!i ? 'suave' : q?.v === c0(t) ? 'igual' : ''}>{q?.v ?? ''}{i > 0 && q?.ojo && <em>Revísalo</em>}</span> })}</div>
  return <section className="pila labo"><header><h2>Laboratorio</h2><p className="suave">Compara opciones sobre su plan de esta semana antes de decidir. Son cuentas, no predicciones, y no cambian nada.</p></header>
    <div className="labo-elige"><Segmento nombre="Opción a la vista" v={una} op={os.map((_, i) => [String(i), `Opción ${LETRA[i]}`])} alCambiar={elige} /></div>
    <div className="labo-tabla" data-ve={una} style={{ ['--n' as string]: os.length }} role="group" aria-label="Opciones">
      <div className="labo-fila cab"><span /><b>Ahora</b>{os.map((_, i) => <b key={i}>Opción {LETRA[i]}</b>)}</div>
      {mandos.map((m) => <div key={m.k} className="labo-fila"><span>{m.t}<small className="suave">{m.u}</small></span><span className="suave num">{m.k === 'kcal' ? num(b.kcal!, 0) : m.k === 'p' ? num(b.p!, 0) : m.k === 'g' ? num(b.g!, 0) : m.k === 'pasos' ? b.pasos === null ? 'Sin datos' : num(b.pasos, 0) : m.k === 'cardio' ? b.cardio === null ? 'Sin datos' : num(b.cardio, 0) : m.k === 'volumen' ? num(b.series, 0) : m.k === 'semanas' ? '' : m.k === 'rir' ? b.rir === null ? 'Sin datos' : num(b.rir, 1) : num(base(m.k), 1)}</span>
        {os.map((o, i) => <span key={i} className="labo-mando"><button type="button" aria-label={`Bajar ${m.t.toLowerCase()} en la opción ${LETRA[i]}`} onClick={() => mueve(i, m.k, -1)}>−</button><b className={'num' + (o[m.k] === undefined || (m.k === 'semanas') ? '' : ' movido')}>{texto(o, m.k, m.u)}</b><button type="button" aria-label={`Subir ${m.t.toLowerCase()} en la opción ${LETRA[i]}`} onClick={() => mueve(i, m.k, 1)}>+</button></span>)}</div>)}
      {b.series > 0 && <div className="labo-fila"><span>Mover solo un músculo</span><span />{os.map((o, i) => <select key={i} className="labo-musculo" aria-label={`Músculo de la opción ${LETRA[i]}`} value={o.musculo ?? ''} onChange={(e) => pon(os.map((q, j) => { if (j !== i) return q; const { musculo: _, ...r } = q; return e.target.value ? { ...r, musculo: e.target.value as Musculo } : r }))}><option value="">Todos</option>{(Object.keys(b.musculos) as Musculo[]).map((m) => <option key={m} value={m}>{nombre(m)}</option>)}</select>)}</div>}
      <h3>Qué supone</h3>
      {!movida && <p className="suave labo-nada">Mueve una cifra y aquí verás qué cambia.</p>}
      {cambian.map(fila)}
      {iguales.length > 0 && <details className="labo-igual"><summary>{iguales.length === 1 ? 'Una cuenta no cambia' : `${iguales.length} cuentas no cambian`}</summary>{iguales.map(fila)}</details>}
      <div className="labo-fila"><span /><span />{os.map((o, i) => <button key={i} type="button" className="boton chico" disabled={Object.keys(o).filter((k) => k !== 'semanas' && k !== 'musculo').length === 0} onClick={() => probar(o)}>Probar {LETRA[i]}</button>)}</div>
    </div>
    <div className="fila envuelve">{os.length < 3 ? <button type="button" className="enlace" onClick={() => { pon([...os, { semanas: 4 }]); elige('2') }}>Añadir opción C</button> : <button type="button" className="enlace" onClick={() => { pon(os.slice(0, 2)); if (una === '2') elige('0') }}>Quitar opción C</button>}<button type="button" className="enlace" onClick={() => pon(os.map(() => ({ semanas: 4 })))}>Empezar de cero</button></div>
    <p className="suave chica">«Revísalo» aparece por debajo de 24 kcal, 1,4 g de proteína o 0,6 g de grasa por kilo, con sesiones de más de 28 series o cien minutos, o fuera del rango de series que pusiste en su ficha.{!b.mantiene && ' Aún no hay datos para estimar lo que gasta.'}</p>
    <Pruebas />
    {prueba && <Nueva o={prueba} cerrar={() => probar(null)} />}
  </section>
}
function Nueva({ o, cerrar }: { o: Opcion; cerrar: () => void }) {
  const { x, d } = useSujeto(), { avisar } = useMarco(), ref = hoy(), que = describe(o, nombre), [h, ponH] = useState(''), [mira, ponM] = useState<Mira>(o.kcal || o.pasos || o.cardio || o.p ? 'peso' : 'fuerza'), [ini, ponI] = useState(ref), [ya, ponYa] = useState(false)
  const guardar = async () => { if (ya || !h.trim()) return; ponYa(true); const p: Prueba = { hipotesis: h.trim(), opcion: o, que, mira, inicio: ini, resultado: '', decision: '' }; if (await d.guardar('nota', PRUEBA + nuevoId(), x.id, { texto: JSON.stringify(p), at: new Date().toISOString() })) { avisar(`Prueba anotada. Se mira el ${corta(finPrueba(p))}.`); cerrar() } else ponYa(false) }
  return <Dialogo titulo="Anotar la prueba" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void guardar() }}><p><b>{que}</b>, durante {o.semanas} {o.semanas === 1 ? 'semana' : 'semanas'}.</p>
    <label className="campo"><span>Qué esperas que pase, y por qué</span><textarea required maxLength={900} value={h} onChange={(e) => ponH(e.target.value)} /></label>
    <label className="campo"><span>En qué te vas a fijar</span><select value={mira} onChange={(e) => ponM(e.target.value as Mira)}>{Object.entries(MIRA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    <Fecha etiqueta="Empieza el" min={sumar(ref, -60)} max={sumar(ref, 60)} v={ini} alCambiar={(f) => { if (f) ponI(f) }} />
    <p className="suave chica">Queda en tus notas privadas. Para que {x.ficha.nombre.split(' ')[0]} lo haga, cambia su plan y apruébalo tú.</p><button className="boton principal" disabled={ya || !h.trim()}>Anotar prueba</button></form></Dialogo>
}
function Pruebas() {
  const { x } = useSujeto(), ps = pruebas(x.notas); if (!ps.length) return null
  return <section className="pila junta"><h2>Pruebas</h2><ul className="lista">{ps.map((p) => <li key={p.id}><Una p={p} /></li>)}</ul></section>
}
const SUYAS: Record<Mira, string[]> = { peso: ['Ritmo de peso', 'Dieta completa', 'Hambre'], fuerza: ['Marcas', 'Series', 'RIR medio'], adherencia: ['Entrenos', 'Dieta completa'], fatiga: ['Energía', 'Sueño', 'RIR medio'] }
function Una({ p }: { p: Prueba & { id: string } }) {
  const { x, d } = useSujeto(), { avisar } = useMarco(), ref = hoy(), fin = finPrueba(p), hecha = fin <= ref, e = medir(x, p, ref, d.ejercicios), ls = e ? lineas(e) : [], [res, ponR] = useState(p.resultado), [ya, ponYa] = useState(false)
  const cierra = async (c: Partial<Prueba>) => { const { id, ...q } = p; ponYa(true); if (await d.guardar('nota', id, x.id, { texto: JSON.stringify({ ...q, ...c }), at: new Date().toISOString() })) avisar('Guardado.'); ponYa(false) }
  return <details className="memoria" open={hecha && !p.decision}><summary><span><b>{p.que}</b><span className="suave chica">{corta(p.inicio)} a {corta(fin)}. {p.decision ? DECIDE[p.decision] : hecha ? 'Toca decidir' : ref < p.inicio ? 'Sin empezar' : 'En marcha'}</span></span></summary><div className="pila junta">
    <p><b>Qué se esperaba.</b> {p.hipotesis}</p>
    {e ? <><table className="tabla antes-ahora"><thead><tr><th><span className="oculto">Dato</span></th><th>Antes</th><th>Durante</th></tr></thead><tbody>{[...ls].sort((a, b) => Number(SUYAS[p.mira].includes(b.t)) - Number(SUYAS[p.mira].includes(a.t))).map((l) => <tr key={l.t} className={SUYAS[p.mira].includes(l.t) ? 'mira-esto' : ''}><th scope="row">{l.t}</th><td>{l.antes}</td><td>{l.ahora}</td></tr>)}</tbody></table><p className="suave chica">Lo primero es en lo que quedaste en fijarte. Comparar dos periodos no demuestra la causa. {e.limites.join(' ')}</p></> : <p className="suave chica">Aún no ha pasado una semana desde que empezó.</p>}
    {p.decision ? <p><b>Resultado.</b> {p.resultado}</p> : e && <><label className="campo"><span>Qué ha pasado</span><textarea rows={2} maxLength={900} value={res} onChange={(q) => ponR(q.target.value)} /></label><div className="fila envuelve">{(Object.keys(DECIDE) as (keyof typeof DECIDE)[]).map((k) => <button key={k} type="button" className="boton chico" disabled={ya || !res.trim()} onClick={() => void cierra({ resultado: res.trim(), decision: k })}>{DECIDE[k]}</button>)}</div></>}
  </div></details>
}
