import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { textoSerie } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
import type { Criterio as C, Ejercicio, Rutina } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Dialogo, Segmento } from '../ui/piezas.tsx'
import { adn, formaDe, seSale } from './adn.ts'
import { cerradas, criterioDe, historia, lecturas, type Fila } from './calculo.ts'

const DE = { ejercicio: 'puesto para este ejercicio', cliente: 'puesto para este cliente', general: 'tu criterio general', serie: 'el que trae la app' } as const
export const enFrase = (c: C) => `${c.sesiones} sesiones, ${c.caida} ${c.caida === 1 ? 'repetición' : 'repeticiones'} de caída y RIR ${c.rir}`
/** Cambia el criterio y elige a qué se aplica. Va en el espacio privado del preparador: se guarda en su cuenta, vale en todos sus dispositivos y el cliente no lo ve */
function Editar({ ej, cerrar }: { ej?: Ejercicio; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), ya = criterioDe(d.plantillas, x.id, ej?.id), [c, pon] = useState(ya.c), [a, ponA] = useState<'ejercicio' | 'cliente' | 'general'>(ya.de === 'serie' ? 'general' : ya.de)
  const nom = x.ficha.nombre.split(' ')[0]!, de = (q: typeof a) => d.plantillas.find((p) => p.tipo === 'criterio' && (q === 'general' ? !p.para : p.para?.atletaId === x.id && (q === 'cliente' ? !p.para.ejercicioId : p.para.ejercicioId === ej?.id))), este = de(a)
  const guardar = async () => { if (await d.guardar('plantilla', este?.id ?? nuevoId(), null, { tipo: 'criterio', nombre: 'Criterio de revisión', creada: hoy(), criterio: c, ...(a !== 'general' && { para: { atletaId: x.id, ...(a === 'ejercicio' && { ejercicioId: ej!.id }) } }) })) { avisar('Criterio guardado.'); cerrar() } }
  const quitar = async () => { if (este && await d.borrar('plantilla', este.id)) { avisar('Criterio quitado.'); cerrar() } }
  return <Dialogo titulo="Tu criterio" cerrar={cerrar}>
    <p className="suave">Cuándo quieres que un ejercicio te llame la atención. Es una regla para mirar: no cambia el plan de nadie.</p>
    <div className="pila junta"><h3>Sesiones seguidas</h3><Segmento nombre="Sesiones" v={String(c.sesiones)} op={[['3', '3'], ['4', '4'], ['5', '5']]} alCambiar={(q) => pon({ ...c, sesiones: +q as C['sesiones'] })} /></div>
    <div className="pila junta"><h3>Repeticiones de menos, con el mismo peso</h3><Segmento nombre="Caída" v={String(c.caida)} op={[['1', '1'], ['2', '2'], ['3', '3']]} alCambiar={(q) => pon({ ...c, caida: +q as C['caida'] })} /></div>
    <div className="pila junta"><h3>Todas las series al límite</h3><Segmento nombre="RIR" v={String(c.rir)} op={[['0', 'RIR 0'], ['1', 'RIR 1 o menos'], ['2', 'RIR 2 o menos']]} alCambiar={(q) => pon({ ...c, rir: +q as C['rir'] })} /></div>
    <div className="pila junta"><h3>Para quién</h3><Segmento nombre="Para quién" v={a} op={ej ? [['general', 'Todos'], ['cliente', `Solo ${nom}`], ['ejercicio', 'Este ejercicio']] : [['general', 'Todos'], ['cliente', `Solo ${nom}`]]} alCambiar={ponA} /></div>
    <button type="button" className="boton principal lleno" onClick={() => void guardar()}>Guardar criterio</button>{este && <button type="button" className="boton lleno" onClick={() => void quitar()}>{a === 'general' ? 'Volver al de la app' : 'Quitar este criterio'}</button>}
  </Dialogo>
}
export function CriterioEjercicio({ ej, filas }: { ej: Ejercicio; filas: Fila[] }) {
  const { d, x } = useSujeto(), [abre, pon] = useState(false), { c, de } = criterioDe(d.plantillas, x.id, ej.id)
  return <section className="pila junta"><div className="fila entre"><h2>Con tu criterio</h2><button type="button" className="enlace" onClick={() => pon(true)}>Cambiar</button></div><ul className="lecturas">{lecturas(filas, c).map((l) => <li key={l.t} data-tono={l.tono}>{l.t}</li>)}</ul><p className="suave chica">{enFrase(c)}: {DE[de]}. Lo ves solo tú.</p>{abre && <Editar ej={ej} cerrar={() => pon(false)} />}</section>
}
const GRUPOS = [['margen', 'Con margen para subir'], ['clavado', 'Sin moverse, con el mismo peso'], ['cae', 'Perdiendo repeticiones'], ['limite', 'Siempre al límite']] as const
/** Sus últimas sesiones de un vistazo; en naranja, las que miran tu criterio */
const Chispa = ({ f, n }: { f: Fila[]; n: number }) => { const v = f.map((q) => q.valor), a = Math.min(...v), b = Math.max(...v); return <span className="chispa" aria-hidden="true">{v.map((q, i) => <i key={f[i]!.id} className={i >= v.length - n ? 'hoy' : ''} style={{ height: `${b > a ? 35 + (q - a) / (b - a) * 65 : 70}%` }} />)}</span> }
/** Coach DNA de un cliente: qué ejercicios pide mirar tu criterio y en qué se sale su plan de tu forma de programar */
export function CoachDna() {
  const { d, x, base } = useSujeto(), [abre, pon] = useState(false), ref = hoy(), { c, de } = criterioDe(d.plantillas, x.id)
  const avisos = useMemo(() => { const ss = cerradas(x.sesiones, ref), ids = [...new Set(ss.flatMap((s) => s.filas.map((q) => q.ejercicioId)))], en = new Set(x.rutina?.contenido.dias.flatMap((q) => q.items.map((i) => i.ejercicioId))); return ids.filter((id) => en.has(id)).flatMap((id) => { const e = d.ejercicios.get(id); if (!e) return []; const f = historia(ss, e, x).filas, l = lecturas(f, criterioDe(d.plantillas, x.id, id).c).find((q) => q.que); return l ? [{ e, l, f: f.slice(-8) }] : [] }) }, [x, d.ejercicios, d.plantillas, ref])
  const mio = useMemo(() => adn(d.atletas, d.ejercicios), [d.atletas, d.ejercicios]), suya = x.rutina ? formaDe(x.rutina.contenido as Rutina, d.ejercicios) : null, sale = mio && suya ? seSale(mio, suya) : [], n = (v: number, k = 0) => num(v, k), alto = mio ? Math.max(...Object.values(mio.f.regiones), 1) : 1
  return <><section className="pila"><div className="fila entre"><div><h2>Coach DNA</h2><p className="suave chica">{enFrase(c)}: {DE[de]}.</p></div><button type="button" className="boton chico" onClick={() => pon(true)}>Cambiar</button></div>
    {avisos.length ? GRUPOS.map(([que, t]) => { const g = avisos.filter((q) => q.l.que === que); return g.length > 0 && <div key={que} className="pila junta"><h3>{t}</h3><ul className="lista">{g.map(({ e, l, f }) => <li key={e.id}><Link href={`${base}/progreso/${e.id}`} className="fila-boton" aria-label={`${e.nombre}. ${l.t}`}><span className="crece"><b>{e.nombre}</b><br /><span className="chica suave num">{textoSerie(f.at(-1)!.mejor, e)}{f.at(-1)!.mejor.rir !== null && `, RIR\u00a0${f.at(-1)!.mejor.rir}`}</span></span><Chispa f={f} n={criterioDe(d.plantillas, x.id, e.id).c.sesiones} /></Link></li>)}</ul></div> }) : <p className="suave">Nada que revisar en su rutina con tu criterio.</p>}</section>
    <section className="pila"><header><h2>Tu forma de programar</h2><p className="suave chica">{mio ? `La media de tus ${mio.rutinas} rutinas aprobadas más recientes, una por cliente. Solo la ves tú.` : 'Aparece cuando tengas tres clientes con rutina aprobada.'}</p></header>
      {mio && <><dl className="adn"><div><dt>Días</dt><dd>{n(mio.f.dias, 1)}</dd></div><div><dt>Ejercicios por día</dt><dd>{n(mio.f.ejercicios, 1)}</dd></div><div><dt>Series por ejercicio</dt><dd>{n(mio.f.series, 1)}</dd></div><div><dt>Repeticiones</dt><dd>{n(mio.f.rep[0])}–{n(mio.f.rep[1])}</dd></div><div><dt>RIR</dt><dd>{n(mio.f.rir, 1)}</dd></div><div><dt>Descanso</dt><dd>{Math.floor(mio.f.descanso / 60)}:{String(Math.round(mio.f.descanso % 60)).padStart(2, '0')}</dd></div></dl>
        <ul className="regiones">{Object.entries(mio.f.regiones).sort((a, b) => b[1] - a[1]).map(([k, v]) => <li key={k}><span>{k}</span><i style={{ ['--v' as string]: v / alto }} />{suya && <u style={{ left: `calc(84px + (100% - 128px) * ${Math.min(1, (suya.regiones[k] ?? 0) / alto)})` }} title={`Este plan: ${n(suya.regiones[k] ?? 0)}`} />}<b className="num">{n(v)}</b></li>)}</ul><p className="suave chica">Series por semana en cada zona. {suya && `La marca clara es el plan de ${x.ficha.nombre.split(' ')[0]}.`}{mio.favoritos.length > 0 && ` Lo que más repites: ${mio.favoritos.map((q) => d.ejercicios.get(q.id)?.nombre.toLowerCase()).filter(Boolean).join(', ')}.`}</p>
        {suya && <div className="pila junta"><h3>{sale.length ? 'En qué se sale su plan de tu costumbre' : 'Su plan sigue tu costumbre'}</h3>{sale.length > 0 && <ul className="lecturas">{sale.map((t) => <li key={t} data-tono="nada">{t}.</li>)}</ul>}</div>}</>}</section>
    {abre && <Editar cerrar={() => pon(false)} />}</>
}
