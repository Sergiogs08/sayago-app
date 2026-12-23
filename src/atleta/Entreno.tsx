import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { planDeHoy, propuesta, series, ultimaVez } from '../dominio/analisis.ts'
import { discos } from '../dominio/discos.ts'
import { DIAS, hace, hoy, num } from '../dominio/fechas.ts'
import type { Ejercicio, ItemRutina, Musculo, Rutina, Serie } from '../dominio/tipos.ts'
import { MUSCULOS } from '../dominio/tipos.ts'
import { useAccion, useEscena, useMarco, useSujeto } from '../ui/contexto.tsx'
import { Lamina, Paso } from '../ui/piezas.tsx'
import { editarSesion, empezar, enCurso, ponerSerie, resumenItem } from './acciones.ts'
import { descanso, useDescanso } from './descanso.ts'

export function Entreno() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), r = x.rutina?.contenido
  const de = r && planDeHoy(r, hoy()), abierta = enCurso(x)
  const [ab, ponAb] = useState<string | null>(de?.id ?? r?.dias[0]?.id ?? null)
  const dia = r?.dias.find((q) => q.id === ab)
  const ms = [...new Set((dia?.items ?? []).flatMap((i) => d.ejercicios.get(i.ejercicioId)?.primarios ?? []))]
  useEscena('entreno', { musculos: ms, ayudan: [], barra: 100, descanso: null, general: true })
  useAccion('musculo', (m: Musculo) => ir('/cuerpo/' + m))
  if (!r) return <Lamina titulo="Entreno"><h1>Sin rutina todavía</h1><p className="suave">Cuando tu preparador apruebe tu rutina, aparecerá aquí.</p></Lamina>
  const iniciar = async (id: string) => { const n = abierta?.id ?? await empezar(d, x, r.dias.find((q) => q.id === id)!); if (n) ir('/entreno/' + n) }
  return (
    <Lamina titulo="Entreno" alto="media">
      <div className="pila ancha">
        <header><h1>{r.nombre}</h1>{r.notas && <p className="suave">{r.notas}</p>}</header>
        {abierta && <Link href={'/entreno/' + abierta.id} className="boton principal lleno">Seguir con {abierta.nombre}</Link>}
        <ul className="lista">
          {r.dias.map((q) => (
            <li key={q.id}>
              <button type="button" className="fila-boton" aria-expanded={ab === q.id} onClick={() => ponAb(ab === q.id ? null : q.id)}>
                <span className="crece"><h2>{q.nombre}</h2><span className="suave">{q.dia ? DIAS[q.dia - 1] : 'Día libre'}, {q.items.length} ejercicios</span></span>
                {q.id === de?.id && <span className="pastilla oro">Hoy</span>}
              </button>
              {ab === q.id && <div className="pila" style={{ paddingBottom: 18 }}>
                <ol className="pila junta">{q.items.map((i) => <li key={i.id} className="fila entre"><span>{d.ejercicios.get(i.ejercicioId)?.nombre}</span><span className="mono suave" style={{ whiteSpace: 'nowrap' }}>{resumenItem(i)}</span></li>)}</ol>
                {!abierta && <button type="button" className="boton principal lleno" onClick={() => void iniciar(q.id)}>Empezar {q.nombre}</button>}
              </div>}
            </li>
          ))}
        </ul>
      </div>
    </Lamina>
  )
}

