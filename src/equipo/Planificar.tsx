import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { finBloque, semanaBloque } from '../dominio/bloque.ts'
import { corta, diasEntre, hace, hoy, iso, lunes, sumar } from '../dominio/fechas.ts'
import { ESTADOS_VIDEO, VIDEO, videosDe, type EstadoVideo } from '../dominio/notas.ts'
import { porMirar } from '../dominio/tecnica.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Lamina, Segmento } from '../ui/piezas.tsx'
import { Pliega } from '../ui/vista.tsx'
import { Previsto } from './Previsto.tsx'
import { Tiempos } from './Tiempos.tsx'
import { Renovar } from './Renovar.tsx'
import './planificar.css'

const N = 10, DIA = (a: string, b: string) => diasEntre(a, b)
/** Todo lo que hay que preparar, de lo que caduca antes a lo que tiene margen */
export function Planificar() {
  const d = useDatos(), ref = hoy(), xs = d.atletas
  const borradores = xs.flatMap((x) => x.planes.filter((p) => p.estado === 'borrador').map((p) => ({ x, p }))), altas = xs.filter((x) => !x.rutina && !x.dieta), objetivos = xs.flatMap((x) => x.objetivos.flatMap((o) => o.estado === 'abierto' && o.para ? [{ x, o, n: diasEntre(ref, o.para) }] : [])).sort((a, b) => a.n - b.n)
  const porVer = xs.flatMap((x) => porMirar(x)), vs = xs.flatMap((x) => videosDe(x, d.charla(x.id), d.usuario.id)), vPend = vs.filter((v) => v.estado === 'pendiente').length, quien = (ns: string[]) => { const u = [...new Set(ns)]; return u.length > 3 ? `${u.slice(0, 3).join(', ')} y ${u.length - 3} más` : u.join(', ') }, pasados = objetivos.filter((q) => q.n < 0).length
  return <Lamina titulo="Planificar" ancho={1760}><div className="pila ancha">
    <header><h1>Planificar</h1></header>
    {xs.length ? <><Previsto /><Renovar /><Mapa xs={xs} /></> : <p className="suave">Cuando tengas clientes, aquí verás cuándo termina el plan de cada uno.</p>}
    <section className="pila junta"><h2>Sin cerrar</h2><div className="pliegas en-dos">
      {altas.length > 0 && <Pliega t="Sin ningún plan" n={altas.length} q={quien(altas.map((x) => x.ficha.nombre))}><ul className="lista">{altas.map((x) => <li key={x.id}><Link className="fila-boton" href={`/equipo/${x.id}${x.inicial?.enviada ? '/alta' : ''}`}><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{x.inicial?.enviada ? 'Su primer plan está preparado para que lo revises' : 'Falta su cuestionario'}</span></span></Link></li>)}</ul></Pliega>}
      {borradores.length > 0 && <Pliega t="Borradores" n={borradores.length} q={quien(borradores.map(({ x }) => x.ficha.nombre))}><ul className="lista">{borradores.map(({ x, p }) => <li key={p.id}><Link className="fila-boton" href={`/equipo/${x.id}/${p.tipo}`}><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{p.tipo === 'rutina' ? 'Rutina' : 'Dieta'} empezada {hace(iso(new Date(p.creado)), ref)}</span></span></Link></li>)}</ul></Pliega>}
      {porVer.length > 0 && <Pliega t="Series por corregir" n={porVer.length} q={quien(xs.filter((x) => porMirar(x).length).map((x) => x.ficha.nombre))}><Series xs={xs} /></Pliega>}
      {objetivos.length > 0 && <Pliega t="Objetivos con fecha" n={objetivos.length} q={pasados ? `${pasados} ya ${pasados === 1 ? 'ha' : 'han'} pasado de fecha.` : `El primero, ${objetivos[0]!.x.ficha.nombre}: ${objetivos[0]!.o.titulo}.`}><ul className="lista">{objetivos.map(({ x, o, n }) => <li key={o.id}><Link className="fila-boton" href={`/equipo/${x.id}/tareas`}><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{o.titulo}</span></span><span className={'chica fijo' + (n < 0 ? ' oro' : ' suave')}>{n < 0 ? `Pasó el ${corta(o.para!)}` : n < 14 ? n === 0 ? 'Hoy' : `${n} días` : `${Math.floor(n / 7)} semanas`}</span></Link></li>)}</ul></Pliega>}
      <Pliega t="Vídeos del chat" {...(vPend > 0 && { n: vPend })} q={vPend ? 'Por ver.' : vs.length ? 'Todos corregidos.' : 'Cuando un cliente te mande uno, aparecerá aquí.'}><Videos /></Pliega>
      <Tiempos />
    </div></section>
  </div></Lamina>
}
/** Las próximas semanas de todos en una misma línea: quién se queda sin plan y cuándo se junta el trabajo */
function Mapa({ xs }: { xs: Expediente[] }) {
  const [todos, pon] = useState(false), MAX = 6
  const ref = hoy(), l0 = lunes(ref), fin = sumar(l0, N * 7), ls = Array.from({ length: N }, (_, i) => sumar(l0, i * 7)), pos = (f: string) => Math.max(0, Math.min(100, (DIA(l0, f) / (N * 7)) * 100))
  const fila = (x: Expediente) => { const r = x.rutina, b = r?.contenido.bloque, hasta = r?.hasta ?? (b && finBloque(r!.contenido)) ?? null; return { x, r, b, hasta, sig: x.siguiente, dieta: x.dieta?.hasta ?? null } }, fs = xs.map(fila).sort((a, b) => (a.r ? a.hasta ?? '9' : '0').localeCompare(b.r ? b.hasta ?? '9' : '0') || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre, 'es'))
  // de entrada, solo quien se queda sin plan o tiene fecha: los demás no piden nada
  const conFecha = fs.filter((q) => !q.r || q.hasta || q.dieta).slice(0, MAX), corto = conFecha.length ? conFecha : fs.slice(0, MAX)
  return <section className="pila junta"><div className="fila entre envuelve"><h2>Próximas diez semanas</h2><p className="suave chica fila"><span className="fijo"><i className="mapa-clave" />Rutina</span><span className="fijo"><i className="mapa-clave desc" />Descarga</span><span className="fijo"><i className="mapa-clave sig" />Bloque siguiente</span><span className="fijo"><i className="mapa-clave punto" />Fin de dieta</span></p></div>
    <div className="mapa"><div className="mapa-fila mapa-cab" aria-hidden="true"><span /><div>{ls.map((l) => <span key={l}>{corta(l)}</span>)}</div></div>
      {(todos ? fs : corto).map(({ x, r, b, hasta, sig, dieta }) => { const quedan = hasta ? DIA(ref, hasta) : null, dice = !r ? 'Sin rutina' : hasta ? quedan! < 0 ? `Terminó el ${corta(hasta)}` : `Hasta el ${corta(hasta)}` : 'Sin fecha de fin', w = b && semanaBloque(r!.contenido, ref); return <Link key={x.id} href={`/equipo/${x.id}/rutina`} className="mapa-fila"><span><b>{x.ficha.nombre}</b><span className={'chica ' + (!r || (quedan !== null && quedan <= 7 && !sig) ? 'oro' : 'suave')}>{dice}{w && !w.antes && quedan !== null && quedan >= 0 ? `, semana ${w.k + 1} de ${w.n}` : ''}</span></span>
        <div>{ls.map((l) => <i key={l} className="raya" />)}{r && (!hasta || hasta >= l0) && <i className={'tramo' + (hasta ? '' : ' abierto')} style={{ left: 0, width: `${hasta ? pos(sumar(hasta, 1)) : 100}%` }} />}
          {b?.semanas.map((s, k) => { const f = sumar(b.inicio, k * 7); return s.descarga && f >= l0 && f < fin ? <i key={k} className="tramo desc" style={{ left: `${pos(f)}%`, width: `${100 / N}%` }} /> : null })}
          {sig?.contenido.bloque && sig.contenido.bloque.inicio < fin && <i className="tramo sig" style={{ left: `${pos(sig.contenido.bloque.inicio)}%`, width: `${pos(sumar(finBloque(sig.contenido)!, 1)) - pos(sig.contenido.bloque.inicio)}%` }} />}
          {dieta && dieta >= l0 && dieta < fin && <i className="fin-dieta" title={`Fin de dieta el ${corta(dieta)}`} style={{ left: `${pos(dieta)}%` }} />}</div></Link> })}</div>{fs.length > corto.length && <button type="button" className="enlace" style={{ justifySelf: 'start' }} aria-expanded={todos} onClick={() => pon(!todos)}>{todos ? 'Ver menos' : `Ver los ${fs.length}`}</button>}</section>
}
/** Series que han llegado al estudio y nadie ha mirado todavía */
function Series({ xs }: { xs: Expediente[] }) {
  const d = useDatos(), ref = hoy(), ts = xs.flatMap((x) => porMirar(x).map((q) => ({ ...q, x }))).sort((a, b) => a.t.creada.localeCompare(b.t.creada))
  if (!ts.length) return null
  return <ul className="lista">{ts.map(({ x, t, que, ir }) => <li key={t.id}><Link className="fila-boton" href={ir}>{t.mini && <span className="mini-toma"><img src={t.mini} alt="" /></span>}<span className="crece"><b>{x.ficha.nombre}</b><br />{d.ejercicios.get(t.ejercicioId)?.nombre}<br /><span className="suave chica">{que === 'validar' ? 'Ha vuelto a grabarlo ' : 'Llegó '}{hace(t.fecha, ref)}</span></span></Link></li>)}</ul>
}
type Ver = EstadoVideo | 'todos'
/** Vídeos que han llegado por mensaje. El estado va en las notas privadas, así que es el mismo en todos los dispositivos. */
function Videos() {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), [ver, pon] = useState<Ver>('pendiente'), yo = d.usuario.id
  const vs = d.atletas.flatMap((x) => videosDe(x, d.charla(x.id), yo).map((v) => ({ ...v, x }))).sort((a, b) => a.m.creado.localeCompare(b.m.creado)), lista = ver === 'todos' ? [...vs].reverse() : vs.filter((v) => v.estado === ver), poner = (x: Expediente, id: string, e: EstadoVideo) => d.guardar('nota', VIDEO + id, x.id, { texto: e, at: new Date().toISOString() })
  // antes el estado se guardaba solo en este navegador: se pasa a la cuenta la primera vez y se borra de aquí
  useEffect(() => { void (async () => { try { for (const v of vs) { const k = `sayago:video:${yo}:${v.x.id}:${v.m.id}`, q = localStorage.getItem(k); if (!q) continue; if (v.x.notas.some((n) => n.id === VIDEO + v.m.id) || await poner(v.x, v.m.id, q === 'Corregido' ? 'corregido' : 'otra')) localStorage.removeItem(k) } } catch { /* sin almacenamiento local no hay nada que pasar */ } })() }, [vs.length]) // eslint-disable-line
  const marca = async (x: Expediente, id: string, e: EstadoVideo, antes: EstadoVideo) => { if (await poner(x, id, e)) avisar(`${ESTADOS_VIDEO[e]}.`, { texto: 'Deshacer', hacer: () => void poner(x, id, antes) }) }
  return <section className="pila"><Segmento nombre="Vídeos" v={ver} op={[['pendiente', 'Por ver'], ['otra', 'Repetir'], ['corregido', 'Corregidos'], ['todos', 'Todos']]} alCambiar={pon} />
    {lista.length ? <ul className="lista">{lista.slice(0, 40).map((v) => <li key={v.m.id} className="video-fila"><Link className="fila-boton" href={`/equipo/${v.x.id}/mensajes/${encodeURIComponent(v.m.id)}`}><span className="crece"><b>{v.x.ficha.nombre}</b><br />{v.titulo}<br /><span className="suave chica">{hace(iso(new Date(v.m.creado)), ref).replace(/^./, (c) => c.toUpperCase())}{ver === 'todos' ? `. ${ESTADOS_VIDEO[v.estado]}` : ''}</span></span></Link>
      <div className="fila">{v.estado !== 'corregido' && <button type="button" className="boton chico" onClick={() => void marca(v.x, v.m.id, 'corregido', v.estado)}>Corregido</button>}{v.estado === 'pendiente' && <button type="button" className="boton chico" onClick={() => void marca(v.x, v.m.id, 'otra', v.estado)}>Pedida otra</button>}{v.estado === 'corregido' && <button type="button" className="enlace" onClick={() => void marca(v.x, v.m.id, 'pendiente', v.estado)}>Volver a abrir</button>}</div></li>)}</ul>
      : <p className="suave">{ver === 'pendiente' ? vs.length ? 'Todos corregidos.' : 'Cuando un cliente te mande un vídeo de una serie, aparecerá aquí.' : 'Ninguno.'}</p>}
    <p className="suave chica">Contestar a un cliente después de recibir su vídeo ya lo da por corregido. Marcarlo aquí no le envía nada.</p></section>
}
