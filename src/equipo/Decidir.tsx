import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { caso, clave, comparativa, conKcal, enLote, junta, mensajeDe, porEjercicio, seAprueba, toca, type Caso, type Opcion } from '../dominio/decidir.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { DelMovil } from '../ui/Movil.tsx'
import { BORRADOR } from '../dominio/notas.ts'
import { claveAparte } from '../dominio/pendientes.ts'
import type { Mensaje, Revision } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { laJornada, ponJornada } from './jornada.ts'
import './decidir.css'

type Rev = Revision & { id: string }
/** El caso de quien se tiene delante, siempre con lo último que ha llegado */
export function useCaso(rev?: Rev): { c: Caso; sin: Mensaje[] } {
  const { d, x } = useSujeto(), charla = d.charla(x.id), yo = d.usuario.id, sin = useMemo(() => charla.filter((m) => m.autorId !== yo && !m.leido), [charla, yo]), ref = hoy()
  return { sin, c: useMemo(() => caso(x, d.ejercicios, d.alimentos, ref, { rev, mensajes: sin, reglas: d.reglas }), [x, d.ejercicios, d.alimentos, ref, rev, sin, d.reglas]) }
}
export interface Listo { id: string; c: Caso; /** hay un cambio preparado y nada que obligue a pararse */ listo: boolean }
/** Todos a la vez, para el Radar. Se rehace solo cuando cambia algo de alguien. */
export function useCasos(): Listo[] {
  const d = useDatos(), ref = hoy(), yo = d.usuario.id, xs = d.atletas, rs = d.reglas
  return useMemo(() => xs.map((x) => { const v = guardados.get(x), rev = x.revisiones.find((r) => !x.respuestas.has(r.id)), sin = d.charla(x.id).filter((m) => m.autorId !== yo && !m.leido), k = `${ref}|${rev?.id ?? ''}|${sin.map((m) => m.id).join()}`; if (v && v.k === k && v.rs === rs) return v.l; const c = caso(x, d.ejercicios, d.alimentos, ref, { rev, mensajes: sin, reglas: rs }), l = { id: x.id, c, listo: seAprueba(c) }; guardados.set(x, { k, rs, l }); return l }), [xs, rs, ref, yo, d.ejercicios, d.alimentos]) // eslint-disable-line
}
const guardados = new WeakMap<object, { k: string; rs: unknown; l: Listo }>()
/** Lo que cambia la decisión: si esto se mueve mientras se decide, la propuesta de antes ya no vale */
const huella = (c: Caso, rev?: Rev) => JSON.stringify([c.opciones.map((o) => [clave(o), ...o.planes.map((p) => p.base.id)]), c.freno.map((q) => q.que), c.pide, rev?.comentario, rev?.molestias])
const NIVEL = { alta: 'Confianza alta', media: 'Confianza media', baja: 'Confianza baja' }

