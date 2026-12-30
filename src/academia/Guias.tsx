import { useEffect, useState } from 'react'
import { Link, Redirect, useLocation } from 'wouter'
import { nuevoId, useDatos, type Almacen } from '../datos/almacen.ts'
import { hechaEn } from '../dominio/analisis.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import type { GuiaPropia, GuiaTarea, PasoGuia, Plantilla } from '../dominio/tipos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Fecha, Lamina } from '../ui/piezas.tsx'
import { MAX_GUIA } from '../dominio/validar.ts'
import { GrabaCorta } from '../ui/VozCorta.tsx'
import { Volver } from './Academia.tsx'
import { buscaLeccion } from './busca.ts'
import { cursoDe, leccion } from './cursos/indice.ts'
import { PANTALLAS } from './pantallas.ts'
import { entra } from './puerta.ts'

type Mia = Extract<Plantilla, { tipo: 'guia' }> & { id: string }
const DEL = PANTALLAS.filter((p) => p.rol === 'atleta'), VOCES = 3, LLENA = 'No cabe más voz en esta guía: hay sitio para unos 45 segundos en total. Acorta alguna.', cabe = (lo: unknown, audio: string) => JSON.stringify(lo).length + audio.length < MAX_GUIA - 1500, sinId = ({ id: _id, ...p }: Mia) => p
const SECCIONES = [['Hoy', '/hoy'], ['Entreno', '/entreno'], ['Nutrición', '/dieta'], ['Progreso', '/seguimiento'], ['Arena', '/arena']] as const
/** «boton:Ya la he comido» → «Botón Ya la he comido» */
const enCristiano = (s: string) => { const i = s.indexOf(':'), t = s.slice(i + 1); return ({ boton: 'Botón', enlace: 'Enlace', campo: 'Casilla', titulo: 'Título', seccion: 'Apartado', toca: '' } as Record<string, string>)[s.slice(0, i)] + ' ' + t }
/** Solo lo que tiene nombre en pantalla: así quien crea la guía elige de una lista y no escribe código */
const senales = (ruta: string) => (DEL.find((p) => p.ir === ruta)?.que ?? []).map(([s]) => [s].flat().find((q) => !q.startsWith('css:'))).filter((q): q is string => !!q)

