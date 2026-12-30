import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { useDatos } from '../../datos/almacen.ts'
import { agenda, anterior, refsDe, type Toca } from '../../dominio/deporte/agenda.ts'
import { metrosHechos, minutosActividad } from '../../dominio/deporte/carga.ts'
import { nuevo, type Crono as C } from '../../dominio/deporte/crono.ts'
import { CAMPOS, FAMILIAS, IDS_MODALIDAD, mod, MODALIDADES, type IdCampo, type IdModalidad } from '../../dominio/deporte/modalidades.ts'
import { parciales } from '../../dominio/deporte/referencias.ts'
import { escribeTiempo } from '../../dominio/deporte/tiempo.ts'
import { aPiscina, despliega, diceRpe, largos, metrosDe } from '../../dominio/deporte/tramos.ts'
import type { PautaSesion } from '../../dominio/deporte/tipos.ts'
import { corta, DIAS, diaSemana, hoy, num } from '../../dominio/fechas.ts'
import { elige } from '../../dominio/portada.ts'
import { Cartelon } from '../../ui/Cartelon.tsx'
import { useMarco, useSujeto } from '../../ui/contexto.tsx'
import { Confirmar, Dialogo, Fecha, Lamina, Numero } from '../../ui/piezas.tsx'
import { baseDe, borraActividad, delCrono, guardaCrono, idActividad, leeCrono, ponActividad, suelta, type Act } from './acciones.ts'
import { suelta as suelto, CampoDato, diceKm, diceRitmo, Escala10, Tramos } from './comun.tsx'
import { Parciales } from './Parciales.tsx'
import { ElegirVariante } from './ElegirVariante.tsx'

const Crono = lazy(() => import('./Crono.tsx').then((m) => ({ default: m.Crono })))
/** Dice dónde está lo que se acaba de apuntar: en el móvil, camino del servidor o ya en él */
export function Guardado() { const d = useDatos(); return d.modo !== 'servidor' ? null : <p className="suave chica guardado" role="status">{d.pendientes === 0 && d.conexion === 'al-dia' ? 'Guardado y enviado.' : d.conexion === 'error' ? 'Guardado en este móvil. No se ha podido enviar: se reintenta solo.' : d.conexion === 'sin-conexion' ? 'Guardado en este móvil. Se envía al volver la conexión.' : 'Guardado. Enviando.'}</p> }

