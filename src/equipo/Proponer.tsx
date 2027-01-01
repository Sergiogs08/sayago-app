import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { contenidoDe, useBiblioteca } from '../datos/rutasPrivadas.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { resumenItem, rutinaSemana, seriesDe } from '../dominio/bloque.ts'
import { buscarEjercicios } from '../dominio/buscar.ts'
import { redactar } from '../dominio/decisiones.ts'
import { DIAS, corta, diasEntre, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { CAMINO, DECISION, ENTORNO } from '../dominio/notas.ts'
import type { EnLote } from '../dominio/tipos.ts'
import { caminoDe, conDatos, diasDe, diasPara, encaje, entornoDe, escribeCamino, paso, pideBloque, preparar, proponer, RAZONES, repetida, volumenDe, type Contenido, type Entorno, type Preparada, type Razon, type Via, nivelSinPasar } from '../dominio/rutas.ts'
import { MUSCULOS, type Equipo, type Musculo, type Rutina } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo, Lamina, Selector } from '../ui/piezas.tsx'
import { Pliega } from '../ui/vista.tsx'
import './alta.css'
import './decidir.css'
import type { Atleta } from '../dominio/tipos.ts'
import { mayus, NIVELES_ } from './Equipo.tsx'
import './proponer.css'

const EQUIPO: Equipo[] = ['barra', 'mancuernas', 'máquina', 'polea', 'multipower', 'suspensión', 'pesa rusa'], VIA: Record<Via['id'], string> = { sigue: 'Sigue la ruta', empieza: 'Para empezar', repite: 'Repetir ajustado', descarga: 'Descarga antes', cambia: 'Cambiar de ruta' }
const regiones = (v: Partial<Record<Musculo, number>>) => { const r = new Map<string, number>(); for (const [m, s] of Object.entries(v)) { const z = MUSCULOS[m as Musculo].region; r.set(z, (r.get(z) ?? 0) + (s ?? 0)) } return r }
const total = (r: Rutina) => { const n = r.bloque?.semanas.length ?? 1; let s = 0; for (let k = 0; k < n; k++) s += rutinaSemana(r, k).dias.reduce((a, d) => a + d.items.reduce((b, i) => b + seriesDe(i).length, 0), 0); return Math.round(s / n) }
const min = (t: string) => t[0]!.toLowerCase() + t.slice(1), lista = (xs: string[], n = 4) => xs.length > n ? `${xs.slice(0, n).join(', ')} y ${xs.length - n} más` : xs.join(', ')

