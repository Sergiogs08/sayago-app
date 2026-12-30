import { Firma } from '../ui/Isotipo.tsx'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Redirect, useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { elige } from '../dominio/portada.ts'
import { Apertura } from '../ui/Apertura.tsx'
import { useMarco } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Barra, Lamina } from '../ui/piezas.tsx'
import { descubre, logros, ultimas, useAprendido } from './aprende.ts'
import { buscaLeccion } from './busca.ts'
import { caminoDe, CAMINOS } from './caminos.ts'
import { cursoDe, deRol, leccion, siguienteDe } from './cursos/indice.ts'
import { DUDAS } from './dudas.ts'
import { novedades } from './novedades.ts'
import { aparta, guarda, guardaAvance, type Avance } from './progreso.ts'
import { entra } from './puerta.ts'
import { dura, minutos, NIVELES, type Curso, type Leccion, type Rol } from './tipos.ts'
import './academia.css'

const Guias = lazy(() => import('./Guias.tsx').then((m) => ({ default: m.Guias }))), Estado = lazy(() => import('./Estado.tsx').then((m) => ({ default: m.Estado })))

const ir = (id: string) => `/academia/leccion/${id}`
export const Volver = ({ a = '/academia', t = 'Academy' }: { a?: string; t?: string }) => <Link href={a} className="enlace aca-volver"><Trazo n="atras" />{t}</Link>

/** Una lección en una lista: qué es, cuánto lleva y si ya se sabe */
export function Fila({ l, a, de }: { l: Leccion; a: Avance; /** de qué curso, cuando la lista los mezcla */ de?: string | undefined }) {
  const h = a.hechas[l.id], k = a.aMedias[l.id], vieja = h && h.v < (l.v ?? 1)
  return <li><Link href={ir(l.id)} className="fila-boton" data-hecha={h && !vieja ? '' : undefined}><i className="aca-marca" aria-hidden="true">{h && !vieja && <Trazo n="bien" />}</i><span className="crece"><b>{l.t}</b><span className="suave chica">{[de, vieja ? 'Ha cambiado' : k ? `Vas por el paso ${k + 1} de ${l.pasos.length}` : l.s].filter(Boolean).join('. ')}</span>{h && !vieja && <span className="oculto">, hecha</span>}</span><span className="suave chica num fijo">{minutos(dura(l)).replace('Menos de un minuto', '1 min')}</span></Link></li>
}
const Lista = ({ ls, a, mezcla }: { ls: Leccion[]; a: Avance; mezcla?: boolean }) => <ul className="lista aca-lista">{ls.map((l) => <Fila key={l.id} l={l} a={a} de={mezcla ? cursoDe(l.id)?.t : undefined} />)}</ul>

export function Academia({ que, sub }: { que?: string | undefined; sub?: string | undefined }) {
  const d = useDatos(), rol: Rol = d.usuario.rol === 'preparador' ? 'preparador' : 'atleta', a = useAprendido(d)
  if (que === 'leccion') { const l = leccion(sub ?? ''), c = cursoDe(sub ?? ''); return l && c?.rol === rol ? <Una key={l.id} l={l} c={c} a={a} rol={rol} yo={d.usuario.id} /> : <Redirect to="/academia" replace /> }
  if (que === 'curso') { const c = deRol(rol).find((q) => q.id === sub); return c ? <UnCurso c={c} a={a} /> : <Redirect to="/academia" replace /> }
  if (que === 'logros') return <Logros a={a} rol={rol} />
  if (que === 'dudas') return <Dudas rol={rol} />
  if (que === 'bienvenida' && rol === 'atleta') return <Bienvenida yo={d.usuario.id} nombre={d.usuario.nombre} a={a} />
  if (rol === 'preparador' && (que === 'guias' || que === 'estado')) return <Suspense fallback={<Lamina titulo="Academy"><p className="suave" role="status">Abriendo</p></Lamina>}>{que === 'guias' ? <Guias id={sub} /> : <Estado />}</Suspense>
  return <Portada a={a} rol={rol} yo={d.usuario.id} />
}