/** Una sesión que no es de gimnasio: qué toca, el cronómetro y lo que ha salido */
export function SesionDeporte({ fecha, clave }: { fecha: string; clave: string }) {
  const { x } = useSujeto(), t = agenda(x, fecha).find((q) => q.id === clave && q.tipo === 'deporte')
  if (!t) return <Lamina titulo="Sesión"><h1>Esta sesión ya no está</h1><p className="suave">Tu preparador la ha cambiado o se ha borrado.</p><Link href="/hoy" className="enlace">Volver a Hoy</Link></Lamina>
  return <Una key={t.clave + fecha} t={t} fecha={fecha} />
}
function Una({ t, fecha }: { t: Toca; fecha: string }) {
  const { d, x, base, soyPreparador } = useSujeto(), { pref, avisar } = useMarco(), [, ir] = useLocation(), a: Act | undefined = x.actividades.find((q) => q.id === t.registro), id = a?.id ?? idActividad(x, fecha, t.id), partida = a ?? baseDe(x, t, fecha), m = mod(t.modalidad), agua = m.familia === 'agua', vs = refsDe(x)
  const [crono, ponCrono] = useState<C | null>(() => soyPreparador ? null : leeCrono(id)), [ve, ver] = useState(() => !!crono && location.hash === '#crono'), [registra, ponR] = useState(!!a && a.fin === null && !crono), [borra, ponB] = useState(false), [noHago, ponNo] = useState(false), [elig, ponElig] = useState(false), [apuntando, ocupa] = useState(false)
  const piscina = typeof partida.v.piscina === 'number' ? partida.v.piscina : t.sesion?.piscina, adaptada = useMemo(() => t.pauta && agua && piscina && t.sesion?.piscina && piscina !== t.sesion.piscina ? aPiscina(t.pauta, piscina) : null, [t.pauta, agua, piscina, t.sesion?.piscina]), pauta: PautaSesion | undefined = adaptada?.pauta ?? t.pauta
  const met = pauta ? metrosDe(pauta) : null, ant = t.sesion ? anterior(x, t.sesion.id, fecha) : null, hecha = t.situacion === 'hecha', futuro = fecha > hoy(), xs = useMemo(() => pauta ? despliega(pauta) : [], [pauta])
  const pon = (c: Parameters<typeof ponActividad>[4]) => ponActividad(d, x, id, partida, c)
  const arranca = async () => { if (apuntando) return; ocupa(true); const c = nuevo(id, xs, Date.now()); if (await pon({ inicio: c.inicio, ...(agua && piscina && { v: { piscina } }) })) { guardaCrono(c); ponCrono(c); ver(true) } ocupa(false) }
  const cierraCrono = async (c: C) => { await pon({ parciales: delCrono(c), ...(partida.v.minutos === undefined && { v: { minutos: Math.max(1, Math.round(((c.fin ?? Date.now()) - c.inicio) / 60000)) } }) }); guardaCrono(null); ponCrono(null); ver(false); ponR(true) }
  useEffect(() => { if (!crono) return; const q = (e: StorageEvent) => { if (e.key === 'sayago-crono') ponCrono(leeCrono(id)) }; addEventListener('storage', q); return () => removeEventListener('storage', q) }, [crono, id])
  if (ve && crono) return <Suspense fallback={null}><Crono de={crono} nombre={t.nombre} modalidad={t.modalidad} vs={vs} cambia={(c) => void pon({ parciales: delCrono(c) })} listo={(c) => void cierraCrono(c)} salir={() => { ponCrono(leeCrono(id)); ver(false) }} /></Suspense>
  const metros = a ? metrosHechos(a) : 0, seg = typeof a?.v.segundos === 'number' ? a.v.segundos : null, mins = a ? minutosActividad(a) : null, donde = fecha === hoy() ? 'Hoy' : `${DIAS[diaSemana(fecha) - 1]}, ${corta(fecha)}`
  const cab = <><header><Link href={soyPreparador ? base : '/hoy'} className="enlace">{soyPreparador ? 'Volver' : 'Hoy'}</Link><Cartelon t={t.nombre} tope={118} />
      <p className="linea-datos num">{hecha ? <>{metros > 0 && <span><b>{diceKm(metros)}</b> hechos</span>}{mins !== null && <span><b>{num(mins, 0)}</b> minutos</span>}{typeof a?.v.rpe === 'number' && <span><b>{num(a.v.rpe)}</b> de esfuerzo</span>}</> : <>{met && met.total > 0 && <span><b>{diceKm(met.total)}</b> {met.sinMetros ? 'y tramos por tiempo' : 'en total'}</span>}{t.minutos && <span><b>{t.minutos}</b> minutos</span>}{t.rpe && <span><b>{diceRpe(t.rpe).slice(4)}</b> de esfuerzo</span>}</>}</p>
      <p className="suave">{[donde, t.hora, t.variante?.nombre, t.situacion === 'no-hecha' ? `No hecha${a?.no ? `: ${a.no}` : ''}` : t.complementaria && 'Complementaria'].filter(Boolean).join('. ')}.</p></header>
      {!soyPreparador && !t.espera && t.situacion !== 'no-hecha' && (crono ? <button type="button" className="boton principal brasa lleno" data-son="abre" onClick={() => ver(true)}>Volver al cronómetro</button> : !hecha && !registra && !futuro && <button type="button" className="boton principal brasa lleno" data-son="abre" disabled={apuntando} onClick={() => void arranca()}>{m.por === 'tramos' ? 'Empezar con cronómetro' : 'Empezar'}</button>)}</>
  return <Lamina titulo={t.nombre} ancho={860} {...(!soyPreparador && { alto: 42, toma: elige([m.tema], { fecha, persona: x.id, gusto: pref.fotos }), portada: cab })}>
    <div className="pila ancha">{soyPreparador && cab}
      {t.espera && <p className="tarjeta" role="status"><b>Falta una autorización</b><br />{t.espera}. Hasta que tu preparador la confirme, esta sesión no se hace.</p>}
      {t.ajuste?.motivo && <p className="tarjeta"><b>Cambio de tu preparador</b><br />{t.ajuste.motivo}</p>}
      {!soyPreparador && !t.espera && !crono && !hecha && !registra && t.situacion !== 'no-hecha' && <div className="fila dos-salidas">{!futuro && <button type="button" className="boton crece" onClick={() => ponR(true)}>Ya la he hecho</button>}{t.variantes.length > 0 && <button type="button" className="boton crece" onClick={() => ponElig(true)}>{t.variante ? 'Cambiar versión' : 'Otra versión'}</button>}</div>}
      {(registra || hecha) && !crono && <Registro t={t} a={a} pauta={pauta} previos={ant ? parciales(ant) : []} pon={pon} cierra={() => { void suelto().then(() => pon({ fin: Date.now() })).then((ok) => { if (ok) { ponR(false); avisar(`${t.nombre}, hecho.`); if (!hecha) ir('/hoy') } }) }} hecha={hecha} lee={soyPreparador} />}
      {pauta && (pauta.objetivo || t.sesion?.intro || t.sesion?.nota) && <section className="pila junta">{pauta.objetivo && <p className="entradilla">{pauta.objetivo}</p>}{t.sesion?.intro && <p className="suave">{t.sesion.intro}</p>}{t.sesion?.nota && <p className="suave">{t.sesion.nota}</p>}</section>}
      {adaptada && adaptada.cambios.length > 0 && <div className="tarjeta" role="status"><b>Adaptada a tu piscina de {num(piscina!, 2)} m</b><ul className="limpia">{adaptada.cambios.map((q) => <li key={q}>{q}</li>)}</ul></div>}
      {pauta && pauta.tramos.length > 0 && <section className="pila junta"><div className="fila entre"><h2>La sesión</h2>{agua && !soyPreparador && t.situacion !== 'hecha' && <Piscina v={piscina ?? 25} pon={(n) => void pon({ v: { piscina: n } })} />}</div><Tramos pauta={pauta} modalidad={t.modalidad} vs={vs} />{agua && met && piscina ? <p className="suave num">{num(largos(met.total, piscina)!, 1)} largos de {num(piscina, 2)} m.</p> : null}</section>}
      {pauta?.ajuste && <section className="pila junta"><h2>Si no va bien</h2><p>{pauta.ajuste}</p></section>}
      {t.sesion?.material && <section className="pila junta"><h2>Qué llevar</h2><p>{t.sesion.material}</p></section>}
      {ant && <section className="pila junta"><h2>La última vez</h2><p className="linea-datos num">{metrosHechos(ant) > 0 && <span><b>{diceKm(metrosHechos(ant))}</b> {corta(ant.fecha)}</span>}{typeof ant.v.segundos === 'number' && <span><b>{escribeTiempo(ant.v.segundos)}</b> en marcha</span>}{typeof ant.v.rpe === 'number' && <span><b>{num(ant.v.rpe)}</b> de esfuerzo</span>}</p>{typeof ant.v.nota === 'string' && <p className="suave">{ant.v.nota}</p>}</section>}
      {pauta?.texto && <details className="mas-texto"><summary>Texto original del plan</summary>{Object.entries(pauta.texto).map(([k, v]) => <p key={k}><b>{k}.</b> {v}</p>)}</details>}
      {!soyPreparador && !crono && <div className="pila junta">{!hecha && t.situacion !== 'no-hecha' && !t.espera && fecha <= hoy() && <button type="button" className="enlace" onClick={() => ponNo(true)}>Hoy no la hago</button>}{t.situacion === 'no-hecha' && <button type="button" className="boton lleno" onClick={() => void pon({ no: null })}>Al final sí la hago</button>}{a && <button type="button" className="enlace borra" onClick={() => ponB(true)}>Borrar lo apuntado</button>}</div>}
      {seg !== null && metros > 0 && hecha && <p className="suave num">Ritmo medio, {diceRitmo(metros, seg, t.modalidad)}.</p>}
    </div>
    {borra && a && <Confirmar titulo="Borrar lo apuntado" texto="Se borran los tiempos y los datos de esta sesión. No se puede recuperar." boton="Borrar" hacer={async () => { await borraActividad(d, a.id); guardaCrono(null); ir('/hoy') }} cerrar={() => ponB(false)} />}
    {noHago && <Dialogo titulo="No la hago" cerrar={() => ponNo(false)}><p>Tu preparador lo verá. Con un toque basta.</p><div className="pila junta">{['Sin tiempo', 'Cansancio', 'Molestias', 'Sin instalación o material', 'Mal tiempo', 'Otro motivo'].map((q) => <button key={q} type="button" className="boton lleno" onClick={() => { void pon({ no: q }); ponNo(false); ir('/hoy') }}>{q}</button>)}</div></Dialogo>}
    {elig && <ElegirVariante t={t} pon={(v) => { void pon({ variante: v }); ponElig(false) }} cerrar={() => ponElig(false)} />}
  </Lamina>
}
function Piscina({ v, pon }: { v: number; pon: (n: number) => void }) {
  const [ab, abre] = useState(false), [n, ponN] = useState<number | null>(v)
  return <><button type="button" className="enlace" onClick={() => abre(true)}>Piscina de {num(v, 2)} m</button>{ab && <Dialogo titulo="Tu piscina" cerrar={() => abre(false)}><p>La sesión se adapta para acabar siempre en la pared.</p><div className="fila">{[25, 50].map((q) => <button key={q} type="button" className="boton crece" aria-pressed={v === q} onClick={() => { pon(q); abre(false) }}>{q} m</button>)}</div><div className="campo"><label htmlFor="pis">Otra medida, m</label><Numero id="pis" v={n} dec={2} max={100} alCambiar={ponN} /></div><button type="button" className="boton principal lleno" disabled={!n || n < 10} onClick={() => { pon(n!); abre(false) }}>Usar esta</button></Dialogo>}</>
}
/** Lo que ha salido. Cada dato se guarda al ponerlo; «Dar por hecha» la cierra. */
function Registro({ t, a, pauta, previos, pon, cierra, hecha, lee }: { t: Toca; a: Act | undefined; pauta: PautaSesion | undefined; previos: ReturnType<typeof parciales>; pon: (c: Parameters<typeof ponActividad>[4]) => Promise<boolean>; cierra: () => void; hecha: boolean; lee: boolean }) {
  const { x } = useSujeto(), m = mod(t.modalidad), [todo, ver] = useState(false), ps = a ? parciales(a) : [], v = a?.v ?? {}, uno = (k: IdCampo) => { const c = CAMPOS[k]; return <CampoDato key={k + (typeof v[k] === 'object' ? '' : String(v[k] ?? ''))} c={c} v={v[k]} alCambiar={(q) => void pon({ v: { [k]: typeof q === 'boolean' ? Number(q) : q } })} /> }, tramos = m.por === 'tramos' && (!!pauta?.tramos.some((q) => q.fase === 'principal') || ps.length > 0 || m.familia === 'carrera' || m.familia === 'agua')
  if (lee) return a ? <section className="pila junta"><h2>Lo que apuntó</h2><dl className="datos-act">{Object.entries(a.v).map(([k, q]) => { const c = (CAMPOS as Record<string, (typeof CAMPOS)[IdCampo] | undefined>)[k]; return <div key={k}><dt>{c?.t ?? k}</dt><dd className="num">{typeof q === 'number' ? c?.tipo === 'tiempo' ? escribeTiempo(q) : num(q, 2) : q}{c && 'u' in c && c.u ? ` ${c.u}` : ''}</dd></div> })}</dl>{ps.length > 0 && <ol className="crono-vueltas">{ps.map((p) => <li key={p.id}><span>{p.metros ? diceKm(p.metros) : 'Tramo'}{p.malo ? ', no cuenta' : ''}</span><b className="num">{escribeTiempo(p.segundos ?? 0)}</b></li>)}</ol>}</section> : null
  const prev = pauta ? metrosDe(pauta) : null, principal = m.campos.filter((k) => k !== 'rpe'), hayRpe = m.campos.includes('rpe'), resto = m.mas
  return <section className="registro-act pila ancha" aria-label="Lo que has hecho"><div className="pila junta"><h2>{hecha ? 'Lo que has hecho' : '¿Cómo ha ido?'}</h2>{hayRpe && <Escala10 etiqueta="Esfuerzo de toda la sesión" ayuda="0 es reposo; 10, lo máximo" v={typeof v.rpe === 'number' ? v.rpe : null} alCambiar={(q) => void pon({ v: { rpe: q } })} />}<div className="campos2">{principal.map(uno)}{!principal.includes('minutos') && uno('minutos')}</div>{principal.includes('metros') && v.metros === undefined && prev && prev.total > 0 && !prev.sinMetros && <button type="button" className="enlace" onClick={() => void pon({ v: { metros: prev.total } })}>Hice los {diceKm(prev.total)} previstos</button>}</div>
    {tramos && <Parciales pauta={pauta} modalidad={t.modalidad} vs={refsDe(x)} hechos={ps} previos={previos} pon={(q) => void pon({ parciales: q })} />}
    {resto.length > 0 && (todo ? <div className="campos2">{resto.filter((k) => k !== 'minutos').map(uno)}</div> : <button type="button" className="enlace" onClick={() => ver(true)}>Añadir {resto.filter((k) => k !== 'minutos').slice(0, 3).map((k) => CAMPOS[k].t.toLowerCase()).join(', ')} y más</button>)}
    <DeArchivo modalidad={t.modalidad} tiene={v} previstos={pauta} pon={pon} />{!hecha && <button type="button" className="boton principal brasa lleno" data-son="no" onClick={cierra}>Dar por hecha</button>}{a && <Guardado />}
  </section>
}