/** La propuesta de una persona: qué bloque, con qué fechas y qué cambia. Nada se publica hasta que se aprueba, y aprobar lo hace todo o nada. */
export function Tarjeta({ x, entera, hecho }: { x: Expediente; /** con todo lo que se puede tocar */ entera?: boolean; hecho?: () => void }) {
  const d = useDatos(), b = useBiblioteca(), { avisar, avisarEnvio } = useMarco(), [, ir] = useLocation(), pedida = new URLSearchParams(useSearch()).get('ref'), ref = hoy(), base = `/equipo/${x.id}`, n1 = x.ficha.nombre.split(' ')[0]!
  const p = useMemo(() => proponer(x, b.ix, d.ejercicios, ref), [x, b.ix, d.ejercicios, ref])
  const vias = useMemo(() => { const f = entera && pedida ? b.ix.find((q) => q.ref === pedida) : undefined; return f && !p.vias.some((v) => v.ref === f.ref) ? [{ id: 'cambia' as const, ref: f.ref, titulo: f.nombre, motivo: `La has elegido tú de ${f.familia}.`, dias: encaje(f, diasDe(x).length || f.dias[0]!) ?? f.dias[0]! }, ...p.vias] : p.vias }, [p, b.ix, pedida, entera, x])
  const [k, ponK] = useState<number | null>(null), i0 = pedida && entera ? Math.max(0, vias.findIndex((v) => v.ref === pedida)) : Math.max(0, vias.indexOf(p.elegida!)), via = vias[k ?? i0], ficha = via?.ref ? b.ix.find((f) => f.ref === via.ref) : undefined
  const [c, ponC] = useState<{ ref: string; c: Contenido | null } | null>(null), [mal, ponMal] = useState(false), [nd, ponNd] = useState<number | null>(null), [inicio, ponInicio] = useState(p.inicio), [extra, ponExtra] = useState<Record<string, string>>({}), [visto, ponVisto] = useState(false), [ocupado, ocupa] = useState(false), [cambia, ponCambia] = useState<string | null>(null), ya = useRef(false)
  useEffect(() => { if (!ficha) return; let vivo = true; ponMal(false); contenidoDe(ficha.ref, b.modo).then((q) => { if (vivo) ponC({ ref: ficha.ref, c: q }) }, () => { if (vivo) ponMal(true) }); return () => { vivo = false } }, [ficha, b.modo])
  useEffect(() => { ponVisto(false) }, [via?.ref, via?.id, x])
  const dias = ficha ? diasPara(nd && ficha.dias.includes(nd) ? nd : via!.dias ?? ficha.dias[0]!, diasDe(x)) : [], act = x.siguiente ?? x.rutina
  const pre: Preparada | null = useMemo(() => {
    if (!via) return null; if (via.ref) return ficha && c?.ref === ficha.ref && c.c ? preparar(ficha, c.c, x, d.ejercicios, { dias, inicio, extra }) : null
    const q = repetida(x, d.ejercicios, ref); if (!q) return null; const r = structuredClone(q.rutina); if (r.bloque) r.bloque.inicio = inicio
    if (via.id === 'descarga') { for (const i of r.dias.flatMap((z) => z.items)) { const s = seriesDe(i).slice(0, Math.max(1, Math.ceil(seriesDe(i).length * 0.6))); i.series = s.length; i.rir = Math.min(6, i.rir + 2); i.semanas = [{ series: s.map(({ rirMax: _m, rpe: _r, ...z }) => ({ ...z, rir: Math.min(6, z.rir + 2) })) }]; delete i.textos } r.bloque = { inicio, semanas: [{ nombre: 'Descarga', descarga: true }] } }
    const s = r.bloque?.semanas.length ?? q.semanas; return { rutina: r, hasta: sumar(inicio, s * 7 - 1), cambios: [], avisos: via.id === 'repite' ? q.cambia : [], revisar: q.mira, minutos: 0, vol: volumenDe(r, d.ejercicios), semanas: s, sesiones: r.dias.length }
  }, [via, ficha, c, x, d.ejercicios, dias.join(), inicio, extra, ref]) // eslint-disable-line
  if (b.estado === 'cargando') return <p className="suave" role="status">Leyendo tu biblioteca</p>
  const sinRed = b.estado === 'sin-red' || mal, nom = (id: string) => d.ejercicios.get(id)?.nombre ?? 'Un ejercicio'
  if (!via || (!p.elegida && !pedida)) return <div className="pila"><SuFicha x={x} /><p>{sinRed ? 'No se ha podido leer tu biblioteca. Comprueba la conexión.' : p.falta ?? 'Ahora mismo no toca preparar nada.'}</p><div className="fila envuelve">{sinRed && <button type="button" className="boton" onClick={b.otra}>Volver a intentarlo</button>}<Link className="boton" href={`${base}/rutina`}>Hacerla yo</Link>{!x.inicial?.enviada && <Link className="boton" href={`${base}/mensajes`}>Escribir a {n1}</Link>}</div></div>
  const pares = act ? (() => { const a = new Set(act.contenido.dias.flatMap((q) => q.items.map((i) => i.ejercicioId))), z = new Set(pre?.rutina.dias.flatMap((q) => q.items.map((i) => i.ejercicioId))); return { entran: [...z].filter((q) => !a.has(q)), salen: [...a].filter((q) => !z.has(q)), siguen: [...z].filter((q) => a.has(q)).length } })() : null
  const va = act && volumenDe(act.contenido, d.ejercicios), vn = pre && regiones(pre.vol), v0 = va && regiones(va), revisa = pre?.revisar.length ? !visto : false, borrador = x.planes.find((q) => q.tipo === 'rutina' && q.estado === 'borrador')
  const motivo = pre ? `${VIA[via.id]}. ${via.motivo}${pre.cambios.length ? ` Cambios: ${pre.cambios.map((q) => `${min(nom(q.de))}${q.a ? ` por ${min(nom(q.a))}` : ' fuera'}`).join('; ')}.` : ''}`.slice(0, 900) : ''
  /** El plan y de qué bloque sale, juntos: o entran los dos o ninguno. Si el servidor tiene algo más nuevo, no publica. */
  const guarda = async (aprueba: boolean) => {
    if (!pre || ya.current || (aprueba && revisa)) return; ya.current = true; ocupa(true)
    try {
      const id = nuevoId(), at = new Date().toISOString(), ops: EnLote[] = [], si: { id: string; at: number | null }[] = [], mira = (q: string) => { const r = d.registros.get(q); si.push({ id: q, at: r && !r.borrado ? r.at : null }) }, g = (clase: 'plan' | 'nota', q: string, datos: unknown) => ops.push({ opId: nuevoId(), tipo: 'guardar', clase, id: q, atletaId: x.id, datos, at: 0 } as EnLote)
      if (act) mira(act.id); g('plan', id, { tipo: 'rutina', estado: 'borrador', version: 0, motivo, contenido: pre.rutina, basadoEn: act?.id ?? null, creado: at, hasta: pre.hasta })
      if (aprueba) ops.push({ opId: nuevoId(), tipo: 'aprobar', id, atletaId: x.id, at: 0 } as EnLote)
      if (ficha) { const cam = caminoDe(x); mira(CAMINO + x.id); g('nota', CAMINO + x.id, { texto: escribeCamino({ ...cam, hist: [...cam.hist, { ref: ficha.ref, v: ficha.v, planId: id, at: ref }] }), at }) }
      if (aprueba) { const t = redactar({ semana: lunes(ref), fecha: pre.hasta, accion: 'Ajustar entrenamiento', motivo, planes: act ? `rutina v${act.version}` : 'Sin plan activo', resultado: '', propuesta: 'bloque', elegida: via.ref ? 'bloque' : via.id === 'descarga' ? 'descarga' : 'bloque' }); if (t) g('nota', DECISION + nuevoId(), { texto: t, at }) }
      if (!await d.decidir(x.id, ops, si)) return
      if (aprueba) { avisarEnvio(inicio > ref ? `Aprobada. ${n1} la empieza el ${corta(inicio)}.` : `Aprobada. ${n1} ya la tiene.`); if (hecho) hecho(); else ir(`${base}/rutina`) } else { avisar('Guardada como borrador. No la ve hasta que la apruebes.'); ir(`${base}/rutina`) }
    } finally { ya.current = false; ocupa(false) }
  }
  const descarta = async () => { if (!via.ref) { ponK((k ?? i0) + 1 < vias.length ? (k ?? i0) + 1 : 0); return } const cam = caminoDe(x), con = conDatos(x); ponK(null); if (await d.guardar('nota', CAMINO + x.id, x.id, { texto: escribeCamino({ ...cam, fuera: [...cam.fuera.filter((q) => q.ref !== via.ref), { ref: via.ref, con, at: ref }] }), at: new Date().toISOString() })) avisar('Descartada. No vuelve a salir mientras no haya datos nuevos.') }
  const otra = () => { const n = vias.length; ponK(((k ?? i0) + 1) % n); ponExtra({}); ponNd(null) }
  return <article className="propuesta" aria-label={`Propuesta para ${x.ficha.nombre}`}>
    <header><div className="crece">{!entera && <p className="propuesta-quien"><Link href={base}>{x.ficha.nombre}</Link></p>}<p className="suave chica">{VIA[via.id]}{ficha && `. ${ficha.familia}, ${paso(ficha)}${ficha.variante ? `, ${ficha.variante}` : ''}`}</p><h2>{via.titulo}</h2><p>{via.motivo}</p></div></header>
    <SuFicha x={x} />
    {sinRed && via.ref && <p role="alert">No se ha podido leer este bloque. <button type="button" className="enlace" onClick={() => { ponMal(false); ponC(null); void contenidoDe(via.ref!, b.modo).then((q) => ponC({ ref: via.ref!, c: q }), () => ponMal(true)) }}>Volver a intentarlo</button></p>}
    {!pre ? !sinRed && <p className="suave" role="status">{c?.ref === ficha?.ref && !c?.c && ficha ? 'Este bloque está vacío en la hoja original.' : 'Preparándolo'}</p> : <>
      <dl className="datos kpis"><div><dt>Empieza</dt><dd>{corta(inicio)}</dd></div><div><dt>Dura</dt><dd>{pre.semanas}<small> {pre.semanas === 1 ? 'semana' : 'sem.'}</small></dd></div><div><dt>Por semana</dt><dd>{pre.rutina.dias.length}<small> días</small></dd></div>{pre.minutos > 0 && <div><dt>Cada sesión</dt><dd>{pre.minutos}<small> min</small></dd></div>}<div><dt>Series</dt><dd>{total(pre.rutina)}<small> / sem.{act && ` (ahora ${total(act.contenido)})`}</small></dd></div></dl>
      {act && diasEntre(ref, inicio) > 0 && <p className="suave chica">Hasta entonces sigue con «{act.contenido.nombre}».</p>}
      {pares && via.ref && <p><b>Qué cambia.</b> {pares.entran.length ? `Entran ${lista(pares.entran.map((q) => min(nom(q))))}. ` : ''}{pares.salen.length ? `Salen ${lista(pares.salen.map((q) => min(nom(q))))}. ` : ''}{pares.siguen ? `${pares.siguen === 1 ? 'Sigue uno' : `Siguen ${pares.siguen}`} de los que ya hace.` : ''}</p>}
      {pre.cambios.length > 0 && <div><h3>Adaptado a {n1}</h3><ul className="propuesta-lista">{pre.cambios.map((q) => <li key={q.de}><b>{nom(q.de)}</b>{q.a ? <> por <b>{nom(q.a)}</b></> : ' se quita'}<span className="suave chica"> {q.por}. Empieza sin peso puesto: los kilos de uno no valen para otro.</span></li>)}</ul></div>}
      {pre.revisar.length > 0 && <div className="decide-freno"><h3><Trazo n="atencion" />Míralo antes de aprobar</h3><ul>{pre.revisar.map((t) => <li key={t}>{t}</li>)}</ul><label className="marcar"><input type="checkbox" checked={visto} onChange={(e) => ponVisto(e.target.checked)} /><i />Lo he mirado y decido yo</label></div>}
      {pre.avisos.length > 0 && <ul className={`propuesta-lista${via.ref ? ' suave chica' : ''}`}>{pre.avisos.map((t) => <li key={t}>{t}</li>)}</ul>}
      {borrador && <p className="chica">Ya hay un borrador empezado. Aprobar esto no lo toca. <Link className="en-linea" href={`${base}/rutina`}>Abrirlo</Link></p>}
      <footer className="propuesta-pie"><button type="button" className="boton principal" disabled={ocupado || revisa} onClick={() => void guarda(true)}>{inicio > ref ? 'Aprobar y programar' : 'Aprobar'}</button><button type="button" className="boton" disabled={ocupado} onClick={() => void guarda(false)}>Editar</button>{vias.length > 1 && <button type="button" className="boton" disabled={ocupado} onClick={otra}>Ver alternativa</button>}<button type="button" className="enlace" disabled={ocupado} onClick={() => void descarta()}>{via.ref ? 'Descartar' : 'Pasar'}</button>{!entera && <Link className="enlace" href={`${base}/proponer`}>Ver entera</Link>}</footer>
      {entera && <>
        <section className="pila junta"><h3>Con qué se compara</h3><ul className="opciones-caso">{vias.map((v, n) => <li key={`${v.id}${v.ref ?? ''}`} data-si={v === via || undefined}><button type="button" aria-pressed={v === via} onClick={() => { ponK(n); ponExtra({}); ponNd(null) }}><i aria-hidden="true" /><span><b>{v.titulo}</b><span className="suave chica">{VIA[v.id]}{v === p.elegida ? '. La que propone la app' : ''}. {v.motivo}</span></span></button></li>)}</ul></section>
        <div className="propuesta-mandos">{ficha && ficha.dias.length > 1 && <label className="campo"><span>Días por semana</span><select value={dias.length} onChange={(e) => ponNd(+e.target.value)}>{[...ficha.dias].sort().map((n) => <option key={n} value={n}>{n}{n < ficha.sesiones ? ', por turnos' : ''}</option>)}</select></label>}<label className="campo"><span>Empieza</span><select value={inicio} onChange={(e) => ponInicio(e.target.value)}>{[...new Set([p.inicio, lunes(ref), ...[1, 2, 3, 4].map((q) => sumar(lunes(ref), q * 7))])].sort().map((f) => <option key={f} value={f}>Lunes {corta(f)}</option>)}</select></label></div>
        {vn && <Pliega t="Series por zona" q={[...vn].sort((q, z) => z[1] - q[1]).slice(0, 3).map(([z, s]) => `${z.toLowerCase()} ${num(s, 0)}`).join(', ')}><table className="tabla"><thead><tr><th>Zona</th>{v0 && <th>Ahora</th>}<th>Con este bloque</th></tr></thead><tbody>{[...new Set([...vn.keys(), ...(v0?.keys() ?? [])])].map((z) => <tr key={z}><th scope="row">{z}</th>{v0 && <td className="num">{num(v0.get(z) ?? 0, 0)}</td>}<td className="num">{num(vn.get(z) ?? 0, 0)}</td></tr>)}</tbody></table><p className="suave chica">Media por semana. Una serie directa cuenta uno y una indirecta, medio.</p></Pliega>}
        <Semanas r={pre.rutina} toca={via.ref ? ponCambia : undefined} />
        <SuGimnasio x={x} />
      </>}
    </>}
    {cambia && <Cambiar x={x} id={cambia} cerrar={() => ponCambia(null)} esta={(a) => ponExtra({ ...extra, [cambia]: a })} />}
  </article>
}
/** Lo que decide qué bloques salen. Lo elige el preparador y se guarda en la ficha. */
function SuFicha({ x }: { x: Expediente }) {
  const d = useDatos(), f = x.ficha, n = nivelSinPasar(x), guarda = (q: Partial<Atleta>) => void d.guardar('atleta', x.id, x.id, { ...f, ...q })
  return <>
    {n && <div className="decide-freno" role="status"><h3><Trazo n="atencion" />Revisa su nivel</h3><p>En su ficha pone {f.nivel}, pero por lo que contó en el cuestionario sería {n}. Los bloques por encima de su ficha no salen.</p><button type="button" className="boton chico" onClick={() => guarda({ nivel: n })}>Cambiar a {n}</button></div>}
    <div className="propuesta-mandos"><label className="campo"><span>Nivel</span><select value={f.nivel} onChange={(e) => guarda({ nivel: e.target.value as Atleta['nivel'] })}>{NIVELES_.map((q) => <option key={q} value={q}>{mayus(q)}</option>)}</select></label>
      <label className="campo"><span>Sexo</span><select value={f.sexo ?? ''} onChange={(e) => guarda({ sexo: (e.target.value || undefined) as Atleta['sexo'] })}><option value="">Sin elegir</option><option value="hombre">Chico</option><option value="mujer">Chica</option></select></label></div>
  </>
}
function Semanas({ r, toca }: { r: Rutina; toca?: ((id: string) => void) | undefined }) {
  const d = useDatos(), n = r.bloque?.semanas.length ?? 1, [k, pon] = useState(0), w = Math.min(k, n - 1)
  return <section className="pila junta"><h3>Semana a semana</h3><div className="alta-semanas" role="group" aria-label="Semana">{Array.from({ length: n }, (_, q) => <button key={q} type="button" aria-pressed={w === q} onClick={() => pon(q)}>{r.bloque?.semanas[q]?.descarga ? 'Desc.' : q + 1}</button>)}</div>
    <div className="propuesta-dias">{rutinaSemana(r, w).dias.filter((q) => q.items.length).map((q) => <section key={q.id}><h4>{q.dia && DIAS[q.dia - 1]}. {q.nombre}</h4><ul>{q.items.map((i) => <li key={i.id}><span className="crece"><b>{d.ejercicios.get(i.ejercicioId)?.nombre}</b><br /><span className="suave chica num">{resumenItem(i)}{i.textos?.[w] && <><br />En la hoja: {i.textos[w]}</>}</span></span>{toca && <button type="button" className="enlace" aria-label={`Cambiar ${d.ejercicios.get(i.ejercicioId)?.nombre}`} onClick={() => toca(i.ejercicioId)}>Cambiar</button>}</li>)}</ul></section>)}</div></section>
}
/** Por qué se cambia decide si se recuerda: un veto y una molestia se quedan para los próximos bloques; «solo esta vez», no */
function Cambiar({ x, id, cerrar, esta }: { x: Expediente; id: string; cerrar: () => void; esta: (a: string) => void }) {
  const d = useDatos(), { avisar } = useMarco(), [por, ponPor] = useState<Razon | 'hoy' | null>(null), e = d.ejercicios.get(id), en = entornoDe(x)
  const guarda = async (q: Entorno) => d.guardar('nota', ENTORNO + x.id, x.id, { texto: JSON.stringify(q).slice(0, 3000), at: new Date().toISOString() })
  const elige = async (r: Razon | 'hoy') => {
    if (r === 'hoy') return ponPor(r)
    const g = en.gimnasios.length ? en.gimnasios : [{ id: nuevoId(), nombre: 'Su gimnasio' }], act = en.actual ?? g[0]!.id, q: Entorno = r === 'falta' ? { ...en, actual: act, gimnasios: g.map((z) => z.id === act ? { ...z, sin: [...new Set([...(z.sin ?? []), id])] } : z) } : { ...en, ejercicios: { ...en.ejercicios, [id]: { razon: r } } }
    if (await guarda(q)) avisar(`Guardado: ${RAZONES[r][0].toLowerCase()}. Se tendrá en cuenta en los próximos bloques.`); cerrar()
  }
  if (por === 'hoy') return <Selector titulo={`En vez de ${min(e?.nombre ?? '')}`} op={[...d.ejercicios.values()].filter((q) => q.id !== id).sort((a, b) => Number(b.primarios[0] === e?.primarios[0]) - Number(a.primarios[0] === e?.primarios[0]) || a.nombre.localeCompare(b.nombre, 'es')).map((q) => ({ id: q.id, nombre: q.nombre, detalle: `${MUSCULOS[q.primarios[0]!].nombre}. ${q.equipo}` }))} filtra={(t) => buscarEjercicios(t, [...d.ejercicios.values()]).map((q) => q.id)} elegir={(a) => { esta(a); cerrar() }} cerrar={cerrar} />
  return <Dialogo titulo={`Cambiar ${min(e?.nombre ?? 'el ejercicio')}`} cerrar={cerrar}><p className="suave">Di por qué y la app busca el que más se le parece con su material. {x.ficha.nombre.split(' ')[0]} no ve nada de esto.</p><div className="opciones">{(['veto', 'prefiere', 'molesta', 'falta', 'hoy'] as const).map((r) => <button key={r} type="button" onClick={() => void elige(r)}><b>{RAZONES[r][0]}</b><span className="suave chica">{RAZONES[r][1]}</span></button>)}</div></Dialogo>
}
/** Qué hay donde entrena y qué se le ha apartado. Cada gimnasio lleva lo suyo. */
function SuGimnasio({ x }: { x: Expediente }) {
  const d = useDatos(), en = entornoDe(x), g = en.gimnasios.find((q) => q.id === en.actual) ?? en.gimnasios[0], [nuevo, ponN] = useState(''), guarda = (q: Entorno) => void d.guardar('nota', ENTORNO + x.id, x.id, { texto: JSON.stringify(q).slice(0, 3000), at: new Date().toISOString() }), nom = (id: string) => d.ejercicios.get(id)?.nombre ?? id
  const crea = () => { const id = nuevoId(); guarda({ ...en, actual: id, gimnasios: [...en.gimnasios, { id, nombre: nuevo.trim().slice(0, 40) }] }); ponN('') }, pon = (z: Partial<NonNullable<typeof g>>) => g && guarda({ ...en, gimnasios: en.gimnasios.map((q) => q.id === g.id ? { ...q, ...z } : q) }), apartados = Object.entries(en.ejercicios)
  return <Pliega t="Su gimnasio y lo que se le aparta" q={g ? `${g.nombre}${g.equipo ? `: ${g.equipo.join(', ')}` : ''}${apartados.length ? `. ${apartados.length} ejercicios apartados` : ''}` : apartados.length ? `${apartados.length} ejercicios apartados` : 'Sin apuntar: se usa lo que contó en el cuestionario.'}>
    <div className="pila">
      {en.gimnasios.length > 1 && <label className="campo"><span>Dónde entrena ahora</span><select value={g?.id} onChange={(e) => guarda({ ...en, actual: e.target.value })}>{en.gimnasios.map((q) => <option key={q.id} value={q.id}>{q.nombre}</option>)}</select></label>}
      {g && <fieldset className="propuesta-equipo"><legend>Qué hay en {g.nombre}</legend>{EQUIPO.map((q) => <label key={q} className="marcar"><input type="checkbox" checked={!g.equipo || g.equipo.includes(q)} onChange={(e) => pon({ equipo: e.target.checked ? [...(g.equipo ?? EQUIPO), q] : (g.equipo ?? EQUIPO).filter((z) => z !== q) })} /><i />{q[0]!.toUpperCase() + q.slice(1)}</label>)}</fieldset>}
      {!!g?.sin?.length && <ul className="propuesta-lista">{g.sin.map((id) => <li key={id}>{nom(id)}: no lo hay aquí. <button type="button" className="enlace" onClick={() => pon({ sin: g.sin!.filter((q) => q !== id) })}>Ya lo hay</button></li>)}</ul>}
      {apartados.length > 0 && <ul className="propuesta-lista">{apartados.map(([id, q]) => <li key={id}>{nom(id)}: {RAZONES[q.razon][0].toLowerCase()}. <button type="button" className="enlace" onClick={() => { const { [id]: _q, ...z } = en.ejercicios; guarda({ ...en, ejercicios: z }) }}>Quitar</button></li>)}</ul>}
      <div className="fila envuelve"><input className="entrada" aria-label="Nombre del gimnasio" placeholder={g ? 'Otro gimnasio' : 'Nombre de su gimnasio'} maxLength={40} value={nuevo} onChange={(e) => ponN(e.target.value)} /><button type="button" className="boton chico" disabled={!nuevo.trim()} onClick={crea}>Añadir</button></div>
    </div></Pliega>
}
export function Proponer() {
  const { x } = useSujeto()
  return <Lamina titulo="Proponer rutina" ancho={1120}><div className="pila ancha"><header><h1>Proponer rutina</h1><p className="suave">Sale de tu biblioteca y se adapta a {x.ficha.nombre.split(' ')[0]}. No ve nada hasta que la apruebes.</p></header><Tarjeta key={x.id} x={x} entera /></div></Lamina>
}
/** En el Radar: una tarjeta, la de quien antes se queda sin bloque */
export function BloquesDelRadar() {
  const d = useDatos(), ref = hoy(), xs = useMemo(() => d.atletas.filter((x) => pideBloque(x, ref)).sort((a, b) => (a.rutina ? a.rutina.hasta ?? '9' : '0').localeCompare(b.rutina ? b.rutina.hasta ?? '9' : '0')), [d.atletas, ref]), [k, pon] = useState(0), x = xs[Math.min(k, xs.length - 1)]
  if (!x) return null
  return <section className="pila junta bloques-radar" aria-label="Rutinas por preparar"><div className="fila entre envuelve"><h2>{xs.length === 1 ? 'Una rutina por preparar' : `${xs.length} rutinas por preparar`}</h2>{xs.length > 1 && <div className="fila"><button type="button" className="boton redondo" aria-label="Persona anterior" disabled={k <= 0} onClick={() => pon(Math.max(0, k - 1))}><Trazo n="atras" /></button><span className="num suave chica">{Math.min(k, xs.length - 1) + 1} de {xs.length}</span><button type="button" className="boton redondo" aria-label="Persona siguiente" disabled={k >= xs.length - 1} onClick={() => pon(k + 1)}><Trazo n="delante" /></button></div>}</div><Tarjeta key={x.id} x={x} hecho={() => pon(0)} /></section>
}
