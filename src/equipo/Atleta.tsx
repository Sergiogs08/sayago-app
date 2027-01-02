import { SemanaDeporte } from './deporte/SemanaDeporte.tsx'
import { ESTADOS, Senales, useInforme } from './Analisis.tsx'
import { Historia } from './Historia.tsx'
import { Informe } from './Informe.tsx'
import { Semana } from './RevisionCoach.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import { Perfil } from './Perfil.tsx'
import { libres } from '../dominio/notas.ts'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { conPruebas, esMulti } from '../dominio/deporte/agenda.ts'
import { Link, useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { adherencia, adherenciaDieta, avance, entrenada, ritmoPeso, signo, type Expediente } from '../dominio/analisis.ts'
import { corta, hace, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { Objetivos, Progreso } from '../atleta/Progreso.tsx'
import { Cuerpo } from '../atleta/Cuerpo.tsx'
import { Revision } from '../atleta/Revision.tsx'
import { Chat } from '../ui/Chat.tsx'
import { Sujeto, useMedia, useSujeto } from '../ui/contexto.tsx'
import { Pliega } from '../ui/vista.tsx'
import { useCaso } from './Decidir.tsx'
import { SuApp } from './SuApp.tsx'
import { balance } from '../dominio/balance.ts'
import { Trazo } from '../ui/iconos.tsx'
import { motor } from '../escena/motor.ts'
import { useRiel } from '../ui/movimiento.ts'
import './clientes.css'
import { origen } from '../ui/origen.ts'
import { Vistas } from '../ui/Vistas.tsx'
import { semanaBloque } from '../dominio/bloque.ts'
import { pideBloque } from '../dominio/rutas.ts'
import { SuPausa } from '../ui/Pausa.tsx'
import { Dato, Lamina } from '../ui/piezas.tsx'
import { nuevoId } from '../datos/almacen.ts'
import { EditorPlan } from './Editor.tsx'
import { Respuestas } from './Respuestas.tsx'
import { Ficha } from './Ficha.tsx'
import { OtraPersona } from './Atajos.tsx'
import { Seguimiento } from './Seguimiento.tsx'
import { Tareas } from './Tareas.tsx'
import { porCorregir, estadoCorreccion } from '../dominio/tecnica.ts'
import { Tecnica } from '../estudio/Tecnica.tsx'
import { Estudio } from '../estudio/Estudio.tsx'
import { PaginaCine } from '../estudio/Cine.tsx'
import { Montaje } from '../estudio/Montaje.tsx'

/** Los apartados de una persona, en el orden en que ella los ve en su app. Debajo de cada uno, sus vistas. */
const GRUPOS: readonly { t: string; op: readonly (readonly [string, string])[] }[] = [
  { t: 'Resumen', op: [['', 'Situación'], ['perfil', 'Cómo responde'], ['alta', 'Primer plan']] },
  { t: 'Entreno', op: [['rutina', 'Rutina'], ['progreso/historial', 'Sesiones'], ['tecnica', 'Técnica'], ['cuerpo', 'Músculos']] },
  { t: 'Preparación', op: [['calendario', 'Calendario'], ['carga', 'Carga'], ['rendimiento', 'Rendimiento'], ['pruebas', 'Pruebas'], ['preparacion', 'Convocatorias y ritmos']] },
  { t: 'Dieta', op: [['dieta', 'Dieta']] },
  { t: 'Progreso', op: [['seguimiento', 'Seguimiento'], ['progreso', 'Fuerza'], ['progreso/peso', 'Peso'], ['progreso/comparar', 'Comparar'], ['progreso/logros', 'Arena']] },
  { t: 'Revisión', op: [['revision', 'Revisiones']] },
  { t: 'Mensajes', op: [['mensajes', 'Mensajes']] },
  { t: 'Ficha', op: [['ficha', 'Datos'], ['tareas', 'Tareas y objetivos']] },
]

const Proponer = lazy(() => import('./Proponer.tsx').then((m) => ({ default: m.Proponer })))
const Alta = lazy(() => import('./Alta.tsx').then((m) => ({ default: m.Alta })))
const Rendimiento = lazy(() => import('../progreso/Rendimiento.tsx').then((m) => ({ default: m.Rendimiento }))), Calendario = lazy(() => import('./deporte/Calendario.tsx').then((m) => ({ default: m.Calendario }))), Preparar = lazy(() => import('./deporte/Preparar.tsx').then((m) => ({ default: m.Preparar }))), Carga = lazy(() => import('../progreso/Carga.tsx').then((m) => ({ default: m.Carga }))), Pruebas = lazy(() => import('../progreso/Pruebas.tsx').then((m) => ({ default: m.Pruebas }))), SesionDeporte = lazy(() => import('../atleta/deporte/Sesion.tsx').then((m) => ({ default: m.SesionDeporte })))
export function Atleta({ id, que = '', sub, mas }: { id: string; que?: string; sub?: string; /** tercer nivel: una prueba, una sesión */ mas?: string }) {
  const d = useDatos(), x = d.expediente(id), base = '/equipo/' + id, entera = que === 'progreso' && ['historial', 'peso', 'comparar', 'logros'].includes(sub ?? '') ? `progreso/${sub}` : que === 'cine' ? 'revision' : que === 'sesion' ? 'calendario' : que, hib = !!x && (esMulti(x) || conPruebas(x)), PREPA = ['calendario', 'rendimiento', 'carga', 'pruebas', 'preparacion'], GR = GRUPOS.filter((g) => g.t !== 'Preparación' || hib || PREPA.includes(entera)), grupo = GR.find((g) => g.op.some(([k]) => k === entera)) ?? GR[0]!, tira = useRiel<HTMLElement>(grupo.t), vuelta = origen(), sin = d.noLeidos(id)
  useEffect(() => { const t = tira.current, a = t?.querySelector<HTMLElement>('[aria-current]'); if (t && a) t.scrollTo({ left: a.offsetLeft - (t.clientWidth - a.clientWidth) / 2, behavior: motor.quieto || !t.scrollLeft ? 'auto' : 'smooth' }) }, [grupo.t]) // eslint-disable-line
  const [, irA] = useLocation(), salta = useRef<(e: KeyboardEvent) => void>(() => {})
  salta.current = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return; const g = /^[1-8]$/.test(e.key) ? GR[+e.key - 1] : undefined; if (g) { e.preventDefault(); irA(hacia(base, g.op[0]![0])) } }
  useEffect(() => { const f = (e: KeyboardEvent) => salta.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  if (!x) return <Lamina titulo="Atleta"><h1>No puedes ver a este atleta</h1><p className="suave">Ya no es cliente tuyo o ha retirado su permiso.</p><Link href="/equipo" className="enlace">Volver al Radar</Link></Lamina>
  const por = x.revisiones.filter((r) => !x.respuestas.has(r.id)).length, tec = porCorregir(x).length + x.correcciones.filter((c) => estadoCorreccion(x, c) === 'por-validar').length
  if (que === 'estudio' && sub) return <Sujeto id={id}><Estudio key={sub} que={sub} /></Sujeto>
  const guion = que === 'cine' ? x.cines.find((c) => c.id === sub && c.estado === 'borrador') : undefined
  if (guion && d.tecnica(id)) return <Sujeto id={id}><Montaje key={guion.id} c={guion} /></Sujeto>
  return (
    <Sujeto id={id}>
      <section className="sujeto" aria-label="Atleta"><div className="sujeto-nombre"><Link href={vuelta.ir} className="icono" aria-label={`Volver a ${vuelta.t}`}><Trazo n="atras" /></Link><p className="nombre crece recorta">{x.ficha.nombre}</p><p className="suave chica solo-ancho">{enQueAnda(x)}</p><OtraPersona id={id} que={entera} /></div>
        <nav className="pestanas" aria-label={`Apartados de ${x.ficha.nombre}`} ref={tira}><i className="corre" aria-hidden="true" />{GR.map((g) => { const n = g.t === 'Mensajes' ? sin : g.t === 'Entreno' ? tec : g.t === 'Revisión' ? por : 0; return <Link key={g.t} href={hacia(base, g.op[0]![0])} aria-current={g === grupo ? 'page' : undefined}>{g.t}{n > 0 && <b className="cuenta">{n}</b>}</Link> })}</nav>
        {grupo.op.length > 1 && <Vistas key={grupo.t} nombre={`Vistas de ${grupo.t}`} v={hacia(base, entera)} op={grupo.op.filter(([k]) => k !== 'alta' || (!!x.inicial?.enviada && (!x.rutina || !x.dieta)) || que === 'alta').map(([k, t]) => ({ ir: hacia(base, k), t, n: k === 'tecnica' ? tec : 0 }))} />}</section>
      {que === 'rutina' || que === 'dieta' ? <EditorPlan key={que} tipo={que} /> : que === 'seguimiento' ? <Seguimiento sub={sub} /> : PREPA.includes(que) || que === 'sesion' ? <Suspense fallback={<Lamina titulo="Preparación"><span /></Lamina>}>{que === 'calendario' ? <Calendario /> : que === 'carga' ? <Carga /> : que === 'rendimiento' ? <Rendimiento /> : que === 'pruebas' ? <Pruebas conv={sub} prueba={mas} /> : que === 'sesion' ? <SesionDeporte fecha={sub ?? ''} clave={mas ?? ''} /> : <Preparar />}</Suspense> : que === 'progreso' ? <Progreso que={sub} /> : que === 'cuerpo' ? <Cuerpo m={sub} /> : que === 'perfil' ? <Perfil /> : que === 'proponer' ? <Suspense fallback={<Lamina titulo="Proponer rutina"><span /></Lamina>}><Proponer /></Suspense> : que === 'alta' ? <Suspense fallback={<Lamina titulo="Primer plan"><span /></Lamina>}><Alta /></Suspense> : que === 'revision' ? <Revision que={sub} /> : que === 'cine' ? sub ? <PaginaCine id={sub} /> : <Revision /> : que === 'tecnica' ? <Tecnica que={sub} /> : que === 'tareas' ? <Tareas /> : que === 'mensajes' ? <Conversacion id={id} sub={sub} /> : que === 'ficha' ? <Ficha /> : <Resumen />}
    </Sujeto>
  )
}

const hacia = (base: string, k: string) => k ? `${base}/${k}` : base
/** En qué punto está, en una línea: fase, semana del bloque y último entreno */
function enQueAnda(x: Expediente) {
  const w = x.rutina && semanaBloque(x.rutina.contenido, hoy()), u = x.sesiones.filter(entrenada).at(-1)
  return [x.ficha.fase[0]!.toUpperCase() + x.ficha.fase.slice(1), w && !w.antes && !w.despues ? `semana ${w.k + 1} de ${w.n}` : '', u ? `entrenó ${hace(u.fecha)}` : 'sin entrenos todavía'].filter(Boolean).join(', ')
}

/** En pantalla ancha, lo que hace falta para contestar queda al lado: cómo va, qué dicen sus datos y qué hay que tener en cuenta */
function Conversacion({ id, sub }: { id: string; sub: string | undefined }) {
  const { x } = useSujeto(), ancho = useMedia('(min-width: 1200px)'), chat = <Chat atletaId={id} con={x.ficha.nombre} videoInicial={sub} dentro />
  return ancho ? <div className="charla-datos">{chat}<AlLado /></div> : chat
}
function AlLado() {
  const { x } = useSujeto(), f = useInforme(x)
  return <aside className="cuerpo-hoja" aria-label="Sus datos, mientras le contestas"><div className="pila"><header><h2>{ESTADOS[f.estado]}</h2><p className="suave">{f.frase}</p></header>{x.ficha.limitaciones && <p className="ojo-con"><b>Ten en cuenta.</b> {x.ficha.limitaciones}</p>}<section className="pila junta"><h3>Qué dicen sus datos</h3><Senales x={x} f={f} max={4} /></section></div></aside>
}

/** La persona en una pantalla: cómo va, qué se propone y qué hay que mirar. Lo demás, plegado con su dato a la vista. */
const DNA=lazy(()=>import('./DNA.tsx'))
function Resumen() {
  const [dna,abrirDNA]=useState(false)
  // sin datos se dice una vez, arriba, y con lo que falta
  const { d, x, base } = useSujeto(), ref = hoy(), f0 = useInforme(x), f = useMemo(() => f0.estado === 'sin-datos' ? { ...f0, senales: f0.senales.filter((q) => q.id !== 'faltan') } : f0, [f0]), ad = adherencia(x, ref), dt = adherenciaDieta(x, ref), rp = ritmoPeso(x, ref), u = x.sesiones.filter(entrenada).at(-1), n1 = x.ficha.nombre.split(' ')[0]!
  const [nota, ponN] = useState(''), [k, semanas] = useState(1), l = sumar(lunes(ref), -7 * k), peso = x.dias.findLast((q) => q.peso), bor = x.planes.filter((p) => p.estado === 'borrador'), objs = x.objetivos.filter((o) => o.estado === 'abierto'), por = x.revisiones.find((r) => !x.respuestas.has(r.id)), { c } = useCaso(por), prop = c.opciones.find((o) => o.id === c.elegida)!, conPlan = !!x.rutina || !!x.dieta
  const mira = { ...f, senales: f.senales.filter((q) => q.tono === 'alerta' || q.tono === 'mira' || q.hasta) }, resto = { ...f, senales: f.senales.filter((q) => !mira.senales.includes(q)) }, b = balance(x, l), sb = x.rutina && semanaBloque(x.rutina.contenido, ref), notas = libres(x), meta = objs[0], va = meta && avance(x, meta)
  const suSemana = [b.previstos || b.entrenos ? `${b.entrenos}${b.previstos ? ` de ${b.previstos}` : ''} entrenos` : '', b.peso !== null ? `${num(b.peso, 1)} kg` : '', b.dieta ? `${b.dieta.bien} de ${b.dieta.total} días de dieta` : '', b.sueno !== null ? `${num(b.sueno, 1)} h de sueño` : ''].filter(Boolean).join(', ')
  return (
    <Lamina titulo={`Resumen de ${x.ficha.nombre}`} ancho={1320}>
      <div className="rev ficha">
        <header className="rev-cab"><div className="crece"><h1>{ESTADOS[f.estado]}</h1><p className="panel-frase">{f.frase}</p></div></header>
        {(ad || dt || peso || rp) && <dl className="datos kpis">
            <Dato t="Entrenos" v={ad ? ad.pct : '–'} u={ad ? '%' : ''} /><Dato t="Dieta" v={dt ? dt.pct : '–'} u={dt ? '%' : ''} /><Dato t="Peso" v={peso ? num(peso.peso!) : '–'} u={peso ? 'kg' : ''} /><Dato t="A la semana" v={rp ? signo(rp.pct, 2) : '–'} u={rp ? '%' : ''} />
        </dl>}
        <div className="pila ancha">
          {d.usuario.rol==='preparador'&&(d.modo==='demo'||d.clientes.some(a=>a.id===x.id&&a.consiente))&&<>
            <button type="button" className="boton" aria-expanded={dna} onClick={()=>abrirDNA(!dna)}>{dna?'Cerrar SAYAGO DNA':'Abrir SAYAGO DNA'}</button>
            {dna&&<Suspense fallback="Abriendo historial…"><DNA key={x.id} freno={!!(c.freno.length||c.pide.length)}/></Suspense>}
          </>}
          {x.ficha.limitaciones && <p className="ojo-con"><b>Ten en cuenta.</b> {x.ficha.limitaciones}</p>}
          {conPlan && <section className="ficha-prop" aria-label="Qué se propone"><div className="crece"><small>{por ? 'Su revisión espera respuesta' : c.freno.length ? 'Léelo antes de decidir' : 'Qué valoraría'}</small><b>{c.freno.length ? c.freno[0]!.que : prop.titulo}</b><p className="suave">{c.freno[0]?.frase ? `«${c.freno[0].frase.replace(/^[«"]|[»"]$/g, '')}»` : prop.porque[0]}</p></div><Link className="boton principal" href={`${base}/decidir`}>{por ? 'Responder y decidir' : 'Decidir'}</Link></section>}
          {pideBloque(x, hoy()) && <Link href={`${base}/proponer`} className="fila-boton ficha-bor"><span className="crece"><b>Proponer rutina</b><br /><span className="suave chica">{x.rutina ? 'Su bloque se acaba y no hay otro detrás.' : 'Un bloque de tu biblioteca, adaptado a lo que ha contado.'}</span></span><Trazo n="delante" /></Link>}
          <Respuestas />
          {bor.map((p) => <Link key={p.id} href={`${base}/${p.tipo}`} className="fila-boton ficha-bor"><span className="crece"><b>{p.tipo === 'rutina' ? 'Rutina' : 'Dieta'} en borrador</b><br /><span className="suave chica">{n1} no la ve hasta que la apruebes.</span></span><Trazo n="delante" /></Link>)}
          <section className="pila junta"><h2>Qué dicen sus datos</h2>{mira.senales.length > 0 ? <Senales x={x} f={mira} aplazar max={4} /> : <p className="suave">{f.senales.length ? 'Nada que obligue a mirar.' : 'Todavía no hay registros suficientes.'}</p>}
            {resto.senales.length > 0 && <Pliega t="Va como toca" q={resto.senales.slice(0, 3).map((q, i) => i ? q.titulo[0]!.toLowerCase() + q.titulo.slice(1) : q.titulo).join(', ') + '.'}><Senales x={x} f={resto} /></Pliega>}</section>
          <SemanaDeporte l={l} />
          <div className="pliegas">
            <Pliega t="La semana en datos" q={suSemana ? `${suSemana}.` : 'Sin registros esa semana.'} enAncho><Semana sin semana={l} mando={<div className="fila paso-semana"><button type="button" className="boton redondo" aria-label="Semana anterior" onClick={() => semanas(k + 1)}><Trazo n="atras" /></button><span className="num">{k ? `Del ${corta(l)}` : 'En curso'}</span><button type="button" className="boton redondo" aria-label="Semana siguiente" disabled={!k} onClick={() => semanas(k - 1)}><Trazo n="delante" /></button></div>} /></Pliega>
            <Pliega t="Tendencias" q="Peso, fuerza, constancia y recuperación, semana a semana."><Tendencias x={x} hasta={l} titulo="" /></Pliega>
          </div>
        </div>
        <div className="pila ancha">
          <div className="pliegas">
            <Pliega t="Objetivo" q={<>{x.ficha.objetivo || 'Sin objetivo escrito.'}{meta && <><br />{meta.titulo}{va?.pct != null ? `, al ${Math.round(va.pct)} %` : ''}{objs.length > 1 ? `, y ${objs.length - 1} más` : ''}.</>}</>} enAncho><p className="suave">{x.ficha.fase[0]!.toUpperCase() + x.ficha.fase.slice(1)}, nivel {x.ficha.nivel}. Contigo desde el {corta(x.ficha.alta)}. {u ? `Última sesión: ${u.nombre}, ${hace(u.fecha)}.` : 'Sin sesiones todavía.'}</p>{objs.length > 0 && <Objetivos x={x} objs={objs} />}</Pliega>
            {conPlan && <Pliega t="Su plan" q={[x.rutina && `${x.rutina.contenido.nombre}${sb && !sb.antes && !sb.despues ? `, semana ${sb.k + 1} de ${sb.n}` : ''}${x.rutina.hasta ? `, hasta el ${corta(x.rutina.hasta)}` : ''}`, x.dieta && x.dieta.contenido.nombre].filter(Boolean).join('. ') + '.'}><div className="fila envuelve">{x.rutina && <Link className="boton" href={`${base}/rutina`}>Abrir la rutina</Link>}{x.dieta && <Link className="boton" href={`${base}/dieta`}>Abrir la dieta</Link>}<Link className="boton" href={`${base}/revision/cambios`}>Versiones</Link></div></Pliega>}
            <SuApp />
            <Pliega t="Notas privadas" {...(notas.length && { n: notas.length })} q={notas[0]?.texto ?? 'Lo que solo ves tú.'} enAncho><p className="suave chica">No aparecen en su app. Si pide una copia de sus datos, van incluidas.</p>
              <form className="fila" onSubmit={(e) => { e.preventDefault(); if (nota.trim()) void d.guardar('nota', nuevoId(), x.id, { texto: nota.trim(), at: new Date().toISOString() }).then((ok) => { if (ok) ponN('') }) }}><input className="entrada crece" aria-label="Nota nueva" placeholder="Apunta algo" maxLength={3000} value={nota} onChange={(e) => ponN(e.target.value)} /><button className="boton chico" disabled={!nota.trim()}>Guardar</button></form>
              {notas.length > 0 && <ul className="lista">{notas.map((n) => <li key={n.id} className="fila" style={{ padding: '10px 0' }}><span className="crece">{n.texto}<br /><span className="suave chica">{corta(n.at.slice(0, 10))}</span></span><button type="button" className="enlace" onClick={() => void d.borrar('nota', n.id)}>Borrar</button></li>)}</ul>}</Pliega>
            <Pliega t="Historial" q="Planes, revisiones, medidas y decisiones."><Historia sin /></Pliega>
          </div>
          <SuPausa /><Informe inicio={l} />
        </div>
      </div>
    </Lamina>
  )
}