function Portada({ a, rol, yo }: { a: Avance; rol: Rol; yo: string }) {
  const { pref } = useMarco(), [q, ponQ] = useState(() => new URLSearchParams(location.search).get('q') ?? ''), cs = deRol(rol), todas = cs.flatMap((c) => c.lecciones), sabe = todas.filter((l) => a.hechas[l.id]).length
  const medias = a.ultima && a.aMedias[a.ultima] ? leccion(a.ultima) : undefined, camino = caminoDe(a, rol).flatMap((id) => leccion(id) ?? []), falta = camino.find((l) => !a.hechas[l.id]) ?? todas.find((l) => !a.hechas[l.id]), sig = medias ?? falta
  const [masN, verN] = useState(false), [vuelta, otras] = useState(0), nuevos = a.callar ? [] : descubre(a, rol, hoy(), vuelta, camino.map((l) => l.id))
  const nuevas = novedades(a, rol), guardadas = a.guardadas.flatMap((id) => leccion(id) ?? []).filter((l) => cursoDe(l.id)?.rol === rol), lo = logros(a.hechas, rol), hallado = q.trim() ? buscaLeccion(q, rol) : null
  return <Lamina titulo="Academy" ancho={1320}><div className="pila ancha">
    <Apertura foto={elige(['gimnasio'], { fecha: hoy(), persona: yo, gusto: pref.fotos === 'variado' ? 'material' : pref.fotos })}><header><h1 className="h1-firma"><Firma de="ACADEMY" /></h1><p className="suave">Aprende la app usándola. Cada lección es una práctica con datos inventados: nada de lo que hagas toca los tuyos.</p></header>
      {sig && <button type="button" className="boton principal lleno" onClick={() => entra({ leccion: sig.id, rol, modo: 'guia', paso: medias ? a.aMedias[sig.id] : undefined })}>{medias ? 'Seguir' : sabe ? 'Siguiente' : 'Empezar'}: {sig.t}</button>}</Apertura>
    <section className="pila"><div className="aca-busca"><Trazo n="buscar" /><input className="entrada" type="search" value={q} onChange={(e) => ponQ(e.target.value)} placeholder={rol === 'atleta' ? '¿Cómo cambio un ejercicio?' : '¿Cómo preparo una descarga?'} aria-label="Qué quieres aprender" enterKeyHint="search" /></div>
      {hallado && (hallado.length ? <Lista ls={hallado.map((h) => h.l)} a={a} mezcla /> : <p className="suave" role="status">No hay ninguna lección sobre eso. Prueba con otra palabra{rol === 'atleta' ? <> o <Link className="enlace" href="/mensajes">pregunta a tu preparador</Link></> : ''}.</p>)}</section>
    {!hallado && <>
      {nuevas.length > 0 && <section className="pila junta"><h2>Novedades</h2><ul className="lista">{(masN ? nuevas : nuevas.slice(0, 1)).map((n) => <li key={n.id} className="aca-nueva"><div className="crece"><b>{n.t}</b><p className="suave chica">{n.q}</p></div><div className="fila envuelve"><button type="button" className="boton chico" onClick={() => { aparta(yo, n.id); entra({ leccion: n.leccion, rol, modo: 'demo' }) }}>Verlo hecho</button><button type="button" className="boton chico" onClick={() => entra({ leccion: n.leccion, rol, modo: 'guia' })}>Practicarlo</button><button type="button" className="enlace" aria-label={`Quitar la novedad: ${n.t}`} onClick={() => aparta(yo, n.id)}>Ya lo sé</button></div></li>)}</ul>{!masN && nuevas.length > 1 && <button type="button" className="enlace" onClick={() => verN(true)}>{nuevas.length === 2 ? 'Otra novedad' : `Otras ${nuevas.length - 1} novedades`}</button>}</section>}
      {rol === 'atleta' && camino.length > 0 && camino.some((l) => !a.hechas[l.id]) && <section className="pila junta"><div className="fila entre"><h2>{a.camino === 'conozco' ? 'Lo que aquí es distinto' : 'Para empezar'}</h2><Link className="enlace" href="/academia/bienvenida">Cambiar recorrido</Link></div><Lista ls={camino} a={a} /></section>}
      {/* primero lo básico: las sugerencias esperan a la primera lección */ nuevos.length > 0 && (sabe > 0 || !camino.length || rol === 'preparador') && <section className="pila junta"><div className="fila entre"><h2>Quizá no lo conoces</h2><button type="button" className="enlace" onClick={() => otras(vuelta + 1)}>Ver otras</button></div><Lista ls={nuevos} a={a} mezcla /></section>}
      <section className="pila junta"><div className="fila entre"><h2>Cursos</h2>{sabe > 0 && <span className="suave num">{sabe} de {todas.length} lecciones</span>}</div>
        <ul className="aca-cursos">{cs.map((c) => { const n = c.lecciones.filter((l) => a.hechas[l.id]).length; return <li key={c.id}><Link href={`/academia/curso/${c.id}`}><b>{c.t}</b><span className="suave chica">{c.s}</span>{n > 0 && <span className="aca-pie"><Barra pct={(n / c.lecciones.length) * 100} /><small className="num">{n} de {c.lecciones.length}</small></span>}</Link></li> })}</ul></section>
      {guardadas.length > 0 && <section className="pila junta"><h2>Guardadas</h2><Lista ls={guardadas} a={a} mezcla /></section>}
      <section className="pila junta"><h2>Más</h2><ul className="lista">
        <Mas href="/academia/logros" t="Logros de aprendizaje" q={`${lo.filter((l) => l.van >= l.de).length} de ${lo.length} conseguidos`} />
        <Mas href="/academia/dudas" t="Preguntas frecuentes" q="Respuestas cortas" />
        <li><button type="button" className="fila-boton" onClick={() => entra({ rol })}><span className="crece"><b>Modo práctica</b><span className="suave chica">Usa la app entera con datos inventados, sin guía y sin consecuencias.</span></span><Trazo n="delante" /></button></li>
        {rol === 'preparador' && <><Mas href="/academia/guias" t="Mis guías" q="Crea las tuyas y envíalas a un asesorado" /><Mas href="/academia/estado" t="Estado de Academy" q="Qué pantallas están explicadas y con cuántas lecciones" /></>}
      </ul>
        <label className="marcar"><input type="checkbox" checked={!a.callar} onChange={(e) => { const si = e.target.checked; guardaAvance(yo, (q) => ({ ...q, callar: !si })) }} /><i /><span>Sugerirme novedades y lecciones</span></label></section></>}
  </div></Lamina>
}
const Mas = ({ href, t, q }: { href: string; t: string; q: string }) => <li><Link href={href} className="fila-boton"><span className="crece"><b>{t}</b><span className="suave chica">{q}</span></span><Trazo n="delante" /></Link></li>