export function Guias({ id }: { id?: string | undefined }) {
  const d = useDatos(), gs = d.plantillas.filter((p): p is Mia => p.tipo === 'guia'), g = gs.find((q) => q.id === id), { avisar } = useMarco()
  const [manda, ponM] = useState<Mia | 'leccion' | null>(null), [viejas, verV] = useState(false), [quita, ponQ] = useState<Mia | null>(null), vivas = gs.filter((q) => !q.archivada), idas = gs.filter((q) => q.archivada)
  if (id === 'nueva') return <Editor />
  if (id) return g ? <Editor key={g.id} g={g} /> : <Redirect to="/academia/guias" replace />
  const enviadas = d.atletas.flatMap((x) => x.tareas.filter((t) => t.guia).map((t) => ({ x, t, hecha: hechaEn(x, t, hoy()) }))).sort((a, b) => a.t.creada < b.t.creada ? 1 : -1)
  const fila = (q: Mia) => <li key={q.id} className="pila junta" style={{ padding: '14px 0' }}><div><b>{q.guia.titulo}</b><p className="suave chica">{[DEL.find((p) => p.ir === q.guia.ruta)?.t ?? 'Hoy', `${q.guia.pasos.length} ${q.guia.pasos.length === 1 ? 'paso' : 'pasos'}`, `versión ${q.guia.v}`].join(', ')}</p></div><div className="fila envuelve">
    {q.archivada ? <button type="button" className="boton chico" onClick={() => void d.guardar('plantilla', q.id, null, { ...sinId(q), archivada: false })}>Recuperar</button> : <><button type="button" className="boton chico" onClick={() => ponM(q)}>Enviar</button><button type="button" className="boton chico" onClick={() => entra({ propia: q.guia, rol: 'atleta', modo: 'guia' })}>Probarla</button><Link className="enlace" href={`/academia/guias/${q.id}`}>Editar</Link>
      <button type="button" className="enlace" onClick={() => void d.guardar('plantilla', nuevoId(), null, { ...sinId(q), nombre: `${q.guia.titulo}, copia`.slice(0, 80), creada: hoy(), guia: { ...q.guia, titulo: `${q.guia.titulo}, copia`.slice(0, 80), v: 1 } })}>Duplicar</button><button type="button" className="enlace" onClick={() => void d.guardar('plantilla', q.id, null, { ...sinId(q), archivada: true }).then(() => avisar('Guía archivada.', { texto: 'Deshacer', hacer: () => void d.guardar('plantilla', q.id, null, sinId(q)) }))}>Archivar</button></>}
    {q.archivada && <button type="button" className="enlace" onClick={() => ponQ(q)}>Borrar</button>}</div></li>
  return <Lamina titulo="Mis guías" ancho={1080}><div className="pila ancha"><header className="pila junta"><Volver /><h1>Mis guías</h1><p className="suave">Explica algo a tu manera, o envía una lección ya hecha. Le llega como tarea a su pantalla de Hoy y aquí ves si la ha completado.</p><div className="fila envuelve"><Link href="/academia/guias/nueva" className="boton principal chico">Crear una guía</Link><button type="button" className="boton" onClick={() => ponM('leccion')}>Enviar una lección</button></div></header>
    <div className="dos par"><section className="pila junta"><h2>Tuyas</h2>{vivas.length ? <ul className="lista">{vivas.map(fila)}</ul> : <p className="suave">Todavía no has creado ninguna.</p>}{idas.length > 0 && <><button type="button" className="enlace" aria-expanded={viejas} onClick={() => verV(!viejas)}>{viejas ? 'Ocultar las archivadas' : `Ver ${idas.length} ${idas.length === 1 ? 'archivada' : 'archivadas'}`}</button>{viejas && <ul className="lista">{idas.map(fila)}</ul>}</>}</section>
      <section className="pila junta"><h2>Enviadas</h2>{enviadas.length ? <ul className="lista">{enviadas.slice(0, 30).map(({ x, t, hecha }) => <li key={x.id + t.id} className="fila entre" style={{ padding: '13px 0' }}><Link href={`/equipo/${x.id}/tareas`} className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{t.titulo}, el {corta(t.creada)}</span></Link><span className={'pastilla ' + (hecha ? 'bien' : 'oro')}>{hecha ? 'Hecha' : t.activa ? 'Pendiente' : 'Retirada'}</span></li>)}</ul> : <p className="suave">Aquí verás quién la ha hecho.</p>}</section></div></div>
    {manda && <Mandar que={manda === 'leccion' ? undefined : { propia: manda.guia }} cerrar={() => ponM(null)} />}
    {quita && <Confirmar titulo="Borrar la guía" texto={`Se borra «${quita.guia.titulo}» de tus guías. Quien ya la tiene la conserva.`} boton="Borrar la guía" hacer={() => d.borrar('plantilla', quita.id)} cerrar={() => ponQ(null)} />}</Lamina>
}

