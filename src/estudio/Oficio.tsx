import { Pliega } from '../ui/vista.tsx'
import { Firma } from '../ui/Isotipo.tsx'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { explicar, llamar } from '../datos/servidor.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { corta, hace, hoy, iso, num, sumar } from '../dominio/fechas.ts'
import { dias, enSeguimiento, historial, meses, oficio, porError, resumenMes, type EnCurso, type Intervencion } from '../dominio/oficio.ts'
import { ESPERA, ESTADOS, fichaTecnica, liberables, porCorregir } from '../dominio/tecnica.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Confirmar, Dato, Dialogo, Lamina, Segmento } from '../ui/piezas.tsx'
import { liberar } from './acciones.ts'
import { Estado, Mini } from './Tecnica.tsx'

const nombreMes = (m: string, corto = false) => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('es-ES', corto ? { month: 'short' } : { month: 'long', year: 'numeric' }).replace('.', '')
const mesAntes = (m: string, n = 1) => iso(new Date(+m.slice(0, 4), +m.slice(5) - 1 - n, 1)).slice(0, 7)
const CLASES = [['', 'Todo'], ['correccion', 'Correcciones'], ['evaluacion', 'Valoradas'], ['eco', 'Echo'], ['cine', 'Vídeo']] as const
/** «14 h» o «3 días»: el número grande y su unidad al lado */
const corto = (h: number | null) => { if (h === null) return { v: '–' }; if (h < 1) return { v: '<1', u: 'hora' }; const d = Math.round(h / 24); return h < 48 ? { v: Math.round(h), u: Math.round(h) === 1 ? 'hora' : 'horas' } : { v: d, u: 'días' } }
const pesa = (b: number) => b >= 1e9 ? `${num(b / 1e9, 2)} GB` : `${num(b / 1e6, b < 1e7 ? 1 : 0)} MB`

