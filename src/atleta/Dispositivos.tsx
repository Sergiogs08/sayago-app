import { useState, useSyncExternalStore } from 'react'
import { Link } from 'wouter'
import { CONSENTIMIENTO_SALUD } from '../dominio/consentimiento.ts'
import { BASICAS, DICE_ESTADO, FUENTES, GRUPOS, METRICAS, conexionDe, estadoConexion, metrica, type Grupo } from '../dominio/salud.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import type { Salud } from '../dominio/tipos.ts'
import { motorDe } from '../salud/uso.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Cobertura, TablaMovil, cuando } from '../ui/Movil.tsx'
import { Confirmar, Lamina } from '../ui/piezas.tsx'

const APP = { apple: 'Apple Salud', android: 'Health Connect' } as const
/** Lo último que ha llegado de cada cosa, con su día y de qué aparato */
function Ultimos({ salud, metricas }: { salud: Salud[]; metricas: string[] }) {
  const qs = metricas.flatMap((id) => { const m = metrica(id)!; if (id === 'entrenos') { const s = salud.findLast((q) => q.entrenos?.length), e = s?.entrenos?.at(-1); return e ? [{ id, t: 'Último entreno', v: num(e.min, 0), u: `min${e.km ? `, ${num(e.km, 1)} km` : ''}`, f: s!.fecha }] : [] } const k = m.trae[0]!, s = salud.findLast((q) => q.v[k] !== undefined); return s ? [{ id, t: m.t, v: num(s.v[k]!, m.dec), u: m.u, f: s.fecha }] : [] })
  return <ul className="disp-ultimos">{qs.map((q) => <li key={q.id}><span className="suave chica">{q.t}</span><b>{q.v}{q.u && <small> {q.u}</small>}</b><p className="suave chica">{q.f !== hoy() ? corta(q.f) : ['pasos', 'distancia', 'activas', 'basal', 'comida', 'agua'].includes(q.id) ? 'Hoy, hasta ahora' : 'Hoy'}</p></li>)}</ul>
}
/** Dato a dato, con su porqué a la vista. Nada viene marcado: marcarlo es aceptarlo. */
function Elige({ v, pon }: { v: string[]; pon: (v: string[]) => void }) {
  return <>{(Object.keys(GRUPOS) as Grupo[]).map((g) => <section key={g} className="pila junta"><h3>{GRUPOS[g]}</h3><ul className="disp-elige">{METRICAS.filter((m) => m.grupo === g).map((m) => <li key={m.id}><label className="marcar"><input type="checkbox" checked={v.includes(m.id)} onChange={(e) => pon(e.target.checked ? [...v, m.id] : v.filter((q) => q !== m.id))} /><i /><span><b>{m.t}</b><span className="suave chica">{m.para}</span></span></label></li>)}</ul></section>)}</>
}
const Permiso = () => <dl className="pila">{CONSENTIMIENTO_SALUD.puntos.map(([t, x]) => <div key={t}><dt><h3>{t}</h3></dt><dd className="suave">{x}</dd></div>)}</dl>