/** Qué se decide, qué cambia exactamente, qué se le dice y cuándo se vuelve a mirar. Una sola aprobación lo publica todo, o nada. */
export function Decidir({ rev, c, sin, hecho, posponer, sola }: { rev?: Rev | undefined; c: Caso; sin: Mensaje[]; hecho: () => void; posponer: () => void; /** no queda nadie detrás */ sola?: boolean }) {
  const { d, x, base } = useSujeto(), { avisar, avisarEnvio } = useMarco(), [, ir] = useLocation(), ref = hoy(), n1 = x.ficha.nombre.split(' ')[0]!, h = huella(c, rev), [vista, ponVista] = useState(h), cambio = vista !== h
  const alto = c.opciones.find((o) => o.id === c.elegida)!, [os, ponOs] = useState<Opcion[]>([alto]), propio = (q: Opcion[]) => mensajeDe(x, c, q, d.ejercicios, { rev, reglas: d.reglas }), [texto, ponT] = useState(() => propio([alto])), auto = useRef(texto), [dias, ponD] = useState(alto.dias), [leido, ponL] = useState(false), [atiende, ponA] = useState(false), [cierra, ponC] = useState(c.anterior?.medido ?? ''), [siCierra, ponSC] = useState(!!c.anterior?.medido), [ocupado, ocupa] = useState(false), [quita, ponQuita] = useState<string | null>(null), ya = useRef(false), caja = useRef<HTMLTextAreaElement>(null), [estado, dice] = useState('')
  const k = `decidir:${x.id}:${rev?.id ?? 'sin'}`, listo = useRef(false)
  const elige = (q: Opcion[]) => { ponQuita(null); ponOs(q); ponD(Math.min(...q.map((o) => o.dias))); if (texto === auto.current) { const t = propio(q); auto.current = t; ponT(t) } }
  // lo que se deja a medias se retoma: en este dispositivo al momento y en los demás, en cuanto sincroniza
  useEffect(() => { let vivo = true; void d.borradorRevision(k).catch(() => undefined).then((q) => { if (!vivo) return; const n = q ?? x.notas.find((z) => z.id === BORRADOR + x.id)?.texto; try { const b = n ? JSON.parse(n) as { h: string; t: string; ids: string[]; d: number; r?: string } : null; if (b && b.r === rev?.id && b.t.trim()) { ponT(b.t); const v = b.ids.flatMap((id) => c.opciones.find((o) => o.id === id) ?? []); if (v.length) { ponOs(v); ponD(b.d) } dice('Borrador recuperado.') } } catch { /* de otra versión: se empieza de nuevo */ } listo.current = true }); return () => { vivo = false } }, [k]) // eslint-disable-line
  const guardado = useRef(''), guarda = (t: string, todo = false) => { const b = t === auto.current ? null : JSON.stringify({ h, t, ids: os.map((o) => o.id), d: dias, ...(rev && { r: rev.id }) }); void d.borradorRevision(k, b).then(() => dice(b ? 'Borrador guardado.' : '')).catch(() => dice('No se pudo guardar el borrador.')); if (todo && b && b.length < 3000 && b !== guardado.current) { guardado.current = b; void d.guardar('nota', BORRADOR + x.id, x.id, { texto: b, at: new Date().toISOString() }) } }
  const recalcula = () => { ponVista(h); ponL(false); elige([c.opciones.find((o) => o.id === c.elegida)!]) }

  const piensa = c.freno.length > 0, respondida = texto !== auto.current || atiende, cambia = os.some((o) => toca(o) !== 'nada')
  const falta = cambio ? 'Hay datos nuevos: mira la propuesta otra vez.' : piensa && !leido ? 'Léelo y márcalo antes de aprobar.' : c.pide.length && !respondida ? 'Te pide algo: contéstalo en el mensaje.' : rev && !texto.trim() ? 'Escribe la respuesta.' : piensa && !texto.trim() ? 'Escríbele algo: con esto no conviene callar.' : ''
  const aprueba = async (con = os) => {
    if (ya.current || (con === os && falta)) return; ya.current = true; ocupa(true)
    try {
      const l = enLote({ x, caso: c, os: con, texto, dias, ref, ahora: new Date().toISOString(), rev, leido: sin.at(-1)?.creado, atiende: d.pendientesMios.filter((p) => p.atletaId === x.id && p.clase === 'carga').map(claveAparte), cierra: siCierra ? cierra : undefined, descarta: con === os && quita !== null ? { que: alto.titulo, por: quita } : undefined, nuevo: nuevoId, registro: (id) => { const r = d.registros.get(id); return r && !r.borrado ? r : null } })
      if ('error' in l) { avisar(l.error); return }
      if (await d.decidir(x.id, l.ops, l.si, texto === auto.current ? undefined : [k, JSON.stringify({ h, t: texto, ids: con.map((o) => o.id), d: dias, ...(rev && { r: rev.id }) })])) { await d.borradorRevision(k, null).catch(() => {}); avisarEnvio(con.some((o) => toca(o) !== 'nada') ? `Publicado para ${n1}.` : rev ? 'Respuesta enviada.' : 'Decisión guardada.'); hecho() }
    } finally { ya.current = false; ocupa(false) }
  }
  /** Abre el cambio en el editor de siempre, como borrador. No ve nada hasta que se apruebe allí. */
  const modifica = async () => { const p = os.flatMap((o) => o.planes)[0]; const j = laJornada(); if (j) ponJornada({ ...j, fuera: true }); if (!p) return ir(`${base}/${rev || toca(alto) !== 'dieta' ? 'rutina' : 'dieta'}`)
    if (x.planes.some((q) => q.tipo === p.tipo && q.estado === 'borrador')) { avisar('Ya hay un borrador empezado: se abre ese.'); return ir(`${base}/${p.tipo}`) }
    if (await d.guardar('plan', nuevoId(), x.id, { tipo: p.tipo, estado: 'borrador', version: 0, motivo: os.map((o) => o.titulo).join('. ').slice(0, 900), contenido: p.contenido, basadoEn: p.base.id, creado: new Date().toISOString(), ...(p.hasta && { hasta: p.hasta }) })) { guarda(texto, true); ir(`${base}/${p.tipo}`) } }
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {})
  teclas.current = (e) => { if (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter' || document.querySelector('dialog[open]')) return; e.preventDefault(); void aprueba() }
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const una = (id: Opcion['id']) => c.opciones.find((o) => o.id === id)!

  return <section className="decide pila" aria-label="Decidir">
    {cambio && <div role="alert" className="decide-nuevo"><p><b>Han llegado datos nuevos.</b> La propuesta se ha vuelto a calcular y puede ser otra.</p><button type="button" className="boton chico" onClick={recalcula}>Ver la propuesta nueva</button></div>}
    {piensa && <div className="decide-freno"><h3><Trazo n="atencion" />Léelo antes de decidir</h3><ul>{c.freno.map((q) => <li key={q.que}><b>{q.que}.</b>{q.frase && <span> «{q.frase.replace(/^[«"]|[»"]$/g, '')}»</span>}</li>)}</ul><p className="suave chica">La app no diagnostica ni sabe qué lo causa. Por eso aquí no hay nada escrito por ti.</p><label className="marcar"><input type="checkbox" checked={leido} onChange={(e) => ponL(e.target.checked)} /><i />Lo he leído y decido yo</label></div>}
    {c.pide.length > 0 && <div className="decide-pide"><h3>{c.pide.length === 1 ? 'Te pide algo' : `Te pide ${c.pide.length} cosas`}</h3><ul>{c.pide.map((q) => <li key={q}>«{q}»</li>)}</ul>{texto === auto.current && <label className="marcar"><input type="checkbox" checked={atiende} onChange={(e) => ponA(e.target.checked)} /><i />Ya está contestado</label>}</div>}
    <section className="pila junta"><h3>Qué haces</h3><ul className="opciones-caso">{c.opciones.map((o0) => { const o = os.find((q) => q.id === o0.id) ?? o0, si = os.some((q) => q.id === o.id); return <li key={o.id} data-si={si || undefined}><button type="button" aria-pressed={si} disabled={ocupado} onClick={() => elige(junta(os, o))}><i aria-hidden="true" /><span><b>{o.titulo}</b><span className="suave chica">{o.id === c.elegida && !piensa ? 'La que propone la app. ' : ''}{o.fuera ?? (toca(o) === 'nada' ? 'No cambia su plan' : NIVEL[o.confianza.nivel])}</span></span></button>{si && <Detalle o={o} ajusta={o.id === 'kcal' || o.id === 'kcal-mitad' ? (n) => elige(os.map((q) => q.id === o.id ? conKcal(q, n, d.ejercicios, d.alimentos) : q)) : undefined} />}</li> })}</ul>
      {c.reglas.length > 0 && <p className="suave chica">Con tus reglas: {c.reglas.join('. ')}.</p>}</section>
    {c.anterior && <div className="pila junta decide-antes"><label className="marcar"><input type="checkbox" checked={siCierra} onChange={(e) => ponSC(e.target.checked)} /><i /><span><b>Cerrar la decisión anterior</b><br /><span className="suave chica">{c.anterior.q.accion}, semana del {corta(c.anterior.q.semana)}. {c.anterior.q.motivo.slice(0, 160)}</span></span></label>{siCierra && <textarea className="entrada" rows={2} maxLength={900} aria-label="Qué ha pasado desde entonces" placeholder="Qué ha pasado desde entonces" value={cierra} onChange={(e) => ponC(e.target.value)} />}</div>}
    <section className="pila junta"><h3>{rev ? `Lo que le contestas a ${n1}` : `Mensaje para ${n1}`}</h3>
      <textarea ref={caja} className="entrada" aria-label={`Tu respuesta para ${x.ficha.nombre}`} rows={rev ? 8 : 4} maxLength={3000} disabled={ocupado} placeholder={piensa ? 'Escríbelo tú: esto pide leerlo despacio' : rev ? '' : 'Sin mensaje, solo se guarda la decisión'} value={texto} onChange={(e) => { ponT(e.target.value); guarda(e.target.value) }} onBlur={() => listo.current && guarda(texto, true)} />
      <p className="suave chica fila entre" role="status"><span>{estado || (texto && texto === auto.current ? 'Escrito con sus datos y tu decisión. Sale cuando lo apruebas.' : '')}</span>{texto !== auto.current && auto.current && <button type="button" className="enlace" onClick={() => { const t = propio(os); auto.current = t; ponT(t); guarda(t) }}>Volver a escribirlo</button>}</p></section>
    <label className="campo decide-cuando"><span>Volver a mirarlo</span><select value={dias} disabled={ocupado} onChange={(e) => ponD(+e.target.value)}>{[...new Set([3, 7, 10, 14, 21, 28, 42, dias])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n % 7 ? `En ${n} días` : n === 7 ? 'En una semana' : `En ${n / 7} semanas`}, el {corta(sumar(ref, n))}</option>)}</select></label>
    {quita !== null && <label className="campo"><span>Por qué descartas «{alto.titulo.toLowerCase()}»</span><input value={quita} maxLength={300} placeholder="Solo lo ves tú. Puedes dejarlo vacío" onChange={(e) => ponQuita(e.target.value)} /></label>}
    <div className="decide-pie"><p className="suave chica" role="status">{falta || (cambia ? `Publica ${os.filter((o) => toca(o) !== 'nada').map((o) => toca(o) === 'dieta' ? o.ficha ? 'los pasos' : 'la dieta' : 'la rutina').join(' y ')}${texto.trim() ? rev ? ', responde' : ', le escribe' : ''} y vuelve el ${corta(sumar(ref, dias))}.` : `${texto.trim() ? rev ? 'Responde' : 'Le escribe' : 'Guarda la decisión'} y vuelve el ${corta(sumar(ref, dias))}. No cambia el plan.`)}</p>
      <button type="button" className="boton principal lleno" title="Ctrl Enter" disabled={!!falta || ocupado} onClick={() => void aprueba()}>{sola ? 'Aprobar' : 'Aprobar y siguiente'}</button></div>
      <div className="decide-mas"><button type="button" className="boton chico" disabled={ocupado} onClick={() => void modifica()}>Modificar propuesta</button><button type="button" className="boton chico" aria-pressed={os[0]!.id === 'mantener'} disabled={ocupado} onClick={() => elige([una('mantener')])}>Mantener</button>{toca(alto) !== 'nada' && <button type="button" className="boton chico" aria-pressed={quita !== null} disabled={ocupado} onClick={() => { elige([una('mantener')]); ponQuita('') }}>Descartar propuesta</button>}<button type="button" className="boton chico" aria-pressed={os[0]!.id === 'datos'} disabled={ocupado} onClick={() => elige([una('datos')])}>Pedir información</button><button type="button" className="boton chico" disabled={ocupado} onClick={posponer}>Posponer</button></div>
  </section>
}

