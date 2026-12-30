import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, diaSemana, DIAS, hoy, sumar } from '../dominio/fechas.ts'
import { citas, conPlan, diaDe, diceNo, porDia, reparte, trabajo, TRABAJO, type ClaseTrabajo, type Tarea } from '../dominio/trabajo.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo, Segmento } from '../ui/piezas.tsx'

const CLASES = Object.keys(TRABAJO) as ClaseTrabajo[]
/** El trabajo que ya se sabe que viene, para no encontrárselo junto. No calcula horas: cuenta cosas. */
export function Previsto() {
  const d = useDatos(), ref = hoy(), [n, pon] = useState<'7' | '14' | '30'>('7'), [dia, elige] = useState(''), [abre, abrir] = useState(false), ts = trabajo(d.atletas, ref, +n), fs = Array.from({ length: +n }, (_, i) => sumar(ref, i)), de = (f: string) => ts.filter((t) => t.fecha === f), tope = Math.max(1, ...fs.map((f) => de(f).length)), mandan = d.atletas.filter(conPlan), junto = porDia(mandan), pico = Math.max(...junto), dp = junto.indexOf(pico) + 1, prox = Array.from({ length: 7 }, (_, i) => sumar(ref, i)).find((f) => diaSemana(f) === dp)!, { espera, no } = citas(d.atletas, prox), ve = dia && fs.includes(dia) ? dia : fs.find((f) => de(f).length) ?? ref, suyas = de(ve)
  const cuenta = CLASES.flatMap((c) => { const k = ts.filter((t) => t.clase === c).length; return k ? [`${k} ${TRABAJO[c][k === 1 ? 0 : 1]}`] : [] })
  return <section className="pila previsto"><div className="fila entre envuelve"><h2>Lo que viene</h2><Segmento nombre="Cuántos días" v={n} op={[['7', '7 días'], ['14', '14 días'], ['30', '30 días']]} alCambiar={(v) => { pon(v); elige('') }} /></div>
    <p className="suave">{cuenta.length ? `${cuenta.join(', ')}.` : 'Nada previsto en estos días.'} <span className="chica">Sin contar mensajes ni vídeos, que no se pueden prever.</span></p>
    {ts.length > 0 && <><ol className="previsto-dias" data-n={n}>{fs.map((f) => { const k = de(f).length, w = (new Date(f + 'T12:00').getDay() + 6) % 7; return <li key={f}><button type="button" aria-pressed={f === ve} aria-label={`${DIAS[w]} ${corta(f)}: ${k} ${k === 1 ? 'tarea' : 'tareas'}`} disabled={!k} onClick={() => elige(f)}><span className="num">{k || ''}</span><i style={{ height: `${(k / tope) * 100}%` }} /><small>{n === '30' ? Number(f.slice(8)) : <>{f === ref ? 'Hoy' : DIAS[w]!.slice(0, 3)}<b>{Number(f.slice(8))}</b></>}</small></button></li> })}</ol>
      <div className="pila junta" aria-live="polite"><h3>{ve === ref ? 'Hoy' : `${DIAS[(new Date(ve + 'T12:00').getDay() + 6) % 7]}, ${corta(ve)}`}</h3><div className="previsto-grupos">{CLASES.map((c) => { const q = suyas.filter((t) => t.clase === c); return q.length ? <Grupo key={ve + c} c={c} ts={q} hoy={ve === ref} /> : null })}</div></div></>}
    {mandan.length > 3 && pico > mandan.length / 2 && <div className="previsto-nota"><p>{pico === mandan.length ? `Tus ${pico} clientes con plan tienen` : `${pico} de tus ${mandan.length} clientes con plan tienen`} la revisión el {DIAS[dp - 1]!.toLowerCase()}. <button type="button" className="enlace" onClick={() => abrir(true)}>Repartirlas en más días</button></p>{no.length > 0 && <p className="suave chica">{prox === ref ? 'Hoy' : `El ${corta(prox)}`} {espera.length === 1 ? 'se espera 1' : `se esperan ${espera.length}`}. {diceNo(no)}</p>}</div>}
    {abre && <Repartir cerrar={() => abrir(false)} />}
  </section>
}
const TOPE = 6
/** Una clase de trabajo del día. Con muchas no se lista a todos de entrada: tapaban el resto. */
function Grupo({ c, ts, hoy: es }: { c: ClaseTrabajo; ts: Tarea[]; hoy: boolean }) {
  const llegadas = c === 'revision' ? ts.filter((t) => t.que.startsWith('Responder')) : [], faltan = c === 'revision' ? ts.filter((t) => !t.que.startsWith('Responder')) : []
  // la misma persona puede tener una por contestar y otra por mandar: juntas parecía un nombre repetido
  const trozos: [string | null, Tarea[]][] = llegadas.length && faltan.length ? [['Por responder', llegadas], [es ? 'Aún no la han enviado' : 'Por llegar', faltan]] : [[null, ts]]
  return <div className="previsto-grupo"><div className="fila entre envuelve"><p><b className="num">{ts.length}</b> {TRABAJO[c][ts.length === 1 ? 0 : 1]}</p>{es && llegadas.length > 1 && <Link className="boton chico" href="/equipo/revisar">Revisar {llegadas.length} seguidas</Link>}</div>
    {trozos.map(([t, xs]) => <Nombres key={t ?? ''} t={t} ts={xs} mudo={c === 'revision' || (ts.length > 1 && ts.every((q) => q.que === ts[0]!.que))} />)}</div>
}
function Nombres({ t, ts, mudo }: { t: string | null; ts: Tarea[]; mudo: boolean }) {
  const [todo, ver] = useState(false), k = ts.length, xs = todo || k <= TOPE + 1 ? ts : ts.slice(0, TOPE)
  return <>{t && <h4 className="suave chica previsto-trozo">{t}, {k}</h4>}<ul className="previsto-lista">{xs.map((q, i) => <li key={q.id + i}><Link href={q.ir}><b>{q.quien}</b>{!mudo && <span className="suave chica">{q.que}</span>}</Link></li>)}</ul>{k > xs.length && <button type="button" className="enlace" onClick={() => ver(true)}>{k - xs.length} más</button>}</>
}
/** Cambiar el día de revisión de varios a la vez: se ve quién se mueve antes de aplicarlo, y se puede deshacer */
function Repartir({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [todos, conTodos] = useState(false), sin = d.atletas.filter((x) => !conPlan(x)), xs = todos ? d.atletas : d.atletas.filter(conPlan), hay = porDia(xs), [ds, pon] = useState(() => hay.flatMap((n, i) => n ? [i + 1] : [])), [ocupado, ocupa] = useState(false), mv = reparte(xs, ds), queda = porDia(xs); for (const m of mv) { queda[m.de - 1]!--; queda[m.a - 1]!++ }
  const aplica = async () => {
    ocupa(true); const hechos: { id: string; de: number | undefined }[] = []
    try { for (const m of mv) { const f = d.expediente(m.x.id)!.ficha; if (await d.guardar('atleta', m.x.id, m.x.id, { ...f, diaRevision: m.a })) hechos.push({ id: m.x.id, de: f.diaRevision }) } } finally { ocupa(false) }
    cerrar(); avisar(hechos.length === mv.length ? `Cambiado el día de ${hechos.length} ${hechos.length === 1 ? 'persona' : 'personas'}.` : `Cambiado el día de ${hechos.length} de ${mv.length}.`, { texto: 'Deshacer', hacer: () => void (async () => { for (const h of hechos) { const { diaRevision: _, ...f } = d.expediente(h.id)!.ficha; await d.guardar('atleta', h.id, h.id, { ...f, ...(h.de !== undefined && { diaRevision: h.de }) }) } })() })
  }
  return <Dialogo titulo="Repartir las revisiones" cerrar={cerrar}><div className="pila"><p className="suave">Elige los días en los que quieres recibirlas. Se mueve a las menos personas posible.</p>
    <div className="reparte-dias" role="group" aria-label="Días de revisión">{DIAS.map((t, i) => { const si = ds.includes(i + 1); return <button key={t} type="button" aria-pressed={si} aria-label={`${t}: ${queda[i]}`} onClick={() => pon(si ? ds.filter((q) => q !== i + 1) : [...ds, i + 1])}><span>{t.slice(0, 3)}</span><b className="num">{ds.length ? queda[i] : hay[i]}</b></button> })}</div>
    {sin.length > 0 && <label className="marcar"><input type="checkbox" checked={todos} onChange={() => conTodos(!todos)} /><i /><span>Contar también a quien aún no tiene plan<br /><span className="suave chica">{sin.length > 3 ? `${sin.length} personas` : sin.map((x) => `${x.ficha.nombre}, ${DIAS[diaDe(x) - 1]!.toLowerCase()}`).join('; ')}. Todavía no envían revisión.</span></span></label>}
    {!ds.length ? <p className="suave">Elige al menos un día.</p> : mv.length ? <div className="pila junta"><h3>{mv.length === 1 ? 'Cambia una persona' : `Cambian ${mv.length} personas`}</h3><ul className="lista reparte-lista">{mv.map((m) => <li key={m.x.id}><b>{m.x.ficha.nombre}</b><span className="suave chica">{DIAS[m.de - 1]} a {DIAS[m.a - 1]!.toLowerCase()}</span></li>)}</ul><p className="suave chica">Verán su nuevo día en la app. No se les envía ningún mensaje: avísales tú.</p></div> : <p className="suave">Ya están repartidas así.</p>}
    <button type="button" className="boton principal lleno" disabled={!mv.length || ocupado} onClick={() => void aplica()}>Cambiar el día</button></div></Dialogo>
}