function UnCurso({ c, a }: { c: Curso; a: Avance }) {
  const n = c.lecciones.filter((l) => a.hechas[l.id]).length, niveles = ([1, 2, 3] as const).map((k) => [k, c.lecciones.filter((l) => (l.nivel ?? 1) === k)] as const).filter(([, ls]) => ls.length)
  return <Lamina titulo={c.t} ancho={820}><div className="pila ancha"><header className="pila junta"><Volver /><h1>{c.t}</h1><p className="suave">{c.s}</p><div className="aca-pie"><Barra pct={(n / c.lecciones.length) * 100} /><small className="num">{n} de {c.lecciones.length}</small></div></header>
    {niveles.map(([k, ls]) => <section className="pila junta" key={k}>{niveles.length > 1 && <h2>{NIVELES[k]}</h2>}<Lista ls={ls} a={a} /></section>)}</div></Lamina>
}

function Una({ l, c, a, rol, yo }: { l: Leccion; c: Curso; a: Avance; rol: Rol; yo: string }) {
  const h = a.hechas[l.id], k = a.aMedias[l.id], sig = siguienteDe(l.id), hace = l.pasos.some((p) => p.haz), fav = a.guardadas.includes(l.id), lee = l.pasos.filter((p) => p.t)
  return <Lamina titulo={l.t} ancho={820}><div className="pila ancha"><header className="pila junta"><Volver a={`/academia/curso/${c.id}`} t={c.t} /><h1>{l.t}</h1><p className="suave">{l.s}</p>
      <p className="linea-datos num"><span><b>{l.pasos.length}</b> pasos</span><span>{minutos(dura(l))}</span><span>{NIVELES[l.nivel ?? 1]}</span></p>
      {h && <p className="aca-hecha"><Trazo n="bien" />{h.v < (l.v ?? 1) ? `La hiciste el ${corta(h.el)}, y desde entonces ha cambiado.` : `Hecha el ${corta(h.el)}${a.solas?.includes(l.id) ? ', también sin ayudas' : ''}.`}</p>}</header>
    {l.ancha && innerWidth < 900 ? <p className="suave">Esta función está en pantallas anchas. Aquí puedes leerla y practicarla en el ordenador.</p> : <section className="aca-hacer">
      <button type="button" className="boton principal lleno" onClick={() => entra({ leccion: l.id, rol, modo: 'guia', paso: k })}>{k ? `Seguir por el paso ${k + 1}` : h ? 'Repetirla' : 'Practicar con guía'}</button>
      {k ? <button type="button" className="boton lleno" onClick={() => entra({ leccion: l.id, rol, modo: 'guia' })}>Empezar de nuevo</button> : null}
      <button type="button" className="boton lleno" onClick={() => entra({ leccion: l.id, rol, modo: 'demo' })}><Trazo n="ver" />Verlo hecho</button>
      {hace && <button type="button" className="boton lleno" onClick={() => entra({ leccion: l.id, rol, modo: 'examen' })}>Hacerlo sin ayudas</button>}
      <button type="button" className="boton lleno" aria-pressed={fav} onClick={() => guarda(yo, l.id)}>{fav ? 'Quitar de guardadas' : 'Guardar para luego'}</button>
      <p className="suave chica">Se practica con datos inventados. Al salir, vuelves aquí y tus datos siguen como estaban.</p></section>}
    <section className="pila"><h2>Paso a paso</h2><ol className="guia aca-pasos">{lee.map((p, i) => <li key={i}><div><p>{p.t}</p>{p.pq && <p className="suave chica">{p.pq}</p>}{p.pregunta && <p className="suave chica">{p.pregunta.op[p.pregunta.bien]}. {p.pregunta.porque}</p>}</div></li>)}</ol></section>
    {(l.criterio || l.error) && <section className="pila">{l.criterio && <div><h2>Criterio</h2><p>{l.criterio}</p></div>}{l.error && <div><h2>Error habitual</h2><p>{l.error}</p></div>}</section>}
    {sig && <section className="pila junta"><h2>Después</h2><Lista ls={[sig]} a={a} /></section>}</div></Lamina>
}