export function EnCurso({ id }: { id: string }) {
  const { d, x } = useSujeto(), [, ir] = useLocation(), { avisar } = useMarco()
  const s = x.sesiones.find((q) => q.id === id)
  const plan = x.planes.find((p) => p.id === s?.planId)?.contenido as Rutina | undefined
  const items = useMemo(() => plan?.dias.find((q) => q.id === s?.diaId)?.items ?? [], [plan, s?.diaId])
  const hechas = (i: ItemRutina) => s ? series(s).filter((q) => q.itemId === i.id) : []
  const [n, ponN] = useState(() => { const h = items.findIndex((i) => '#' + i.id === location.hash); if (h >= 0) return h; const p = items.findIndex((i) => hechas(i).length < i.series); return p < 0 ? 0 : p })
  const item = items[n], ej = item && d.ejercicios.get(item.ejercicioId)
  const des = useDescanso(id)
  const [kg, ponKg] = useState<number | null>(null), [fin, ponFin] = useState(false)
  useEscena('entreno', { musculos: ej?.primarios ?? [], ayudan: ej?.secundarios ?? [], barra: ej?.equipo === 'barra' ? kg ?? 20 : null, descanso: des ? Math.round(des.k * 200) / 200 : null })
  useAccion('musculo', () => {})
  if (!s) return <Lamina titulo="Entreno"><h1>Este entreno no está en el dispositivo</h1><Link href="/entreno" className="enlace">Volver a la rutina</Link></Lamina>
  const total = series(s).length
  const terminar = async (esfuerzo?: number) => { descanso.parar(); if (await editarSesion(d, x, s, { fin: s.fin ?? Date.now(), ...(esfuerzo && { esfuerzo }) })) { avisar('Entreno guardado.'); ir('/hoy') } }
  if (fin || !item || !ej) return (
    <Lamina titulo="Terminar entreno" alto="media">
      <div className="pila ancha">
        <header><h1>{total >= s.previstas ? 'Entreno completo' : `${total} de ${s.previstas} series`}</h1><p className="suave">Valora el esfuerzo de toda la sesión, de 1 (muy fácil) a 10 (máximo).</p></header>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8 }}>{Array.from({ length: 10 }, (_, i) => <button key={i} type="button" className={'boton' + (s.esfuerzo === i + 1 ? ' principal' : '')} style={{ padding: 0 }} onClick={() => void terminar(i + 1)}>{i + 1}</button>)}</div>
        <div className="fila"><button type="button" className="boton crece" onClick={() => ponFin(false)}>Volver</button><button type="button" className="boton crece" onClick={() => void terminar()}>Terminar sin valorar</button></div>
      </div>
    </Lamina>
  )
  return (
    <Lamina titulo={ej.nombre} fijo={0.66}>
      <div className="pila">
        <div className="barra-ej">{items.map((i, k) => <button key={i.id} type="button" data-e={hechas(i).length >= i.series ? 'hecho' : ''} aria-current={k === n ? 'step' : undefined} aria-label={`${k + 1}. ${d.ejercicios.get(i.ejercicioId)?.nombre}`} onClick={() => ponN(k)} />)}</div>
        <Registro key={item.id} item={item} ej={ej} hechas={hechas(item)} sesion={s} alKg={ponKg}
          siguiente={() => { const p = items.findIndex((i, k) => k > n && hechas(i).length < i.series), q = p >= 0 ? p : items.findIndex((i, k) => k !== n && hechas(i).length < i.series); if (q >= 0) ponN(q); else ponFin(true) }} />
        <div className="fila"><button type="button" className="boton chico crece" onClick={() => ponFin(true)}>Terminar entreno</button><Link href="/entreno" className="boton chico crece">Ver rutina</Link></div>
      </div>
    </Lamina>
  )
}

