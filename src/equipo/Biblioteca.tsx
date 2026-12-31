import { useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { buscarEjercicios, llano } from '../dominio/buscar.ts'
import { num } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Alimento, type Ejercicio, type Equipo, type Musculo } from '../dominio/tipos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo, Lamina, Numero, Segmento } from '../ui/piezas.tsx'
import { tieneDemo } from '../maniqui/indice.ts'
import { BotonVideo } from '../ui/Video.tsx'
import { mayus } from './Equipo.tsx'
import { BibliotecaRutinas } from './BibliotecaRutinas.tsx'

const ZONAS: string[] = [...new Set(IDS_MUSCULO.map((m) => MUSCULOS[m].region))]
export function Biblioteca() {
  const d = useDatos(), [v, ponV] = useState<'ejercicios' | 'alimentos' | 'rutinas'>(() => new URLSearchParams(location.search).has('rutinas') ? 'rutinas' : 'ejercicios'), [q, ponQ] = useState(() => new URLSearchParams(location.search).get('q') ?? ''), [ab, abrir] = useState<string | null>(null), [zona, ponZ] = useState(''), [edita, ponE] = useState<Ejercicio | Alimento | 'nuevo' | null>(null)
  const casa = (t: string) => { const u = llano(t); return llano(q).split(/\s+/).every((w) => u.includes(w)) }, por = <T extends { nombre: string }>(a: T, b: T) => a.nombre.localeCompare(b.nombre)
  const zonas = v === 'ejercicios' ? ZONAS : [...new Set([...d.alimentos.values()].map((a) => a.grupo))].sort(), de = (z: string) => !zona || z === zona
  const es = buscarEjercicios(q, [...d.ejercicios.values()].filter((e) => e.primarios.some((m) => de(MUSCULOS[m].region))).sort(por)), as = [...d.alimentos.values()].filter((a) => de(a.grupo) && casa(a.nombre + ' ' + a.grupo)).sort(por)
  // sin buscar nada, por zonas; al buscar o filtrar, una sola lista con lo que mejor casa primero
  const grupos: [string, Ejercicio[]][] = q.trim() || zona ? [['', es]] : ZONAS.map((z): [string, Ejercicio[]] => [z, es.filter((e) => MUSCULOS[e.primarios[0]!].region === z)]).filter(([, xs]) => xs.length)
  return (
    <Lamina titulo="Biblioteca" ancho={1760}>
      <div className="pila ancha">
        <header className="fila entre"><h1>Biblioteca</h1>{v !== 'rutinas' && <button type="button" className="boton chico" onClick={() => ponE('nuevo')}>{v === 'ejercicios' ? 'Crear ejercicio' : 'Crear alimento'}</button>}</header>
        <div className="pila"><Segmento nombre="Qué ver" v={v} op={[['ejercicios', 'Ejercicios'], ['alimentos', 'Alimentos'], ['rutinas', 'Rutinas']]} alCambiar={(n) => { ponV(n); ponZ(''); abrir(null) }} />
        {v === 'rutinas' ? <BibliotecaRutinas /> : <>
        <input className="entrada" type="search" aria-label="Buscar" placeholder={v === 'ejercicios' ? 'Nombre, músculo o material' : 'Nombre o grupo'} value={q} onChange={(e) => ponQ(e.target.value)} />
        <div className="zonas" role="group" aria-label="Filtrar">{['', ...zonas].map((z) => <button key={z} type="button" aria-pressed={zona === z} onClick={() => { ponZ(z); abrir(null) }}>{z ? mayus(z) : 'Todos'}</button>)}</div>
        <div className={q.trim() || zona || v === 'alimentos' ? 'fila entre' : 'oculto'}><p className="suave chica num" role="status">{(v === 'ejercicios' ? es : as).length} {v}</p>{(q.trim() || zona) && <button type="button" className="enlace" onClick={() => { ponQ(''); ponZ(''); abrir(null) }}>Quitar filtros</button>}</div>
        {v === 'ejercicios' ? grupos.map(([z, xs]) => <section key={z || 'todo'} className="pila junta">{z && <h2 className="fila entre"><span>{mayus(z)}</span><span className="suave num">{xs.length}</span></h2>}<ul className="galeria">{(z ? xs.slice(0, 8) : xs).map((e) => <li key={e.id} className={ab === e.id ? 'abierto' : undefined}><BotonVideo ej={e} foto /><button type="button" className="galeria-pie" aria-expanded={ab === e.id} onClick={() => abrir(ab === e.id ? null : e.id)}><b>{e.nombre}</b><span className="suave chica">{MUSCULOS[e.primarios[0]!].nombre}{e.propio && ', tuyo'}</span></button>{!tieneDemo(e.id) && !d.videoPropio(e.id) && <BotonVideo ej={e} />}
          {ab === e.id && <div className="pila junta detalle"><p className="suave">{e.primarios.map((m) => MUSCULOS[m].nombre).join(', ')}. {mayus(e.equipo)}.</p><p>{e.preparacion}</p><ol className="numerada">{e.claves.map((c) => <li key={c}>{c}</li>)}</ol>{e.error && <p><b>Error habitual.</b> {e.error}</p>}<div><BotonVideo ej={e} falla /></div>{e.propio && <button type="button" className="boton chico" onClick={() => ponE(e)}>Editar</button>}</div>}</li>)}</ul>{z && xs.length > 8 && <button type="button" className="boton chico" style={{ justifySelf: 'start' }} onClick={() => { ponZ(z); abrir(null); document.querySelector('.hoja .cuerpo-hoja')?.scrollTo({ top: 0 }) }}>Ver todo {z.toLowerCase()}</button>}</section>)
          : <ul className="lista doble">{as.map((a) => <li key={a.id} className="fila-boton"><span className="crece"><b>{a.nombre}</b>{a.propio && <span className="oro chica"> Tuyo</span>}<br /><span className="suave chica num">P {num(a.p)}, H {num(a.h)}, G {num(a.g)} por 100 g</span></span><span className="num fijo">{num(a.kcal, 0)} kcal</span>{a.propio && <button type="button" className="enlace" onClick={() => ponE(a)}>Editar</button>}</li>)}</ul>}
        {!(v === 'ejercicios' ? es : as).length && <p className="suave">Nada coincide{q && ` con «${q}»`}{zona && ` en ${zona.toLowerCase()}`}.</p>}</>}</div>
      </div>
      {edita && (v === 'ejercicios' ? <FormEj e={edita === 'nuevo' ? null : edita as Ejercicio} cerrar={() => ponE(null)} /> : <FormAl a={edita === 'nuevo' ? null : edita as Alimento} cerrar={() => ponE(null)} />)}
    </Lamina>
  )
}
const EQ: Equipo[] = ['barra', 'mancuernas', 'polea', 'máquina', 'peso corporal', 'multipower', 'suspensión', 'pesa rusa']
function FormEj({ e, cerrar }: { e: Ejercicio | null; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [f, pon] = useState({ nombre: e?.nombre ?? '', equipo: e?.equipo ?? 'máquina' as Equipo, salto: e?.salto ?? 2.5, preparacion: e?.preparacion ?? '', claves: e?.claves.join('\n') ?? '', error: e?.error ?? '', pri: e?.primarios ?? [] as Musculo[], sec: e?.secundarios ?? [] as Musculo[] })
  const guardar = async () => { const id = e?.id ?? 'propio-' + nuevoId(); if (await d.guardar('ejercicio', id, null, { id, nombre: f.nombre.trim(), equipo: f.equipo, primarios: f.pri, secundarios: f.sec, salto: f.salto, preparacion: f.preparacion.trim(), claves: f.claves.split('\n').map((q) => q.trim()).filter(Boolean).slice(0, 8), error: f.error.trim(), propio: true })) { avisar('Ejercicio guardado.'); cerrar() } }
  const quitar = (m: Musculo) => pon({ ...f, pri: f.pri.filter((q) => q !== m), sec: f.sec.filter((q) => q !== m) })
  const Lista = ({ k, t, max }: { k: 'pri' | 'sec'; t: string; max: number }) => <div className="pila junta"><label className="campo"><span>{t}</span><select value="" disabled={f[k].length >= max} onChange={(x) => pon({ ...f, [k]: [...f[k], x.target.value as Musculo] })}><option value="">Añadir músculo</option>{IDS_MUSCULO.filter((m) => !f.pri.includes(m) && !f.sec.includes(m)).map((m) => <option key={m} value={m}>{MUSCULOS[m].nombre}</option>)}</select></label>{f[k].length > 0 && <div className="fila envuelve">{f[k].map((m) => <button key={m} type="button" className="boton chico" aria-label={`Quitar ${MUSCULOS[m].nombre}`} onClick={() => quitar(m)}>{MUSCULOS[m].nombre} ×</button>)}</div>}</div>
  return <Dialogo titulo={e ? 'Editar ejercicio' : 'Crear ejercicio'} cerrar={cerrar}><form className="pila" onSubmit={(x) => { x.preventDefault(); void guardar() }}>
    <label className="campo"><span>Nombre</span><input value={f.nombre} maxLength={80} required onChange={(x) => pon({ ...f, nombre: x.target.value })} /></label>
    <div className="rejilla"><label className="campo"><span>Material</span><select value={f.equipo} onChange={(x) => pon({ ...f, equipo: x.target.value as Equipo })}>{EQ.map((q) => <option key={q} value={q}>{mayus(q)}</option>)}</select></label><label className="campo"><span>Salto de carga (kg)</span><Numero v={f.salto} max={20} alCambiar={(n) => pon({ ...f, salto: n ?? 0 })} /></label></div>
    {Lista({ k: 'pri', t: 'Trabaja', max: 6 })}{Lista({ k: 'sec', t: 'Ayudan', max: 8 })}
    <label className="campo"><span>Preparación</span><textarea value={f.preparacion} maxLength={600} onChange={(x) => pon({ ...f, preparacion: x.target.value })} /></label>
    <label className="campo"><span>Claves de ejecución, una por línea</span><textarea value={f.claves} onChange={(x) => pon({ ...f, claves: x.target.value })} /></label>
    <label className="campo"><span>Error habitual</span><input value={f.error} maxLength={400} onChange={(x) => pon({ ...f, error: x.target.value })} /></label>
    <button className="boton principal lleno" disabled={!f.nombre.trim() || !f.pri.length}>{f.pri.length ? 'Guardar ejercicio' : 'Elige qué músculo trabaja'}</button></form></Dialogo>
}
const GR: Alimento['grupo'][] = ['proteína', 'hidratos', 'grasa', 'verdura', 'fruta', 'lácteo', 'otro']
function FormAl({ a, cerrar }: { a: Alimento | null; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [f, pon] = useState({ nombre: a?.nombre ?? '', grupo: a?.grupo ?? 'otro' as Alimento['grupo'], p: a?.p ?? 0, h: a?.h ?? 0, g: a?.g ?? 0 }), kcal = Math.round(f.p * 4 + f.h * 4 + f.g * 9)
  const guardar = async () => { const id = a?.id ?? 'propio-' + nuevoId(); if (await d.guardar('alimento', id, null, { ...f, id, nombre: f.nombre.trim(), kcal: Math.min(950, kcal), propio: true })) { avisar('Alimento guardado.'); cerrar() } }
  return <Dialogo titulo={a ? 'Editar alimento' : 'Crear alimento'} cerrar={cerrar}><form className="pila" onSubmit={(x) => { x.preventDefault(); void guardar() }}>
    <label className="campo"><span>Nombre</span><input value={f.nombre} maxLength={80} required onChange={(x) => pon({ ...f, nombre: x.target.value })} /></label>
    <label className="campo"><span>Grupo</span><select value={f.grupo} onChange={(x) => pon({ ...f, grupo: x.target.value as Alimento['grupo'] })}>{GR.map((q) => <option key={q} value={q}>{mayus(q)}</option>)}</select></label>
    <div className="rejilla" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>{([['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const).map(([k, t]) => <label key={k} className="campo"><span>{t}, g</span><Numero v={f[k]} max={100} alCambiar={(n) => pon({ ...f, [k]: n ?? 0 })} /></label>)}</div>
    <p className="suave num">Por 100 g. Salen {num(kcal, 0)} kcal.</p><button className="boton principal lleno" disabled={!f.nombre.trim() || f.p + f.h + f.g > 101}>Guardar alimento</button></form></Dialogo>
}