/** Coach Intelligence: qué queda abierto, qué se ha hecho y qué ha dado resultado. Solo cuenta lo registrado. */
export default function Oficio() {
  const d = useDatos(), { avisar } = useMarco(), xs = d.atletas, ej = (id: string) => d.ejercicios.get(id)?.nombre ?? 'Ejercicio', ms = meses(xs), [mes, ponMes] = useState(ms[0]!), o = oficio(xs, mes), a = oficio(xs, mesAntes(mes)), frases = resumenMes(o, a), ref = hoy()
  const cola = xs.flatMap((x) => porCorregir(x).map((t) => ({ t, x }))).sort((p, q) => p.t.creada.localeCompare(q.t.creada)), seg = enSeguimiento(xs), errores = porError(xs), [todos, ponTodos] = useState(false), [recuerda, ponR] = useState<EnCurso | null>(null)
  const indic = d.plantillas.flatMap((p) => p.tipo === 'indicacion' ? [p] : []), prox = xs.flatMap((x) => [...x.pasaportes.values()].flatMap((p) => p.reevaluar && p.reevaluar <= sumar(ref, 45) && fichaTecnica(x, p.ejercicioId) ? [{ x, p }] : [])).sort((p, q) => p.p.reevaluar!.localeCompare(q.p.reevaluar!))
  const copiar = async () => { try { await navigator.clipboard.writeText(`${nombreMes(mes)[0]!.toUpperCase()}${nombreMes(mes).slice(1)}\n${frases.join('\n')}`); avisar('Resumen copiado.') } catch { avisar('El navegador no deja copiar.') } }
  const comparado = (v: number, w: number) => w || v ? `${nombreMes(mesAntes(mes), true)}, ${w}` : ''
  return <Lamina titulo="Estudio" ancho={1760}><div className="pila ancha">
    <header><Firma de="COACHING STUDIO" /><h1>Estudio</h1><p className="suave">{cola.length ? `${cola.length} ${cola.length === 1 ? 'serie espera' : 'series esperan'} tu corrección.` : 'No hay ninguna serie esperando.'}{seg.some((s) => s.estado === 'por-validar') ? ` Y ${seg.filter((s) => s.estado === 'por-validar').length === 1 ? 'una respuesta' : `${seg.filter((s) => s.estado === 'por-validar').length} respuestas`} por validar.` : ''}</p></header>
    <div className="dos par"><div className="pila ancha">
      {cola.length > 0 && <section className="pila junta"><h2>Por corregir</h2><ul className="tomas">{cola.map(({ t, x }) => <li key={t.id}><Link href={`/equipo/${x.id}/estudio/${t.id}`} className="serie-toma"><Mini t={t} /><b>{x.ficha.nombre}</b><span className="suave chica">{ej(t.ejercicioId)}, {hace(t.fecha)}</span></Link></li>)}</ul></section>}
      <section className="pila junta"><h2>En marcha</h2>{seg.length ? <ul className="lista">{(todos ? seg : seg.slice(0, 6)).map((s) => <Sigue key={s.c.id} s={s} ej={ej} recordar={() => ponR(s)} />)}</ul> : <p className="suave">Ninguna corrección abierta. Cuando envíes una, aquí verás si la ha abierto y si la ha vuelto a grabar.</p>}{seg.length > 6 && !todos && <button type="button" className="enlace" onClick={() => ponTodos(true)}>Ver las {seg.length}</button>}</section>
      {prox.length > 0 && <section className="pila junta"><h2>Para volver a mirar</h2><ul className="lista">{prox.map(({ x, p }) => <li key={x.id + p.ejercicioId}><Link href={`/equipo/${x.id}/tecnica/${p.ejercicioId}`} className="fila-boton"><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{ej(p.ejercicioId)}</span></span><span className={p.reevaluar! <= ref ? 'pastilla oro' : 'suave'}>{p.reevaluar! <= ref ? 'Ya toca' : corta(p.reevaluar!)}</span></Link></li>)}</ul></section>}
      <Biblioteca indic={indic} ej={ej} />
    </div><div className="pila ancha">
      <div className="pliegas"><Pliega t="Tu mes" enAncho q={`${o.correcciones} ${o.correcciones === 1 ? 'corrección' : 'correcciones'}, ${o.conseguidas} ${o.conseguidas === 1 ? 'conseguida' : 'conseguidas'}.`}>{ms.length > 1 && <select className="entrada mes" aria-label="Mes" value={mes} onChange={(e) => ponMes(e.target.value)}>{ms.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select>}
        <dl className="datos menudos oficio">{([['Correcciones', o.correcciones, a.correcciones], ['Reevaluadas', o.reevaluadas, a.reevaluadas], ['Conseguidas', o.conseguidas, a.conseguidas]] as const).map(([t, v, w]) => <div key={t} className="dato"><dt>{t}</dt><dd>{v}</dd><dd className="suave previo">{comparado(v, w)}</dd></div>)}
          <Dato t="Hasta contestar" {...corto(o.respuesta)} /><Dato t="Hasta conseguirla" {...corto(o.resolucion === null ? null : o.resolucion * 24)} /><Dato t="Grabaciones" v={o.intentos === null ? '–' : num(o.intentos, 1)} u={o.intentos === null ? '' : 'por corrección'} /></dl>
        <Medio xs={xs} mes={mes} pon={ponMes} />
        <div className="pila junta">{frases.map((f) => <p key={f}>{f}</p>)}</div><div><button type="button" className="boton chico" onClick={() => void copiar()}>Copiar el resumen</button></div></Pliega>
      {errores.length > 0 && <Pliega t="Lo que más corriges" enAncho q={`${errores[0]!.error}, ${errores[0]!.veces} ${errores[0]!.veces === 1 ? 'vez' : 'veces'}.`}><ul className="lista">{errores.slice(0, 6).map((e) => <li key={e.error} className="fila entre" style={{ padding: '11px 0' }}><span className="crece"><b>{e.error}</b><br /><span className="suave chica">{e.atletas} {e.atletas === 1 ? 'persona' : 'personas'}</span></span><span className="num suave fijo">{e.conseguidas} de {e.veces} {e.veces === 1 ? 'conseguida' : 'conseguidas'}</span></li>)}</ul></Pliega>}</div>
    </div></div>
    <Historial hs={historial(xs, ej)} />
    <Espacio xs={xs} ej={ej} />
    {recuerda && <Recordar s={recuerda} ej={ej} cerrar={() => ponR(null)} />}
  </div></Lamina>
}
function Sigue({ s, ej, recordar }: { s: EnCurso; ej: (id: string) => string; recordar: () => void }) {
  const d = useDatos(), x = d.expediente(s.atletaId)!, aplazada = x.aplazadas.some((q) => q.clave === 'tec:' + s.c.id && q.hasta >= hoy()), espera = s.estado === 'enviada' || s.estado === 'vista' || s.estado === 'repetir'
  return <li className="sigue-cor"><Link href={`/equipo/${s.atletaId}/tecnica/${s.estado === 'por-validar' ? 'validar' : 'ver'}-${s.c.id}`} className="fila-boton"><span className="crece"><b>{s.quien}</b><br /><span className="suave chica">{ej(s.c.ejercicioId)}: {s.c.titulo.toLowerCase()}. {s.lleva < 1 ? 'De hoy' : `Hace ${dias(s.lleva)}`}</span></span><Estado e={s.estado} texto={ESTADOS[s.estado].coach} /></Link>{espera && s.lleva >= ESPERA && !aplazada && <button type="button" className="boton chico" onClick={recordar}>Recordárselo</button>}</li>
}
/** El texto sale escrito, pero lo manda el preparador: es un mensaje suyo */
function Recordar({ s, ej, cerrar }: { s: EnCurso; ej: (id: string) => string; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), n = s.quien.split(' ')[0], [t, pon] = useState(() => s.estado === 'enviada' ? `${n}, te dejé una corrección de ${ej(s.c.ejercicioId).toLowerCase()}. Mírala antes de volver a hacerlo.` : `${n}, la próxima vez que hagas ${ej(s.c.ejercicioId).toLowerCase()} grábame una serie. Quiero ver cómo va: ${s.c.titulo.toLowerCase()}.`), [sale, ponS] = useState(false)
  const mandar = async () => { ponS(true); try { await d.enviarMensaje(s.atletaId, t.trim()); await d.guardar('aplazada', `${s.atletaId}:apl:tec:${s.c.id}`, s.atletaId, { clave: 'tec:' + s.c.id, hasta: sumar(hoy(), 7) }); avisar('Mensaje en camino. Si sigue igual, volverá a salir en una semana.'); cerrar() } catch (e) { avisar(explicar(e)); ponS(false) } }
  return <Dialogo titulo={`Recordárselo a ${n}`} cerrar={cerrar}><label className="campo"><span>Mensaje</span><textarea rows={4} maxLength={600} value={t} onChange={(e) => pon(e.target.value)} /></label><button type="button" className="boton principal lleno" disabled={sale || !t.trim()} onClick={() => void mandar()}>Enviar mensaje</button></Dialogo>
}
/** Medio año de correcciones. Cada barra lleva a su mes. */
function Medio({ xs, mes, pon }: { xs: Expediente[]; mes: string; pon: (m: string) => void }) {
  const fin = hoy().slice(0, 7), ms = Array.from({ length: 6 }, (_, i) => mesAntes(fin, 5 - i)), vs = ms.map((m) => oficio(xs, m).correcciones), tope = Math.max(...vs); if (vs.filter(Boolean).length < 2) return null
  return <figure className="medio-ano"><figcaption className="suave chica">Correcciones enviadas cada mes</figcaption><ol>{ms.map((m, i) => <li key={m}><button type="button" aria-pressed={m === mes} aria-label={`${nombreMes(m)}: ${vs[i]}`} onClick={() => pon(m)}><b className="num">{vs[i]}</b><i style={{ height: `${Math.max(3, (vs[i]! / tope) * 84)}px` }} /><span>{nombreMes(m, true)}</span></button></li>)}</ol></figure>
}
function Biblioteca({ indic, ej }: { indic: { id: string; nombre: string; texto: string; ejercicioId?: string; error?: string }[]; ej: (id: string) => string }) {
  const d = useDatos(), { avisar } = useMarco(), [q, ponQ] = useState(''), [ve, ponV] = useState<string | null>(null), [t, ponT] = useState(''), [borra, ponB] = useState(false), llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), xs = indic.filter((p) => !q || llano(`${p.nombre} ${p.texto} ${p.error ?? ''} ${p.ejercicioId ? ej(p.ejercicioId) : ''}`).includes(llano(q))), p = indic.find((k) => k.id === ve)
  const guardar = async () => { const v = d.plantillas.find((k) => k.id === ve); if (!v || v.tipo !== 'indicacion') return; const { id, ...r } = v; if (await d.guardar('plantilla', id, null, { ...r, texto: t.trim() })) { avisar('Indicación guardada.'); ponV(null) } }
  return <section className="pila junta"><h2>Tus indicaciones</h2>{!indic.length ? <p className="suave">Cuando escribas una corrección podrás guardarla aquí y volver a usarla con otra persona.</p> : <>{indic.length > 6 && <input className="entrada" type="search" aria-label="Buscar en tus indicaciones" placeholder="Buscar" value={q} onChange={(e) => ponQ(e.target.value)} />}<ul className="lista">{xs.map((k) => <li key={k.id}><button type="button" className="fila-boton" onClick={() => { ponV(k.id); ponT(k.texto) }}><span className="crece"><b>{k.texto}</b><br /><span className="suave chica">{[k.ejercicioId && ej(k.ejercicioId), k.error?.toLowerCase()].filter(Boolean).join(', ') || 'Cualquier ejercicio'}</span></span></button></li>)}</ul>{!xs.length && <p className="suave">Ninguna dice eso.</p>}</>}
    {p && !borra && <Dialogo titulo="Indicación" cerrar={() => ponV(null)}><label className="campo"><span>Qué le dices</span><textarea rows={3} maxLength={400} value={t} onChange={(e) => ponT(e.target.value)} /></label><button type="button" className="boton principal lleno" disabled={!t.trim() || t.trim() === p.texto} onClick={() => void guardar()}>Guardar</button><button type="button" className="enlace" onClick={() => ponB(true)}>Borrarla</button></Dialogo>}
    {p && borra && <Confirmar titulo="Borrar la indicación" texto="Las correcciones que ya la llevan se quedan igual." boton="Borrar" cerrar={() => ponB(false)} hacer={async () => { if (await d.borrar('plantilla', p.id)) { avisar('Indicación borrada.'); ponB(false); ponV(null) } }} />}
  </section>
}
function Historial({ hs }: { hs: Intervencion[] }) {
  const [clase, ponC] = useState<(typeof CLASES)[number][0]>(''), [quien, ponQ] = useState(''), [n, ponN] = useState(12), gente = [...new Map(hs.map((h) => [h.atletaId, h.quien]))], xs = hs.filter((h) => (!clase || h.clase === clase) && (!quien || h.atletaId === quien)); if (!hs.length) return null
  return <div className="pliegas"><Pliega t="Historial" n={hs.length} enAncho q={`Lo último, ${hs[0]!.quien}, ${hs[0]!.que[0]!.toLowerCase() + hs[0]!.que.slice(1)}.`}><div className="fila entre envuelve">{gente.length > 1 && <select className="entrada mes" aria-label="Persona" value={quien} onChange={(e) => { ponQ(e.target.value); ponN(12) }}><option value="">Todo el equipo</option>{gente.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>}</div>
    <Segmento ceñido nombre="Qué mostrar" v={clase} op={CLASES} alCambiar={(k) => { ponC(k); ponN(12) }} />
    <ul className="lista">{xs.slice(0, n).map((h, i) => <li key={i}><Link href={h.ir} className="fila-boton"><span className="crece"><b>{h.quien}: {h.que.toLowerCase()}</b><br /><span className="suave chica">{h.detalle}</span></span><span className="suave fijo">{corta(iso(new Date(h.at)))}</span></Link></li>)}</ul>{!xs.length && <p className="suave">Nada de esto todavía.</p>}{xs.length > n && <button type="button" className="enlace" onClick={() => ponN(n + 20)}>Ver más</button>}</Pliega></div>
}
/** Cuánto ocupan los archivos y qué se puede soltar sin perder lo que se dijo */
function Espacio({ xs, ej }: { xs: Expediente[]; ej: (id: string) => string }) {
  const d = useDatos(), { avisar } = useMarco(), [uso, ponUso] = useState<Record<string, number> | null>(null), [error, ponE] = useState(''), [pide, ponP] = useState(false), sobran = useMemo(() => xs.flatMap((x) => liberables(x).map((t) => ({ x, t }))), [xs]), total = uso ? Object.values(uso).reduce((p, q) => p + q, 0) : 0, soltaria = sobran.reduce((p, q) => p + (q.t.archivo.bytes ?? 0), 0), tope = 1e9
  useEffect(() => { if (d.modo === 'servidor') llamar<Record<string, number>>('uso_estudio').then(ponUso).catch((e) => ponE(explicar(e))) }, [d.modo, sobran.length])
  if (d.modo !== 'servidor' && !sobran.length) return null
  return <section className="pila junta"><h2>Espacio</h2>{uso ? <><p>{pesa(total)} en vídeos, fotos y voz, de {pesa(tope)}.</p><div className="lleno-de" role="img" aria-label={`${Math.round((total / tope) * 100)} % ocupado`}><i style={{ width: `${Math.min(100, (total / tope) * 100)}%` }} /></div><ul className="lista">{Object.entries(uso).filter(([, v]) => v > 0).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([id, v]) => <li key={id} className="fila entre" style={{ padding: '10px 0' }}><span>{xs.find((x) => x.id === id)?.ficha.nombre ?? (id === d.usuario.id ? 'Tus vídeos de ejercicios' : 'Otra persona')}</span><span className="num suave">{pesa(v)}</span></li>)}</ul></> : error ? <p className="suave">{error}</p> : null}
    {sobran.length > 0 ? <><p className="suave">{sobran.length} {sobran.length === 1 ? 'vídeo tiene' : 'vídeos tienen'} más de tres meses y ya {sobran.length === 1 ? 'está resuelto' : 'están resueltos'}. No {sobran.length === 1 ? 'es' : 'son'} ni la primera serie, ni la última, ni la mejor.</p><div><button type="button" className="boton chico" onClick={() => ponP(true)}>Liberar {soltaria ? pesa(soltaria) : 'espacio'}</button></div></> : <p className="suave">No sobra ningún vídeo.</p>}
    {pide && <Confirmar titulo="Liberar espacio" texto={`Se borra el archivo de ${sobran.length} ${sobran.length === 1 ? 'vídeo' : 'vídeos'}: ${[...new Set(sobran.map((q) => `${q.x.ficha.nombre.split(' ')[0]}, ${ej(q.t.ejercicioId).toLowerCase()}`))].slice(0, 4).join('; ')}${sobran.length > 4 ? ' y otros' : ''}. Se quedan la fecha, la serie, la miniatura y todo lo que dijiste. No se puede deshacer.`} boton="Liberar" cerrar={() => ponP(false)} hacer={async () => { let n = 0; for (const { x, t } of sobran) if (await liberar(d, x, t)) n++; avisar(`${n} ${n === 1 ? 'vídeo liberado' : 'vídeos liberados'}.`); ponP(false) }} />}
  </section>
}
