import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import { agenda, convieneCorta, cumple, diaCon, semanaDe, semanaPlan, type Toca } from '../../dominio/deporte/agenda.ts'
import { FAMILIAS, mod } from '../../dominio/deporte/modalidades.ts'
import { diceRpe, resumenPauta } from '../../dominio/deporte/tramos.ts'
import { minutosDe } from '../../dominio/analisis.ts'
import { corta, DIAS, hoy, lunes, sumar } from '../../dominio/fechas.ts'
import { useSujeto } from '../../ui/contexto.tsx'
import { Trazo } from '../../ui/iconos.tsx'
import { empezar } from '../acciones.ts'
import { ponActividad, baseDe, idActividad } from './acciones.ts'
import { ElegirVariante } from './ElegirVariante.tsx'
import './deporte.css'

export const SITUA = { pendiente: 'Por hacer', 'en-curso': 'A medias', hecha: 'Hecha', 'no-hecha': 'No hecha' } as const
export const cuanto = (t: Toca) => [t.minutos ? `${t.minutos} min` : t.dia ? `${minutosDe(t.dia.items)} min` : '', t.rpe && diceRpe(t.rpe), t.dia && `${t.dia.items.length} ejercicios`].filter(Boolean).join(', ')
export const queEs = (t: Toca) => t.pauta ? resumenPauta(t.pauta, t.modalidad) : ''
/** Abre la sesión que sea: la de gimnasio en su pantalla de series, las demás en la suya */
export function useAbrir(fecha: string) {
  const { d, x } = useSujeto(), [, ir] = useLocation()
  return async (t: Toca) => { if (t.tipo === 'deporte') return ir(`/sesion/${fecha}/${encodeURIComponent(t.id)}`); const id = t.registro ?? (fecha === hoy() && t.dia ? await empezar(d, x, t.dia, t.variante?.id) : null); ir(id ? `/entreno/${id}` : '/entreno') }
}
/** Todas las sesiones del día, cada una con su hora, su estado y su botón. Acabar una no acaba las demás. */
export function DiaMulti({ fecha, sin }: { fecha: string; /** la que ya está arriba, en la portada */ sin?: string | undefined }) {
  const { d, x, soyPreparador } = useSujeto(), ts = agenda(x, fecha), abrir = useAbrir(fecha), [elige, ponE] = useState<Toca | null>(null), esHoy = fecha === hoy(), conHora = ts.some((t) => t.hora)
  const [, ir] = useLocation(), variante = (t: Toca, v: string | null) => { ponE(null); if (t.tipo === 'deporte') return void ponActividad(d, x, t.registro ?? idActividad(x, fecha, t.id), baseDe(x, t, fecha), { variante: v }); const q = t.variantes.find((z) => z.id === v); if (t.entero && (q || t.variante)) void empezar(d, x, diaCon(t.entero, q, semanaPlan(x.rutina?.contenido, fecha)), v ?? undefined).then((id) => { if (id) ir(`/entreno/${id}`) }) }
  return <section className="pila junta"><div className="fila entre"><h2>{esHoy ? 'Tus sesiones de hoy' : corta(fecha)}</h2>{!soyPreparador && esHoy && <Link href="/sesion/nueva" className="enlace">Apuntar otra</Link>}</div>
    {ts.length ? <ol className="dia-multi" data-hora={conHora || undefined}>{ts.map((t) => <li key={t.clave} data-situacion={t.situacion} data-arriba={t.clave === sin || undefined}><button type="button" className="fila-boton" onClick={() => void abrir(t)}>{conHora && <span className="hora num">{t.hora ?? ''}</span>}<span className="crece"><b>{t.nombre}</b>{t.variante && <span className="pastilla oro">{t.variante.nombre}</span>}<br /><span className="suave chica num">{[FAMILIAS[mod(t.modalidad).familia].t, cuanto(t)].filter(Boolean).join(', ')}{t.complementaria && '. Complementaria'}</span>{queEs(t) && <><br /><span className="chica que">{queEs(t)}</span></>}{t.situacion === 'pendiente' && t.sesion?.material && <><br /><span className="chica">Lleva: {t.sesion.material}</span></>}{t.situacion === 'pendiente' && t.ajuste?.motivo && !/^(Cambio de|Sesión añadida)/.test(t.ajuste.motivo) && <><br /><span className="chica aviso-si">Tu preparador: {t.ajuste.motivo}</span></>}{t.espera && <><br /><span className="chica aviso-si">Falta autorización: {t.espera}</span></>}</span><span className="estado-ses">{t.situacion === 'hecha' ? <Trazo n="bien" /> : t.situacion === 'pendiente' ? <Trazo n="delante" /> : null}<small>{SITUA[t.situacion]}</small></span></button>
      {!soyPreparador && esHoy && t.situacion === 'pendiente' && t.variantes.length > 0 && <button type="button" className="enlace" onClick={() => ponE(t)}>{t.variante ? 'Cambiar versión' : 'Elegir otra versión'}</button>}</li>)}</ol> : <p className="suave">Hoy no hay ninguna sesión.</p>}
    {elige && <ElegirVariante t={elige} porque={convieneCorta(x, fecha)} abre={elige.tipo === 'gym'} pon={(v) => variante(elige, v)} cerrar={() => ponE(null)} />}
  </section>
}
/** La semana con todo: gimnasio, carrera, agua y lo demás. Cada barra, una sesión. */
export function SemanaMulti({ f, titulo = 'Tu semana', abre = true }: { f: string; titulo?: string; abre?: boolean }) {
  const { x } = useSujeto(), l = lunes(f), dias = semanaDe(x, l), c = cumple(x, l, sumar(l, 6)), [v, ver] = useState(f), van = dias.find((q) => q.fecha === v) ?? dias[0]!
  return <section className="pila junta"><div className="fila entre"><h2>{titulo}</h2><span className="chica suave num">{c.hechas} de {c.previstas} sesiones{c.complementariasHechas > 0 && ` y ${c.complementariasHechas} más`}</span></div>
    <div className="sg-cal multi">{dias.map(({ fecha, toca }, i) => <button type="button" key={fecha} aria-current={fecha === hoy() ? 'date' : undefined} aria-pressed={fecha === v} onClick={() => ver(fecha)}><span className="oculto">{corta(fecha)}. {toca.length ? toca.map((t) => `${t.nombre}, ${SITUA[t.situacion].toLowerCase()}`).join('. ') : 'Descanso'}. </span>
      <span className="barras" aria-hidden="true">{toca.length ? toca.map((t) => <i key={t.clave} data-familia={mod(t.modalidad).familia} className={t.situacion === 'hecha' ? 'hecho' : 'plan'} style={{ ['--h' as string]: Math.min(1, 0.3 + (t.minutos ?? (t.dia ? minutosDe(t.dia.items) : 40)) / 110) }} />) : <i style={{ ['--h' as string]: 0.12 }} />}</span><b>{Number(fecha.slice(-2))}</b><small>{fecha === hoy() ? 'Hoy' : DIAS[i]!.slice(0, 3)}</small></button>)}</div>
    {abre && v !== hoy() && <div aria-live="polite"><DiaMulti fecha={van.fecha} /></div>}</section>
}