function Detalle({ o, ajusta }: { o: Opcion; ajusta?: ((n: number) => void) | undefined }) {
  const cs = o.planes.flatMap((p) => p.cambios), [todo, ver] = useState(false), ven = todo ? cs : cs.slice(0, 6)
  return <div className="opcion-det pila junta">{o.porque.map((t) => <p key={t}>{t}</p>)}
    {ajusta && <div className="fila entre decide-kcal"><span className="suave chica">Otra cantidad</span><span className="fila"><button type="button" className="mando" aria-label="25 kcal menos" onClick={() => ajusta((o.n ?? 0) - 25)}><Trazo n="menos" /></button><b className="num">{(o.n ?? 0) > 0 ? '+' : ''}{num(o.n ?? 0, 0)} kcal</b><button type="button" className="mando" aria-label="25 kcal más" onClick={() => ajusta((o.n ?? 0) + 25)}><Trazo n="mas" /></button></span></div>}
    {cs.length > 0 && <div><h4>Qué cambia</h4><ul className="decide-cambios">{ven.map((t) => <li key={t}>{t}</li>)}</ul>{cs.length > ven.length && <button type="button" className="enlace chica" onClick={() => ver(true)}>Ver los {cs.length} cambios</button>}</div>}
    <p className="suave chica">Se espera: {o.espera[0]!.toLowerCase() + o.espera.slice(1)}.</p>
    <details className="opcion-mas"><summary>Datos, confianza y límites</summary><dl><div><dt>Datos</dt><dd>{o.datos.length ? o.datos.join('. ') + '.' : 'Sin datos que lo apoyen.'}</dd></div><div><dt>{NIVEL[o.confianza.nivel]}</dt><dd>{o.confianza.por}.</dd></div>{o.limites.length > 0 && <div><dt>Límites</dt><dd>{o.limites.join(' ')}</dd></div>}</dl></details></div>
}