export function Dispositivos() {
  const { d, x } = useSujeto(), { avisar } = useMarco(), motor = motorDe(d), e = useSyncExternalStore(motor.oye, motor.ve), c = conexionDe(x), est = estadoConexion(x), permiso = d.permisoSalud(x.id), viva = c?.estado === 'activa'
  const [v, ponV] = useState<string[] | null>(null), [con, ponCon] = useState<boolean | null>(null), [si, ponSi] = useState(false), [fondo, ponFondo] = useState(false), [abre, ponA] = useState(false), [pide, ponP] = useState<'quitar' | 'borrar' | null>(null), [va, ponVa] = useState(false)
  const metricas = v ?? permiso?.metricas ?? [], compartir = con ?? permiso?.compartir ?? false, cambia = !!permiso && ((v !== null && [...v].sort().join() !== [...permiso.metricas].sort().join()) || (con !== null && con !== permiso.compartir)), quita = permiso?.metricas.filter((m) => !metricas.includes(m)) ?? []
  const haz = async (f: () => Promise<boolean>, bien: string) => { ponVa(true); const ok = await f(); ponVa(false); if (ok) { ponV(null); ponCon(null); avisar(bien) } return ok }
  const quitar = async (borrar: boolean) => { await haz(() => motor.desconectar(borrar), borrar ? 'Borrado. También de los dispositivos de tu preparador.' : 'Desconectado. Lo recogido sigue aquí.'); ponP(null); ponSi(false) }
  const Compartir = <label className="marcar"><input type="checkbox" checked={compartir} onChange={(q) => ponCon(q.target.checked)} /><i /><span>{CONSENTIMIENTO_SALUD.compartir}<span className="suave chica" style={{ display: 'block' }}>Si no, solo los ves tú.</span></span></label>
  const conecta = e.fase === 'libre' || e.fase === 'otro', sistema = e.de ? APP[e.de] : ''
  return <Lamina titulo="Salud y dispositivos" ancho={760}><div className="pila ancha">
    <header><Link href="/ajustes" className="enlace">Volver al perfil</Link><h1>Salud y dispositivos</h1><p className="suave">Los pasos, el peso y el sueño de tu móvil o tu reloj rellenan tu diario por ti. Es opcional.</p></header>

    {viva && <section className="disp-estado"><header><div className="crece"><h2>{FUENTES[c.de]}</h2><p className="suave chica">{c.aparato}. {e.leyendo ? 'Leyendo ahora' : `Última lectura, ${cuando(c.ultima)}`}</p></div><span className="disp-luz" data-e={est} role="img" aria-label={DICE_ESTADO[est]} /></header>
      <Cobertura x={x} lee={e.leyendo} />
      {(e.fallo || c.fallo) && <p className="nota-aviso" role="status"><Trazo n="atencion" />{e.fallo || c.fallo}</p>}
      {est === 'parada' && !c.fallo && <p className="nota-aviso"><Trazo n="atencion" />Hace más de tres días que no llega nada. Abre SAYAGO en {c.aparato} para ponerlo al día.</p>}
      {!!c.vacias?.length && <p className="suave chica">Sin datos de {c.vacias.map((m) => metrica(m)?.t.toLowerCase()).join(', ')}. Puede que tu móvil no lo mida o que falte el permiso{c.de === 'apple' ? ': en la app Salud, toca tu foto, Apps y SAYAGO' : ' en Health Connect'}.</p>}
      {e.fase === 'lista' && <div className="fila envuelve"><button type="button" className="boton principal" disabled={e.leyendo} onClick={() => void motor.sincroniza(true).then(() => { const q = motor.ve(); if (!q.fallo) avisar(q.dias ? `${q.dias} ${q.dias === 1 ? 'día puesto' : 'días puestos'} al día.` : 'Ya estaba todo.') })}>{e.leyendo ? 'Leyendo' : 'Sincronizar ahora'}</button><button type="button" className="boton" onClick={() => void motor.abrirAjustes()}>Permisos del móvil</button></div>}
      <p className="suave chica">{c.fondo ? 'También se actualiza con la app cerrada, cuando el sistema lo permite.' : 'Se actualiza al abrir la app.'}</p></section>}
    {est === 'quitada' && x.salud.length > 0 && <section className="disp-estado"><header><div className="crece"><h2>Desconectado</h2><p className="suave chica">Lo recogido hasta el {corta(x.salud.at(-1)!.fecha)} sigue aquí.</p></div><span className="disp-luz" /></header><Cobertura x={x} /></section>}

    {e.fase === 'web' && <section className="pila junta"><h2>{viva ? 'Desde aquí lo ves, pero no se conecta' : 'Se conecta desde la app del móvil'}</h2><p>{viva ? 'Lo que manda tu móvil aparece en todos tus dispositivos. Para leer algo nuevo, abre la app de SAYAGO en él.' : 'La web no puede leer Apple Salud ni Health Connect: solo una app instalada desde la tienda, en un iPhone o en un Android. Cuando esté disponible, tu preparador te avisará.'}</p><p className="suave">Mientras tanto todo sigue igual: apunta tus pasos, tu peso y tu sueño en <Link href="/dia" className="en-linea">Tu día</Link>.</p></section>}
    {e.fase === 'no' && <section className="pila junta"><h2>Este dispositivo no puede</h2><p>No tiene Apple Salud ni Health Connect. Puedes seguir apuntándolo a mano.</p></section>}
    {e.fase === 'actualizar' && <section className="pila junta"><h2>Falta Health Connect</h2><p>Es la app de Google que reúne los datos de tu reloj y tus otras apps. Instálala o actualízala y vuelve aquí.</p><button type="button" className="boton principal" onClick={() => void motor.abrirAjustes()}>Abrir en Google Play</button></section>}

    {conecta && <section className="pila ancha"><div className="pila junta"><h2>{e.fase === 'otro' ? `Pasarlo a este ${e.de === 'apple' ? 'iPhone' : 'móvil'}` : `Conectar ${sistema}`}</h2><p>{e.fase === 'otro' ? `Ahora lo manda ${c?.aparato}. Si conectas este, el otro deja de leer y lo que ya mandó se queda.` : CONSENTIMIENTO_SALUD.resumen}</p></div>
      <div className="pila"><div className="fila entre"><h2>Qué compartes</h2><button type="button" className="enlace" onClick={() => ponV(BASICAS)}>Marcar lo básico</button></div><Elige v={metricas} pon={ponV} /></div>
      <div className="pila"><h2>Tu permiso</h2><Permiso />{Compartir}
        {e.fondo && <label className="marcar"><input type="checkbox" checked={fondo} onChange={(q) => ponFondo(q.target.checked)} /><i /><span>Actualizar también con la app cerrada<span className="suave chica" style={{ display: 'block' }}>Unas pocas veces al día. El sistema decide cuándo.</span></span></label>}
        <label className="marcar"><input type="checkbox" checked={si} onChange={(q) => ponSi(q.target.checked)} /><i /><span>{CONSENTIMIENTO_SALUD.casilla}</span></label></div>
      {e.fallo && <p className="error" role="alert">{e.fallo}</p>}
      <div className="pila junta"><button type="button" className="boton principal lleno" disabled={!si || !metricas.length || va} onClick={() => void haz(() => motor.conectar(metricas, compartir, fondo), 'Conectado.').then((ok) => { if (ok) scrollTo(0, 0) })}>{va ? 'Conectando' : metricas.length ? `Conectar ${sistema}` : 'Marca al menos un dato'}</button><Link href="/hoy" className="boton lleno">Ahora no</Link></div></section>}

    {x.salud.length > 0 && <><section className="pila"><h2>Lo último</h2><Ultimos salud={x.salud} metricas={permiso?.metricas ?? c?.metricas ?? []} /></section>
      <section className="pila"><h2>Tus semanas</h2><TablaMovil x={x} />{(() => { const o = [...new Set(x.salud.slice(-14).flatMap((s) => s.origen ?? []))]; return o.length > 0 && <p className="suave chica">Sale de {o.join(', ')}.</p> })()}<p className="suave chica">Son estimaciones de tu móvil y tu reloj: sirven para compararte contigo. No son pruebas médicas.</p></section></>}

    {permiso && !conecta && <section className="pila"><div className="fila entre"><h2>Qué compartes</h2><button type="button" className="enlace" aria-expanded={abre} onClick={() => ponA(!abre)}>{abre ? 'Cerrar' : 'Cambiar'}</button></div>
      {!abre && <p>{permiso.metricas.map((m) => metrica(m)?.t).join(', ')}. {permiso.compartir ? 'Los ve también tu preparador.' : 'Solo los ves tú.'}</p>}
      {abre && <><Elige v={metricas} pon={ponV} />{Compartir}{quita.length > 0 && <p className="nota-aviso"><Trazo n="atencion" />Se borra lo recogido de {quita.map((m) => metrica(m)?.t.toLowerCase()).join(', ')}.</p>}<button type="button" className="boton principal lleno" disabled={!cambia || !metricas.length || va} onClick={() => void haz(() => motor.cambia(metricas, compartir), 'Guardado.').then((ok) => { if (ok) ponA(false) })}>{va ? 'Guardando' : 'Guardar cambios'}</button><details className="memoria"><summary><span><b>Lo que aceptaste</b><span className="suave chica">El {corta(permiso.dado.slice(0, 10))}</span></span></summary><Permiso /></details></>}</section>}

    {(viva || x.salud.length > 0 || permiso) && <section className="pila junta"><h2>Dejarlo</h2>{viva && <button type="button" className="boton lleno" onClick={() => ponP('quitar')}>Desconectar</button>}<button type="button" className="boton lleno peligro" onClick={() => ponP('borrar')}>Borrar lo recogido</button></section>}
    {pide === 'quitar' && <Confirmar titulo="Desconectar" texto="La app deja de leer tu móvil. Lo que ya ha recogido se queda en tu diario." boton="Desconectar" hacer={() => quitar(false)} cerrar={() => ponP(null)} />}
    {pide === 'borrar' && <Confirmar titulo="Borrar lo recogido" texto="Desaparece todo lo que ha mandado tu móvil: de aquí, del servidor y de los dispositivos de tu preparador. Lo que has escrito tú no se toca. En tu móvil siguen estando." boton="Borrar" hacer={() => quitar(true)} cerrar={() => ponP(null)} />}
  </div></Lamina>
}
