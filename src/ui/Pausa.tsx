import { useState } from 'react'
import { useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { finBloque } from '../dominio/bloque.ts'
import { corta, diasEntre, hoy, sumar } from '../dominio/fechas.ts'
import { enPausa, MAX_PAUSA, MOTIVOS, proxima, reciente, semanasPerdidas, tramo } from '../dominio/pausas.ts'
import type { Pausa } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from './contexto.tsx'
import { Dialogo, Fecha } from './piezas.tsx'

type Con = Pausa & { id: string }
const LISTA = Object.keys(MOTIVOS) as Pausa['motivo'][]

/** Apuntar unos días sin entrenar, o corregir los que ya están */
export function AvisarPausa({ p, cerrar }: { p?: Con; cerrar: () => void }) {
  const { d, x, soyPreparador } = useSujeto(), { avisar } = useMarco(), [motivo, ponM] = useState<Pausa['motivo']>(p?.motivo ?? 'vacaciones'), [desde, ponD] = useState(p?.desde ?? hoy()), [hasta, ponH] = useState(p?.hasta ?? sumar(hoy(), 6)), [nota, ponN] = useState(p?.nota ?? '')
  const n = desde && hasta ? diasEntre(desde, hasta) + 1 : 0, vale = n > 0 && n <= MAX_PAUSA, baja = motivo === 'lesion' || motivo === 'enfermedad'
  const guardar = async () => { if (await d.guardar('pausa', p?.id ?? nuevoId(), x.id, { desde, hasta, motivo, ...(nota.trim() && { nota: nota.trim() }), creada: p?.creada ?? new Date().toISOString() })) { avisar(soyPreparador ? 'Pausa apuntada.' : 'Tu preparador ya lo sabe.'); cerrar() } }
  return <Dialogo titulo={p ? 'Cambiar la pausa' : soyPreparador ? 'Apuntar una pausa' : 'Unos días sin entrenar'} cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (vale) void guardar() }}>
    <p className="suave">{soyPreparador ? 'Esos días no recibe recordatorios ni cuentan como faltas.' : 'Tu preparador lo verá y podrá ajustarte el plan. Esos días no te insistimos ni cuentan como faltas.'}</p>
    <div className="motivos" role="radiogroup" aria-label="Motivo">{LISTA.map((m) => <button key={m} type="button" role="radio" aria-checked={motivo === m} className={'boton' + (motivo === m ? ' principal' : '')} onClick={() => ponM(m)}>{MOTIVOS[m].nombre}</button>)}</div>
    <div className="fechas"><Fecha etiqueta="Desde" v={desde} alCambiar={(f) => { ponD(f); if (f && hasta && hasta < f) ponH(sumar(f, 6)) }} /><Fecha etiqueta="Último día" v={hasta} min={desde || undefined} max={desde ? sumar(desde, MAX_PAUSA - 1) : undefined} alCambiar={ponH} /></div>
    {/* siempre ocupa su sitio: si desapareciera, la ventana se movería justo al pulsar y el toque se perdería */}<p className="suave chica dos-lineas" aria-live="polite">{!vale ? (n > MAX_PAUSA ? `Como mucho, ${MAX_PAUSA} días.` : 'El último día no puede ser anterior al primero.') : <>{n === 1 ? 'Un día' : `${n} días`}. {baja ? 'Si no sabes cuánto durará, pon una fecha aproximada: se puede cambiar.' : 'Si vuelves antes, lo dices y ya está.'}</>}</p>
    <label className="campo"><span>{motivo === 'lesion' ? 'Qué te ha pasado y qué no puedes hacer' : motivo === 'vacaciones' ? 'Si tendrás gimnasio o material, cuéntalo' : 'Algo que deba saber, si quieres'}</span><textarea rows={3} maxLength={300} value={nota} onChange={(e) => ponN(e.target.value)} /></label>
    {baja && !soyPreparador && <p className="suave chica">SAYAGO no hace diagnósticos. Si es fuerte o no mejora, consulta a un profesional sanitario.</p>}
    <button className="boton principal lleno" disabled={!vale}>{p ? 'Guardar cambios' : soyPreparador ? 'Apuntar' : 'Avisar'}</button>
  </form></Dialogo>
}

const useVolver = () => { const { d, x } = useSujeto(), { avisar } = useMarco(); return async (p: Con) => {
  const ayer = sumar(hoy(), -1), { id, ...q } = p
  if (p.desde > ayer ? await d.borrar('pausa', id) : await d.guardar('pausa', id, x.id, { ...q, hasta: ayer })) avisar(p.desde > hoy() ? 'Pausa quitada.' : d.usuario.rol === 'preparador' ? 'Pausa terminada.' : 'Seguimos. Tu preparador lo sabe.')
} }