/** El archivo que exporta el reloj. Rellena solo lo que está vacío: lo escrito a mano manda. */
function DeArchivo({ modalidad, tiene, previstos, pon }: { modalidad: IdModalidad; tiene: Record<string, number | string>; previstos: PautaSesion | undefined; pon: (c: Parameters<typeof ponActividad>[4]) => Promise<boolean> }) {
  const { avisar } = useMarco(), [error, ponE] = useState(''), m = mod(modalidad), vale = [...m.campos, ...m.mas]
  const lee = async (f: File) => { ponE(''); try {
    const { leeReloj } = await import('../../dominio/deporte/archivos.ts'), r = await leeReloj(f), v: Record<string, number> = {}, quiere: [IdCampo, number | null][] = [['metros', r.metros], ['segundos', r.segundos], ['minutos', r.total ? Math.max(1, Math.round(r.total / 60)) : r.segundos ? Math.max(1, Math.round(r.segundos / 60)) : null], ['fcm', r.fcm], ['fcx', r.fcx], ['desnivel', r.desnivel]]; for (const [k, n] of quiere) if (n !== null && n > 0 && tiene[k] === undefined && (k === 'minutos' || vale.includes(k))) v[k] = n
    // las vueltas del reloj solo se ponen como tiempos si coinciden con las previstas; si no, se quedarían en el sitio equivocado
    const xs = previstos ? despliega({ tramos: previstos.tramos.filter((q) => q.fase === 'principal') }).filter((i) => i.tipo === 'trabajo' && i.metros) : [], casan = xs.length > 0 && r.vueltas.length === xs.length && xs.every((i, k) => r.vueltas[k]!.metros !== null && Math.abs(r.vueltas[k]!.metros! - i.metros!) <= i.metros! * 0.05)
    await pon({ v, ...(casan && { parciales: xs.map((i, k) => ({ id: `p:${i.k}`, k: i.k, orden: k, metros: i.metros!, segundos: r.vueltas[k]!.segundos })) }) }); avisar(Object.keys(v).length ? `Leído. ${casan ? 'También los tiempos de cada serie. ' : ''}Compruébalo antes de cerrar.` : 'Ya lo tenías todo puesto.')
  } catch (e) { ponE(e instanceof Error && e.message.length < 90 ? e.message : 'No se puede leer ese archivo.') } }
  return <div className="pila junta"><label className="enlace archivo-reloj">Traer del reloj, con su archivo FIT, GPX o TCX<input type="file" accept=".fit,.gpx,.tcx" className="oculto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void lee(f) }} /></label>{error && <p className="error" role="alert">{error}</p>}</div>
}
/** Algo que no estaba en el plan: otro deporte, un rodaje de más */
export function NuevaActividad() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), [f, ponF] = useState(hoy()), suyas = x.ficha.deporte?.disciplinas ?? [], ops = IDS_MODALIDAD.filter((k) => k !== 'descanso' && MODALIDADES[k].familia !== 'fuerza'), pon = async (k: IdModalidad) => { const [id, a] = suelta(k, MODALIDADES[k].t, f); if (await d.guardar('actividad', id, x.id, { ...a, inicio: null, m: { inicio: Date.now() } })) ir(`/sesion/${f}/${id}`) }
  const fams = [...new Set(ops.map((k) => MODALIDADES[k].familia))], propias = ops.filter((k) => suyas.includes(k))
  return <Lamina titulo="Apuntar otra actividad" ancho={720}><div className="pila ancha"><Link href="/hoy" className="enlace">Hoy</Link><h1>Apuntar otra actividad</h1><p className="suave">Lo que has hecho fuera del plan. Cuenta para tu carga de la semana.</p><Fecha etiqueta="Cuándo" v={f} max={hoy()} alCambiar={(q) => ponF(q || hoy())} />
    {propias.length > 0 && <section className="pila junta"><h2>Las tuyas</h2><div className="chips">{propias.map((k) => <button key={k} type="button" className="boton" onClick={() => void pon(k)}>{MODALIDADES[k].t}</button>)}</div></section>}
    {fams.map((g) => <section key={g} className="pila junta"><h2>{FAMILIAS[g].t}</h2><div className="chips">{ops.filter((k) => MODALIDADES[k].familia === g).map((k) => <button key={k} type="button" className="boton" onClick={() => void pon(k)}>{MODALIDADES[k].t}</button>)}</div></section>)}</div></Lamina>
}