function Logros({ a, rol }: { a: Avance; rol: Rol }) {
  const ls = logros(a.hechas, rol), hace = ultimas(a, rol)
  return <Lamina titulo="Logros de aprendizaje" ancho={820}><div className="pila ancha"><header className="pila junta"><Volver /><h1>Logros de aprendizaje</h1><p className="suave">Cuentan lo que sabes hacer en la app. {rol === 'atleta' ? 'Tu técnica la valora tu preparador, en Arena.' : ''}</p></header>
    <ul className="aca-logros">{ls.map((l) => { const ya = l.van >= l.de; return <li key={l.id} data-ya={ya || undefined}><i aria-hidden="true" style={{ ['--va' as string]: `${(l.van / l.de) * 360}deg` }}><span>{ya ? <Trazo n="bien" /> : <small className="num">{l.van}/{l.de}</small>}</span></i><b>{l.t}</b><span className="suave chica">{l.q}</span><span className="oculto">{ya ? 'Conseguido' : `${l.van} de ${l.de}`}</span></li> })}</ul>
    {hace.length > 0 && <section className="pila junta"><h2>Lo último que has aprendido</h2><ul className="lista aca-hace">{hace.map(({ l, el }) => <li key={l.id}><Link href={ir(l.id)} className="fila-boton"><span className="crece">{l.t}</span><span className="suave chica num">{corta(el)}</span></Link></li>)}</ul></section>}
    {rol === 'atleta' && <p className="suave chica">Con 20 lecciones y con 120 se abre un título para tu perfil de Arena. No dan experiencia.</p>}
    {rol === 'atleta' && <Link href="/arena/mastery" className="boton lleno">Ver mis habilidades en Arena</Link>}</div></Lamina>
}