/** Lo que ve el atleta en Hoy: su pausa en marcha, o cómo avisar de una */
/** `breve`: la pantalla ya dice el motivo y hasta cuándo */
export function MiPausa({ breve }: { breve?: boolean }) {
  const { d, x } = useSujeto(), p = enPausa(x) ?? proxima(x), volver = useVolver(), [ab, abrir] = useState<'nueva' | Con | null>(null)
  if (!d.ampliado(x.id)) return null
  return <>{p ? <section className={breve ? 'pila junta' : 'tarjeta pila junta'} aria-label={breve ? 'Tu pausa' : undefined}>{!breve && <h2>{MOTIVOS[p.motivo].estado}, {tramo(p)}</h2>}<p className="suave">Tu preparador lo sabe. No cuentan como faltas y, si un día entrenas, suma igual.</p>
    <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => void volver(p)}>{p.desde > hoy() ? 'Al final no paro' : 'Ya he vuelto'}</button><button type="button" className="enlace" onClick={() => abrir(p)}>Cambiar fechas</button></div></section>
    : <button type="button" className="enlace" onClick={() => abrir('nueva')}>¿Vacaciones, una lesión? Avisa de unos días sin entrenar</button>}
    {ab && <AvisarPausa p={ab === 'nueva' ? undefined : ab} cerrar={() => abrir(null)} />}</>
}

/** Lo que ve el preparador en la ficha: qué pasa, por cuánto tiempo y, al volver, por dónde se sigue */
export function SuPausa() {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), { avisar } = useMarco(), volver = useVolver(), [ab, abrir] = useState<'nueva' | Con | null>(null), n1 = x.ficha.nombre.split(' ')[0]
  const p = enPausa(x) ?? proxima(x), v = p ? null : reciente(x), clave = p ? 'pausa:' + p.id : v ? 'vuelta:' + v.id : '', visto = !clave || x.aplazadas.some((q) => q.clave === clave), n = v ? semanasPerdidas(x, v) : 0, r = x.rutina?.contenido
  const atender = () => d.guardar('aplazada', `${x.id}:apl:${clave}`, x.id, { clave, hasta: '9999-12-31' })
  const retomar = async () => {
    if (!r?.bloque || !v) return
    const c = { ...r, bloque: { ...r.bloque, inicio: sumar(r.bloque.inicio, n * 7) } }, hasta = finBloque(c)
    if (await d.guardar('plan', nuevoId(), x.id, { tipo: 'rutina', estado: 'borrador', version: 0, motivo: `Retomamos el bloque donde lo dejaste antes de parar ${tramo(v)}.`, contenido: c, basadoEn: x.rutina!.id, creado: new Date().toISOString(), ...(hasta && { hasta }) })) { await atender(); avisar('Borrador listo: revísalo y apruébalo.'); ir(`${base}/rutina`) }
  }
  if (!d.ampliado(x.id)) return null
  return <>{p ? <section className="tarjeta pila junta"><h2>{MOTIVOS[p.motivo].estado}, {tramo(p)}</h2>{p.nota && <p>«{p.nota}»</p>}<p className="suave chica">Sin recordatorios ni faltas mientras dure.</p>
    <div className="fila envuelve">{!visto && <button type="button" className="boton chico" onClick={() => void atender().then((ok) => { if (ok) avisar('Quitado de pendientes.') })}>Enterado</button>}<button type="button" className="boton chico" onClick={() => ir(`${base}/rutina`)}>Adaptar la rutina</button><button type="button" className="enlace" onClick={() => abrir(p)}>Cambiar</button><button type="button" className="enlace" onClick={() => void volver(p)}>{p.desde > hoy() ? 'Quitar' : 'Terminarla'}</button></div></section>
    : v && !visto ? <section className="tarjeta pila junta"><h2>Vuelve {MOTIVOS[v.motivo].de}</h2><p className="suave">{n && r?.bloque ? `Paró ${tramo(v)} y su bloque ha seguido contando. Puedes retrasarlo ${n === 1 ? 'una semana' : `${n} semanas`} para que siga donde lo dejó: terminaría el ${corta(sumar(finBloque(r)!, n * 7))}.` : `Paró ${tramo(v)}. Decide si sigue igual o necesita unos días de adaptación.`}</p>
      <div className="fila envuelve">{n > 0 && r?.bloque && <button type="button" className="boton chico principal" onClick={() => void retomar()}>Seguir donde lo dejó</button>}<button type="button" className="boton chico" onClick={() => void atender().then((ok) => { if (ok) avisar(`${n1} sigue con su plan tal cual.`) })}>{n > 0 ? 'Dejarlo como está' : 'Sigue igual'}</button></div></section>
      : <button type="button" className="enlace" onClick={() => abrir('nueva')}>Apuntar vacaciones o una baja</button>}
    {ab && <AvisarPausa p={ab === 'nueva' ? undefined : ab} cerrar={() => abrir(null)} />}</>
}