/** Dos, cuatro y ocho semanas, y ejercicio a ejercicio. Se abre sin salir de la revisión. */
export function Fondo() {
  const { d, x } = useSujeto(), ref = hoy(), fs = useMemo(() => comparativa(x, ref), [x, ref]), es = useMemo(() => porEjercicio(x, d.ejercicios, ref), [x, d.ejercicios, ref]), DI = { sube: 'Sube', igual: 'Igual', baja: 'Baja', poco: 'Pocos datos' }, [todo, ver] = useState(false), n = (q: string) => es.filter((e) => e.estado === q).length
  return <>{fs.length > 0 && <details className="memoria"><summary><span><b>Dos, cuatro y ocho semanas</b><span className="suave chica">Lo que cambia a corto y no a largo suele ser ruido</span></span></summary><table className="tabla compara"><thead><tr><th><span className="oculto">Dato</span></th><th>2 sem.</th><th>4 sem.</th><th>8 sem.</th></tr></thead><tbody>{fs.map((f) => <tr key={f.t}><th scope="row">{f.t}</th>{f.v.map((v, i) => <td key={i} className={v === null ? 'suave' : 'num'}>{v === null ? 'Sin datos' : f.di(v)}</td>)}</tr>)}</tbody></table></details>}
    {es.length > 0 && <details className="memoria"><summary><span><b>Ejercicio a ejercicio</b><span className="suave chica">{[n('sube') && `${n('sube')} suben`, n('igual') && `${n('igual')} igual`, n('baja') && `${n('baja')} bajan`, n('poco') && `${n('poco')} con pocos datos`].filter(Boolean).join(', ')}</span></span></summary><ul className="por-ejercicio">{(todo ? es : es.slice(0, 6)).map((e) => <li key={e.id} data-e={e.estado}><p><b>{e.nombre}</b><span>{DI[e.estado]}{e.pct !== null && Math.abs(e.pct) >= 0.5 ? ` ${e.pct > 0 ? '+' : '−'}${num(Math.abs(e.pct), 1)} %` : ''}</span></p><p className="suave chica">{e.ultima ? `Última: ${e.ultima}. ` : ''}{e.parado >= 3 ? `${e.parado} sesiones sin mejorar. ` : ''}{e.proxima}</p></li>)}</ul>{es.length > 6 && !todo && <button type="button" className="enlace" onClick={() => ver(true)}>Ver los {es.length}</button>}</details>}<DelMovil x={x} /></>
}