const Dudas = ({ rol }: { rol: Rol }) => <Lamina titulo="Preguntas frecuentes" ancho={820}><div className="pila ancha"><header className="pila junta"><Volver /><h1>Preguntas frecuentes</h1></header>
  <ul className="lista aca-dudas">{DUDAS.filter((q) => q.rol === rol).map((q) => <li key={q.q}><details><summary><b>{q.q}</b></summary><p>{q.r}</p><Link className="enlace" href={ir(q.leccion)}>{leccion(q.leccion)?.t}</Link></details></li>)}</ul></div></Lamina>

/** Primer día. Tres caminos y se puede saltar entero: nada de lecciones obligatorias. */
function Bienvenida({ yo, nombre, a }: { yo: string; nombre: string; a: Avance }) {
  const { pref } = useMarco(), [, ve] = useLocation(), [c, pon] = useState<Avance['camino']>(a.camino === 'luego' ? undefined : a.camino), corto = CAMINOS.find((q) => q.id === c)?.ls.flatMap((id) => leccion(id) ?? []) ?? []
  useEffect(() => { document.querySelector('.cuerpo-hoja')?.scrollTo(0, 0) }, [])
  const elige_ = (id: NonNullable<Avance['camino']>) => { pon(id); guardaAvance(yo, (q) => ({ ...q, camino: id })) }, primera = corto.find((l) => !a.hechas[l.id]) ?? corto[0]
  return <Lamina titulo="Bienvenida" ancho={820}><div className="pila ancha">
    <Apertura foto={elige(['fuerza', 'gimnasio'], { fecha: hoy(), persona: yo, gusto: pref.fotos })}><header><h1>Hola, {nombre.split(' ')[0]}</h1><p className="suave">Tu preparador hace tu plan y lo revisa contigo cada semana. Aquí entrenas, anotas lo que comes y ves cómo avanzas.</p></header></Apertura>
    <section className="pila"><h2>¿Cómo prefieres empezar?</h2><div className="aca-caminos" role="group" aria-label="Cómo empezar">{CAMINOS.map((q) => <button type="button" key={q.id} aria-pressed={c === q.id} onClick={() => elige_(q.id)}><b>{q.t}</b><span className="suave chica">{q.q}</span></button>)}</div>
      {c && (corto.length ? <><Lista ls={corto} a={a} /><p className="suave chica">{minutos(corto.reduce((s, l) => s + dura(l), 0))} en total. Puedes parar cuando quieras y seguir otro día.</p>{primera && <button type="button" className="boton principal lleno" onClick={() => entra({ leccion: primera.id, rol: 'atleta', modo: 'guia' })}>Empezar: {primera.t}</button>}</> : <button type="button" className="boton principal lleno" onClick={() => ve('/hoy')}>Ir a Hoy</button>)}
      {!c && <button type="button" className="boton lleno" onClick={() => { guardaAvance(yo, (q) => ({ ...q, camino: 'luego' })); ve('/hoy') }}>Ahora no</button>}</section></div></Lamina>
}