function Registro({ item, ej, hechas, sesion, alKg, siguiente }: { item: ItemRutina; ej: Ejercicio; hechas: Serie[]; sesion: Parameters<typeof ponerSerie>[2]; alKg: (k: number | null) => void; siguiente: () => void }) {
  const { d, x } = useSujeto(), des = useDescanso(sesion.id)
  const previa = useMemo(() => ultimaVez(x.sesiones, ej.id, sesion.id), [x.sesiones, ej.id, sesion.id]), prop = propuesta(item, ej, previa)
  const ult = hechas.at(-1), k = hechas.length, ref = previa?.series[Math.min(k, previa.series.length - 1)]
  const [edita, ponEdita] = useState<Serie | null>(null)
  const inicial = () => ({ kg: ult?.kg ?? prop.kg ?? ref?.kg ?? null, reps: ref && ref.kg === (ult?.kg ?? prop.kg) ? Math.min(item.repMax, ref.reps + (prop.kg === ref.kg ? 1 : 0)) : item.repMin, rir: item.rir })
  const [v, pon] = useState<{ kg: number | null; reps: number | null; rir: number | null }>(inicial)
  useEffect(() => { alKg(v.kg) }, [v.kg]) // eslint-disable-line
  const guardar = async () => {
    if (!v.reps) return
    const s: Serie = { id: edita?.id ?? crypto.randomUUID(), ejercicioId: ej.id, itemId: item.id, orden: edita?.orden ?? k, kg: v.kg ?? 0, reps: v.reps, rir: v.rir, at: Date.now() }
    if (!(await ponerSerie(d, x, sesion, s))) return
    if (edita) { ponEdita(null); return }
    if (k + 1 < item.series) descanso.iniciar(item.descanso, sesion.id)
    else { descanso.iniciar(item.descanso, sesion.id); siguiente() }
  }
  const barra = ej.equipo === 'barra' && v.kg ? discos(v.kg) : null
  const filas = Array.from({ length: Math.max(item.series, k + (k >= item.series ? 1 : 0), previa?.series.length ?? 0) }, (_, i) => i).slice(0, Math.max(item.series, k + 1))
  return (
    <>
      <header>
        <h1>{ej.nombre}</h1>
        <p><span className="mono oro">{resumenItem(item)}</span> <span className="suave">{prop.texto}</span></p>
      </header>
      {des && <div className="descanso" style={{ ['--k' as string]: des.k }} role="timer"><b>{Math.floor(des.queda / 60)}:{String(des.queda % 60).padStart(2, '0')}</b><span className="crece suave">Descanso</span><button type="button" onClick={() => descanso.sumar(-15)}>−15</button><button type="button" onClick={() => descanso.sumar(15)}>+15</button><button type="button" onClick={() => descanso.parar()}>Saltar</button></div>}
      <div className="serie-actual">
        <div className="fila entre"><h2>{edita ? `Corregir serie ${edita.orden + 1}` : k < item.series ? `Serie ${k + 1} de ${item.series}` : `Serie extra`}</h2>{ref && !edita && <span className="suave num">Antes {num(ref.kg, 2)} × {ref.reps}{ref.rir !== null && `, RIR ${ref.rir}`}</span>}</div>
        <div className="pasos">
          <Paso nombre={ej.equipo === 'peso corporal' ? 'Lastre (kg)' : 'Kg'} v={v.kg} alCambiar={(q) => pon({ ...v, kg: q })} paso={ej.salto || 1} max={1000} />
          <Paso nombre="Repeticiones" v={v.reps} alCambiar={(q) => pon({ ...v, reps: q })} paso={1} max={200} dec={0} />
          <Paso nombre="RIR" v={v.rir} alCambiar={(q) => pon({ ...v, rir: q })} paso={1} max={10} dec={0} />
        </div>
        {barra && <p className="suave fila" style={{ gap: 8, minHeight: 24 }}>{barra.menor ? 'Menos que la barra de 20 kg' : barra.lado.length ? <><span className="discos" aria-hidden="true">{barra.lado.map((q, i) => <i key={i} style={{ height: 8 + Math.sqrt(q) * 3.4 }} />)}</span><span>Por lado: {barra.lado.map((q) => num(q, 2)).join(' + ')}</span></> : 'Solo la barra'}</p>}
        <button type="button" className="boton principal lleno hecha" disabled={!v.reps} onClick={() => void guardar()}>{edita ? 'Guardar corrección' : 'Serie hecha'}</button>
        {edita && <div className="fila"><button type="button" className="boton chico crece" onClick={() => { ponEdita(null); pon(inicial()) }}>Cancelar</button><button type="button" className="boton chico crece peligro" onClick={() => { void ponerSerie(d, x, sesion, { ...edita, borrada: true, at: Date.now() }); ponEdita(null) }}>Borrar serie</button></div>}
      </div>
      <table className="series">
        <thead><tr><th>Serie</th><th>Hoy</th><th>{previa ? hace(previa.fecha) : 'Anterior'}</th></tr></thead>
        <tbody>{filas.map((i) => { const h = hechas[i], p = previa?.series[i]; return <tr key={i} className={i === k && !edita ? 'actual' : ''}><td>{i + 1}</td><td>{h ? <button type="button" onClick={() => { ponEdita(h); pon({ kg: h.kg, reps: h.reps, rir: h.rir }) }} aria-label={`Corregir serie ${i + 1}`}>{num(h.kg, 2)} × {h.reps}{h.rir !== null && <span className="suave"> RIR {h.rir}</span>}</button> : i === k ? 'Ahora' : ''}</td><td className="suave">{p ? `${num(p.kg, 2)} × ${p.reps}${p.rir !== null ? ` RIR ${p.rir}` : ''}` : ''}</td></tr> })}</tbody>
      </table>
      <section className="pila junta">
        <h2>Cómo hacerlo</h2>
        {item.nota && <p className="oro">{item.nota}</p>}
        <p>{ej.preparacion}</p>
        <ol className="pila junta" style={{ listStyle: 'decimal', paddingLeft: 20 }}>{ej.claves.map((c) => <li key={c}>{c}</li>)}</ol>
        <p><span className="suave">Error habitual:</span> {ej.error}</p>
        <p className="suave">Trabaja {ej.primarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}{ej.secundarios.length > 0 && `. Ayudan ${ej.secundarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}`}.</p>
      </section>
    </>
  )
}