/** Envía una lección o una guía propia. Va como tarea: así aparece en Hoy y se sabe si la ha hecho. */
export function Mandar({ que, a, cerrar }: { que?: GuiaTarea | undefined; /** a quién, si ya se sabe */ a?: string; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [g, ponG] = useState(que), [q, ponQ] = useState(''), [van, ponV] = useState<string[]>(a ? [a] : []), [nota, ponN] = useState(''), [voz, ponVoz] = useState<{ audio: string; dur: number } | null>(null), [para, ponP] = useState(''), [ya, ocupa] = useState(false)
  const propias = d.plantillas.filter((p): p is Mia => p.tipo === 'guia' && !p.archivada), t = !g ? '' : 'propia' in g ? g.propia.titulo : leccion(g.leccion)?.t ?? ''
  const envia = async () => { ocupa(true); let n = 0; const quedan = [...van]; for (const id of van) if (await mandar(d, id, { ...g!, ...(voz && { voz: voz.audio }) }, t, nota.trim(), para)) { n++; quedan.splice(quedan.indexOf(id), 1) } ocupa(false); if (quedan.length) { ponV(quedan); avisar(`Se han quedado ${quedan.length} sin guardar. Vuelve a intentarlo: a los demás no se les repite.`); return } cerrar(); avisar(d.conexion === 'sin-conexion' ? 'Guardado. Sale al volver la conexión.' : n === 1 ? 'En camino. La verá en Hoy.' : `En camino a ${n} personas. La verán en Hoy.`) }
  return <Dialogo titulo={g ? 'Enviar para aprender' : 'Qué quieres enseñarle'} cerrar={cerrar}><div className="pila">
    {!g ? <><input className="entrada" type="search" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Registrar el RIR" aria-label="Buscar una lección" autoFocus />
      <ul className="lista">{q.trim() ? buscaLeccion(q, 'atleta', 8).map(({ l, c }) => <li key={l.id}><button type="button" className="fila-boton" onClick={() => ponG({ leccion: l.id })}><span className="crece"><b>{l.t}</b><span className="suave chica">{c.t}. {l.s}</span></span></button></li>) : propias.map((p) => <li key={p.id}><button type="button" className="fila-boton" onClick={() => ponG({ propia: p.guia })}><span className="crece"><b>{p.guia.titulo}</b><span className="suave chica">Guía tuya</span></span></button></li>)}</ul>{!q.trim() && !propias.length && <p className="suave">Escribe qué quieres que aprenda.</p>}</>
      : <><p><b>{t}</b><br /><span className="suave chica">{'propia' in g ? 'Guía tuya' : cursoDe(g.leccion)?.t}</span></p>
        {!a && <div className="varios-quien" role="group" aria-label="A quién">{d.atletas.map((x) => <label key={x.id} className="marcar"><input type="checkbox" checked={van.includes(x.id)} onChange={(e) => ponV(e.target.checked ? [...van, x.id] : van.filter((i) => i !== x.id))} /><i /><span>{x.ficha.nombre}</span></label>)}</div>}
        <label className="campo"><span>Nota, si quieres</span><textarea rows={2} maxLength={500} value={nota} onChange={(e) => ponN(e.target.value)} /></label>
        <GrabaCorta v={voz} alCambiar={(v) => { if (v && !cabe(g, v.audio)) avisar('La guía ya lleva casi toda la voz que cabe. Graba una nota más corta o escríbela.'); else ponVoz(v) }} tope={30} /><Fecha etiqueta="Para cuándo, si tiene fecha" min={hoy()} v={para} alCambiar={(f) => ponP(f)} />
        <button type="button" className="boton principal lleno" disabled={!van.length || ya} onClick={() => void envia()}>{!van.length ? 'Elige a quién' : van.length === 1 ? `Enviar a ${d.atletas.find((x) => x.id === van[0])?.ficha.nombre.split(' ')[0]}` : `Enviar a ${van.length} personas`}</button></>}
  </div></Dialogo>
}
const mandar = (d: Almacen, id: string, guia: GuiaTarea, t: string, detalle: string, para: string) => d.guardar('tarea', nuevoId(), id, { titulo: `Aprende: ${t}`.slice(0, 120), ...(detalle && { detalle }), repetir: 'una', ...(para && { para }), creada: hoy(), activa: true, guia })

/** Paso a paso, eligiendo de listas. Se prueba en la práctica antes de enviarla. */
/** Lo escrito mientras se prueba: la práctica cambia la app entera y al volver tiene que seguir ahí */
const aMano = new Map<string, { t: string; ruta: string; ps: PasoGuia[] }>()
function Editor({ g }: { g?: Mia }) {
  const d = useDatos(), { avisar } = useMarco(), [, ir] = useLocation(), quien = g?.id ?? 'nueva', [antes] = useState(() => aMano.get(quien)), [t, ponT] = useState(antes?.t ?? g?.guia.titulo ?? ''), [ruta, ponR] = useState(antes?.ruta ?? g?.guia.ruta ?? '/hoy'), [ps, ponPs] = useState<PasoGuia[]>(antes?.ps ?? g?.guia.pasos ?? [{ t: '' }]), [ya, ocupa] = useState(false)
  useEffect(() => { aMano.delete(quien) }, [quien])
  const cambia = (i: number, p: Partial<PasoGuia>) => ponPs(ps.map((q, k) => { if (k !== i) return q; const n = { ...q, ...p }; for (const c of ['en', 'haz', 'voz'] as const) if (n[c] === undefined) delete n[c]; return n })), mueve = (i: number, a: number) => { const q = [...ps]; q.splice(a, 0, q.splice(i, 1)[0]!); ponPs(q) }
  const voces = ps.filter((p) => p.voz).length, mal = ps.some((p) => p.haz && p.haz !== 'pulsa' && !p.haz.escribe.trim()), lista = t.trim() && ps.length && ps.every((p) => p.t.trim()) && !mal, hecha = (v: number): GuiaPropia => ({ titulo: t.trim(), ruta, v, pasos: ps.map((p) => ({ ...p, t: p.t.trim() })) })
  // pantallas por las que se puede pasar: la de inicio y las que se abren al pulsar una sección
  const pasa = [...new Set([ruta, ...ps.flatMap((p) => p.haz === 'pulsa' ? SECCIONES.filter(([n]) => p.en === 'enlace:' + n).map(([, r]) => r) : [])])]
  const guardar = async () => { ocupa(true); const igual = g && JSON.stringify(hecha(g.guia.v)) === JSON.stringify(g.guia); const id = g?.id ?? nuevoId(); if (igual || await d.guardar('plantilla', id, null, { tipo: 'guia', nombre: t.trim().slice(0, 80), creada: g?.creada ?? hoy(), guia: hecha(g ? g.guia.v + 1 : 1) })) { avisar('Guía guardada.'); ir('/academia/guias') } else ocupa(false) }
  return <Lamina titulo="Editar guía" ancho={820}><div className="pila ancha"><header className="pila junta"><Volver a="/academia/guias" t="Mis guías" /><h1>{g ? 'Editar guía' : 'Nueva guía'}</h1><p className="suave">Una idea por paso. Elige qué se ilumina y si hay que tocarlo.</p></header>
    <section className="pila"><label className="campo"><span>Título</span><input value={t} maxLength={80} onChange={(e) => ponT(e.target.value)} placeholder="Cómo quiero que apuntes el cardio" /></label><label className="campo"><span>Pantalla en la que empieza</span><select value={ruta} onChange={(e) => ponR(e.target.value)}>{DEL.filter((p) => p.id !== 'sesion').map((p) => <option key={p.id} value={p.ir}>{p.t}</option>)}</select></label></section>
    <ol className="aca-editor">{ps.map((p, i) => { const pide = p.haz && p.haz !== 'pulsa' ? p.haz.escribe : null, campo = p.en?.startsWith('campo:'), toca = p.en && /^(boton|enlace):/.test(p.en); return <li key={i} className="pila">
      <div className="fila entre"><h2>Paso {i + 1}</h2><div className="fila"><button type="button" className="mando" aria-label={`Subir el paso ${i + 1}`} disabled={!i} onClick={() => mueve(i, i - 1)}><Trazo n="arriba" /></button><button type="button" className="mando" aria-label={`Bajar el paso ${i + 1}`} disabled={i === ps.length - 1} onClick={() => mueve(i, i + 1)}><Trazo n="abajo" /></button><button type="button" className="mando" aria-label={`Quitar el paso ${i + 1}`} disabled={ps.length === 1} onClick={() => ponPs(ps.filter((_, k) => k !== i))}><Trazo n="papelera" /></button></div></div>
      <label className="campo"><span>Qué le dices</span><textarea rows={2} maxLength={400} value={p.t} onChange={(e) => cambia(i, { t: e.target.value })} /></label>
      <label className="campo"><span>Qué se ilumina</span><select value={p.en ?? ''} onChange={(e) => cambia(i, { en: e.target.value || undefined, haz: undefined })}><option value="">Nada, solo se explica</option>{p.en && !pasa.some((r) => senales(r).includes(p.en!)) && !SECCIONES.some(([n]) => p.en === 'enlace:' + n) && <option value={p.en}>{enCristiano(p.en)}</option>}{pasa.map((r) => <optgroup key={r} label={DEL.find((q) => q.ir === r)?.t ?? r}>{senales(r).map((s) => <option key={s} value={s}>{enCristiano(s)}</option>)}</optgroup>)}<optgroup label="Secciones de la app">{SECCIONES.map(([n]) => <option key={n} value={'enlace:' + n}>{n}</option>)}</optgroup></select></label>
      {toca && <label className="marcar"><input type="checkbox" checked={p.haz === 'pulsa'} onChange={(e) => cambia(i, { haz: e.target.checked ? 'pulsa' : undefined })} /><i /><span>Pedirle que lo toque</span></label>}
      {campo && <label className="campo"><span>Qué tiene que escribir, si quieres que practique</span><input value={pide ?? ''} maxLength={60} onChange={(e) => cambia(i, { haz: e.target.value ? { escribe: e.target.value } : undefined })} /></label>}
      {(p.voz || voces < VOCES) && <GrabaCorta v={p.voz ? { audio: p.voz, dur: 0 } : null} alCambiar={(v) => { if (v && !cabe(ps.map((q, k) => k === i ? { ...q, voz: '' } : q), v.audio)) avisar(LLENA); else cambia(i, { voz: v?.audio }) }} tope={30} rotulo="Explicarlo con tu voz, hasta 30 segundos" />}</li> })}</ol>
    {ps.length < 25 && <button type="button" className="boton lleno" onClick={() => ponPs([...ps, { t: '' }])}><Trazo n="mas" />Añadir un paso</button>}
    <div className="fila envuelve"><button type="button" className="boton principal crece" disabled={!lista || ya} onClick={() => void guardar()}>Guardar guía</button><button type="button" className="boton" disabled={!lista} onClick={() => { aMano.set(quien, { t, ruta, ps }); entra({ propia: hecha(1), rol: 'atleta', modo: 'guia' }) }}>Probarla</button></div></div></Lamina>
}
