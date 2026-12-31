import { atencion } from '../dominio/atencion.ts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy, iso, num, sumar } from '../dominio/fechas.ts'
import { resumenMensaje } from '../dominio/envios.ts'
import { NUNCA, descartable, prisa, PRISAS, type Pendiente } from '../dominio/pendientes.ts'
import { confianza, previa } from '../dominio/previa.ts'
import { para } from '../dominio/varios.ts'
import { Voz } from '../ui/Chat.tsx'
import { Sujeto, useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Propuestas, Senales, useInforme } from './Analisis.tsx'
import { Antecedentes } from './Antecedentes.tsx'
import { aparta, Apartar } from './Apartar.tsx'
import { DE, useCola } from './colas.ts'
import { HACER, RESUELVE } from './hacer.ts'
import { alDia, claseDe, laJornada, nueva, personaDe, ponJornada, toca, useJornada } from './jornada.ts'
import { Memoria } from './Memoria.tsx'
import { Rapidas } from './Plantillas.tsx'
import { SinLeer, Una } from './Revisar.tsx'
import { Decidir, Fondo, useCaso, useCasos } from './Decidir.tsx'
import { apunta, aprox, dura, leerTiempos, NOMBRE, prevision } from './tiempos.ts'
import './revisar.css'
import './jornada.css'

/** Mantiene la jornada de acuerdo con la cola y cuenta el tiempo de lo que se tiene delante. Va siempre puesto: también cuenta mientras se resuelve en la ficha o en el estudio. */
export function Pulso() {
  const d = useDatos(), dia = hoy(), yo = d.usuario.id, j = useJornada(dia, yo), [ruta] = useLocation(), busca = useSearch(), vivos = d.pendientesMios, aparte = d.apartados
  useEffect(() => { if (!j) return; const n = alDia(j, vivos, aparte.map((a) => a.p.id)); if (n === j) return; for (const id of n.hechas) if (!j.hechas.includes(id)) apunta(yo, claseDe(id), n.seg[id] ?? 0, dia, personaDe(id)); ponJornada(n) }, [j, vivos, aparte, dia, yo])
  const suyo = !!j?.en && (ruta === '/equipo/jornada' || (!!j.fuera && (ruta.split('/').includes(personaDe(j.en)) || ruta.startsWith('/estudio') || (ruta === '/negocio' && /(^|&)de=/.test(busca))))), toque = useRef(Date.now())
  useEffect(() => { const f = () => { toque.current = Date.now() }, es = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'pointermove'] as const; for (const e of es) addEventListener(e, f, { passive: true }); return () => { for (const e of es) removeEventListener(e, f) } }, [])
  // con la app detrás, o si nadie toca nada en minuto y medio, no se está trabajando en esto
  useEffect(() => { if (!suyo) return; const h = setInterval(() => { const q = laJornada(); if (q?.en && !document.hidden && Date.now() - toque.current < 9e4) ponJornada({ ...q, seg: { ...q.seg, [q.en]: (q.seg[q.en] ?? 0) + 1 } }, true) }, 1000); return () => clearInterval(h) }, [suyo])
  const cola = useRef(vivos); cola.current = vivos
  // decidir desde el Radar también es trabajo: cuenta mientras se toca el caso, no por tenerlo delante
  useEffect(() => {
    if (ruta !== '/equipo') return; let ult = 0, id: string | null = null
    const f = (e: Event) => { const c = (e.target as Element | null)?.closest?.('.panel-caso'); if (c) { ult = Date.now(); id = c.getAttribute('data-id') } }, es = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const; for (const e of es) addEventListener(e, f, { passive: true })
    const h = setInterval(() => { const h0 = laJornada(), en = id, q = h0?.dia === dia && h0.de === yo ? h0 : nueva(dia, yo, cola.current); if (en && !document.hidden && Date.now() - ult < 3e4) ponJornada({ ...q, seg: { ...q.seg, [en]: (q.seg[en] ?? 0) + 1 } }, true) }, 1000)
    return () => { clearInterval(h); for (const e of es) removeEventListener(e, f) }
  }, [ruta, dia, yo])
  return null
}

const cosas = (n: number) => `${n} ${n === 1 ? 'cosa' : 'cosas'}`
/** Una cosa detrás de otra, con lo justo para decidir y sin volver al menú. Nada se envía, se aprueba ni se descarta solo. */
export function Jornada() {
  const d = useDatos(), dia = hoy(), { todo } = useCola(), yo = d.usuario.id, guardada = useJornada(dia, yo), j = guardada ?? nueva(dia, yo, todo), p = toca(j, todo)
  useEffect(() => { const q = laJornada(); if (q?.dia !== dia || q.de !== yo) ponJornada(nueva(dia, yo, todo)); else if (q.fuera) ponJornada({ ...q, fuera: false }) }, [dia]) // eslint-disable-line
  useEffect(() => { const q = laJornada(); if (q && p && q.en !== p.id) ponJornada({ ...q, en: p.id }) }, [p?.id]) // eslint-disable-line
  const cabeza = useRef<HTMLElement>(null), antes = useRef(p?.id)
  useEffect(() => { if (antes.current === p?.id) return; antes.current = p?.id; document.querySelector('.hoja, main')?.scrollTo?.({ top: 0 }); cabeza.current?.scrollIntoView({ block: 'start' }); document.querySelector<HTMLElement>('.jor-una h2, .jor-fin h2')?.focus({ preventScroll: true }) }, [p?.id])
  const vivos = new Set(todo.map((q) => q.id)), ids = j.ids.filter((id) => vivos.has(id) || j.hechas.includes(id)), hechas = j.hechas.length, quedan = todo.length, libres = quedan - j.luego.length, prev = useMemo(() => prevision(todo, leerTiempos(yo)), [todo, yo]), gente = new Set(todo.map((q) => q.atletaId)).size
  const luego = (xs: string[]) => ponJornada({ ...j, luego: [...new Set([...j.luego, ...xs])] }), del = p ? todo.filter((q) => q.atletaId === p.atletaId && q.id !== p.id && !j.luego.includes(q.id)) : [], seg = Object.entries(j.seg).filter(([id]) => j.hechas.includes(id)).reduce((a, [, s]) => a + s, 0)
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {})
  teclas.current = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || !p || (e.target as HTMLElement).closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return; if (e.key === 'j') luego([p.id]); else if (e.key === 'r') document.querySelector<HTMLElement>('.jor-una textarea')?.focus(); else return; e.preventDefault() }
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return <Lamina titulo="Jornada" ancho={1320}><div className="tanda jornada">
    <header className="tanda-cab" ref={cabeza}><div className="crece"><Link href="/equipo" className="enlace">Volver al Radar</Link><h1>{p ? quedan === 1 ? 'Queda una cosa' : `Quedan ${quedan}` : quedan ? 'Lo demás, para luego' : 'Jornada terminada'}</h1></div>
      {p && <p className="suave num" role="status">{hechas ? `${cosas(hechas)} ${hechas === 1 ? 'hecha' : 'hechas'}` : `De ${gente} ${gente === 1 ? 'persona' : 'personas'}`}{prev.con > 0 && `. ${aprox(prev.seg).replace(/^./, (c) => c.toUpperCase())}${prev.sin ? `, sin contar ${prev.sin} que aún no has medido` : ''}`}.</p>}
      {ids.length > 1 && <div className="tanda-barra" aria-hidden="true">{ids.map((id) => <i key={id} data-e={j.hechas.includes(id) ? 'si' : id === p?.id ? 'va' : j.luego.includes(id) ? 'luego' : undefined} />)}</div>}</header>
    {p ? <Sujeto key={p.atletaId} id={p.atletaId}><Tarea key={p.id} p={p} hecho={() => { const q = laJornada(); if (q) ponJornada({ ...q, luego: [...new Set([...q.luego, ...todo.filter((z) => z.atletaId === p.atletaId && (z.clase === 'revision' || seDecide(z))).map((z) => z.id)])] }) }} sola={quedan === 1} salidas={<Salidas p={p} del={del} luego={luego} sola={libres === 1} />} /></Sujeto>
      : <div className="pila tanda-fin jor-fin"><h2 tabIndex={-1}>{hechas ? `Has resuelto ${cosas(hechas)}${seg >= 60 ? ` en ${dura(seg)}` : ''}` : quedan ? 'Todavía no has resuelto nada' : 'Nadie está esperando nada de ti'}</h2>
        {hechas > 0 && <p className="suave">{[...new Set(j.hechas.map(claseDe))].map((c) => { const n = j.hechas.filter((id) => claseDe(id) === c).length; return `${n} ${NOMBRE[c][n === 1 ? 0 : 1]}` }).join(', ')}.{seg >= 60 && ' El tiempo es el que has tenido cada cosa delante.'}</p>}
        {quedan > 0 && <><p>{quedan === 1 ? 'Has dejado una para luego.' : `Has dejado ${quedan} para luego.`}</p><button type="button" className="boton principal" onClick={() => ponJornada({ ...j, luego: [], en: todo.find((q) => j.luego[0] === q.id)?.id ?? todo[0]!.id })}>Seguir con {quedan === 1 ? 'ella' : 'ellas'}</button></>}
        <Link href="/equipo" className={quedan ? 'enlace' : 'boton principal'}>Volver al Radar</Link></div>}
  </div></Lamina>

}
/** Lo que se puede hacer con ella además de resolverla */
function Salidas({ p, del, luego, sola }: { p: Pendiente; del: Pendiente[]; luego: (ids: string[]) => void; sola: boolean }) {
  // lo que se resuelve en la misma decisión no se anuncia como lo siguiente
  const d = useDatos(), { avisar } = useMarco(), [abre, pon] = useState(false), junta = p.clase === 'revision' || seDecide(p), tras = junta ? del.filter((q) => q.clase !== 'revision' && !seDecide(q)) : del
  return <div className="jor-salidas">{!sola && <button type="button" className="boton chico" onClick={() => luego([p.id])}>Para luego</button>}{p.clase !== 'revision' && !seDecide(p) && <button type="button" className="boton chico" onClick={() => pon(true)}>Posponer</button>}{descartable(p) && <button type="button" className="boton chico" onClick={() => void aparta(d, avisar, p, NUNCA, 'Descartado.')}>Descartar</button>}{del.length > 0 && !sola && <button type="button" className="enlace" onClick={() => luego([p.id, ...del.map((q) => q.id)])}>Siguiente persona</button>}
    {tras.length > 0 && <p className="suave chica">Después, de {p.quien.split(' ')[0]}: {tras.map((q) => q.que.toLowerCase()).join(', ')}.</p>}{abre && <Apartar p={p} cerrar={() => pon(false)} />}</div>
}

const CASO = new Set<Pendiente['clase']>(['mensajes', 'caduca', 'reevaluar', 'carga'])
/** Lo que se resuelve decidiendo. Una prueba terminada, no: tiene su propio cierre, con lo que se midió. */
export const seDecide = (p: Pick<Pendiente, 'clase' | 'ir'>) => CASO.has(p.clase) && !p.ir.endsWith('/perfil')
/** Sin revisión de por medio: lo que ha escrito, lo que se acaba o lo que tocaba volver a mirar */
function Suelto({ p, salidas, sola, hecho = () => {} }: { /** sin nada en la cola: se abre porque hay un cambio preparado */ p?: Pendiente | undefined; salidas: React.ReactNode; sola: boolean; hecho?: () => void }) {
  const { x } = useSujeto(), { c, sin } = useCaso(), [abre, pon] = useState(false), peso = c.f.semanas.findLast((s) => s.peso !== null)?.peso
  return <div className="tanda-una jor-una"><section className="tanda-lee pila"><header>{p && <Prisas p={p} />}<h2 tabIndex={-1}>{x.ficha.nombre}</h2><p className="suave">{[x.ficha.fase, x.ficha.nivel, peso ? `${num(peso, 1)} kg` : ''].filter(Boolean).join(', ')}</p></header><p className="panel-frase">{p && <><b>{p.que}.</b>{p.clase !== 'mensajes' && ` ${p.detalle}`} </>}<span className="suave">{c.conclusion}</span></p><SinLeer ms={sin} /><Senales x={x} f={c.f} max={3} /><Fondo /><Memoria breve /><Antecedentes /></section>
    <aside className="tanda-escribe pila" aria-label="Decidir y responder"><Decidir c={c} sin={sin} hecho={hecho} posponer={p ? () => pon(true) : hecho} sola={sola} />{p?.clase === 'mensajes' && <Leido />}{salidas}</aside>{abre && p && <Apartar p={p} cerrar={() => pon(false)} />}</div>
}
/** Una sola persona, abierta desde el Radar o desde su ficha. Al aprobar pasa a la siguiente que tenga algo preparado. */
export function Uno({ id }: { id: string }) {
  const d = useDatos(), x = d.expediente(id), [, ir] = useLocation(), { todo } = useCola(), casos = useCasos(), sig = [...todo.filter((p) => p.clase === 'revision' || seDecide(p)).map((p) => p.atletaId), ...casos.filter((c) => c.listo).map((c) => c.id)].find((q) => q !== id)
  // sin mandar a otro sitio: en un dispositivo recién abierto sus datos pueden estar llegando, y entonces aparece aquí mismo
  if (!x) return <Lamina titulo="Decidir"><h1>No puedes ver a este atleta</h1><p className="suave">Ya no es cliente tuyo o ha retirado su permiso.</p><Link href="/equipo" className="enlace">Volver al Radar</Link></Lamina>
  return <Lamina titulo="Decidir" ancho={1320}><div className="tanda jornada"><header className="tanda-cab"><div className="crece"><h1 className="oculto">Decidir: {x.ficha.nombre}</h1><Link href="/equipo" className="enlace">Volver al Radar</Link></div></header><SuCaso id={id} sola={!sig} sigue={() => ir(sig ? `/equipo/${sig}/decidir` : '/equipo')} /></div></Lamina>
}
/** Todo lo que hace falta para decidir sobre una persona. Es lo mismo en su pantalla y dentro del Radar. */
export function SuCaso({ id, sigue, sola }: { id: string; sigue: () => void; sola: boolean }) {
  const d = useDatos(), x = d.expediente(id), { todo } = useCola(), ps = todo.filter((p) => p.atletaId === id), rev = ps.find((p) => p.clase === 'revision'), r = rev && x?.revisiones.find((q) => q.id === rev.huella), [abre, pon] = useState(false), pv = useMemo(() => x && r && previa(x, r, d.ejercicios, d.alimentos, hoy()), [x, r, d.ejercicios, d.alimentos])
  if (!x) return null
  return <Sujeto id={id}>{r && pv ? <div className="tanda-una jor-una"><Una r={r} p={pv} hecho={sigue} luego={sigue} ultima={sola} posponer={() => pon(true)} />{abre && rev && <Apartar p={rev} cerrar={() => pon(false)} />}</div> : <Suelto p={ps.find((p) => seDecide(p))} sola={sola} hecho={sigue} salidas={null} />}</Sujeto>
}
function Leido() { const { d, x, base } = useSujeto(); return <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => void d.marcarLeidos(x.id)}>Visto, sin respuesta</button><Link className="enlace" href={`${base}/mensajes`} onClick={alSalir}>Conversación entera</Link></div> }

function Tarea({ p, salidas, sola, hecho }: { p: Pendiente; salidas: React.ReactNode; sola: boolean; /** decidido: lo que siga pendiente de esa persona se queda en la cola, pero se pasa a la siguiente */ hecho: () => void }) {
  const [abre, pon] = useState(false), { d, x } = useSujeto(), rev = useCola().todo.find((q) => q.atletaId === p.atletaId && q.clase === 'revision'), /* si además espera respuesta a su revisión, todo se decide con ella delante */ r = p.clase === 'revision' || (rev && seDecide(p)) ? x.revisiones.find((q) => q.id === (rev ?? p).huella) : undefined, pv = useMemo(() => r && previa(x, r, d.ejercicios, d.alimentos, hoy()), [r, x, d.ejercicios, d.alimentos])
  if (r && pv) return <div className="tanda-una jor-una"><Una r={r} p={pv} hecho={hecho} luego={() => {}} posponer={() => pon(true)} ultima={sola} pie={salidas} />{abre && <Apartar p={p} cerrar={() => pon(false)} />}</div>
  // lo que se resuelve decidiendo se decide aquí, con todo lo de esa persona a la vez
  if (seDecide(p)) return <Suelto p={p} salidas={salidas} sola={sola} hecho={hecho} />
  return <div className="tanda-una jor-una"><header className="jor-cab"><Prisas p={p} /><h2 tabIndex={-1}>{x.ficha.nombre}</h2><p className="panel-frase"><b>{p.que}.</b>{p.clase !== 'mensajes' && ` ${p.detalle}`}</p></header>
    <aside className="jor-hace pila" aria-label="Qué hacer"><Accion p={p} />{salidas}</aside>
    {DE[p.clase] !== 'cobros' && <Contexto />}</div>
}
export function Prisas({ p }: { p: Pendiente }) { const q = prisa(p); return <p className="jor-prisa" data-p={q}>{PRISAS[q]}</p> }

/** Lo que hay que saber de esa persona para decidir, sin abrir su ficha */
function Contexto() {
  const { x, base } = useSujeto(), f = useInforme(x), { falta } = confianza(f, x), props = f.propuestas.filter((q) => q.area !== 'mantener'), peso = f.semanas.findLast((s) => s.peso !== null)?.peso
  return <section className="jor-contexto pila"><header><h3>Cómo va</h3><p className="suave chica">{[x.ficha.fase, x.ficha.nivel, peso ? `${num(peso, 1)} kg` : ''].filter(Boolean).join(', ')}</p></header>
    <p>{f.frase}</p><Senales x={x} f={f} max={3} /><Memoria breve /><Antecedentes />
    {falta.length > 0 && <p className="suave chica">Falta información: {falta.join(', ')}.</p>}
    {props.length > 0 && <details className="memoria tanda-valora"><summary><span><b>Qué valoraría</b><span className="suave chica">{props.map((q) => q.titulo).join('. ')}</span></span></summary><Propuestas x={x} f={{ ...f, propuestas: props }} /></details>}
    <div className="fila envuelve"><Link className="boton chico" href={base}>Su ficha</Link><Link className="boton chico" href={`${base}/rutina`}>Rutina</Link><Link className="boton chico" href={`${base}/dieta`}>Dieta</Link></div></section>
}

/** Lo que se puede resolver escribiendo se resuelve aquí; lo demás abre su sitio y se vuelve con un toque */
function Accion({ p }: { p: Pendiente }) {
  const { d, x } = useSujeto(), sinCuestionario = p.clase === 'sin-plan' && !x.inicial?.enviada
  if (p.clase === 'sin-registrar') return <Escribe p={p} semilla={`Hola, {nombre}. Hace unos días que no apuntas nada. ¿Va todo bien? Si te está costando seguir el plan, dímelo y lo ajustamos.`} />
  if (p.clase === 'atencion') return <Escribe p={p} semilla={atencion(x, d.charla(x.id), d.usuario.id, hoy(), d.ejercicios)?.texto ?? 'Hola, {nombre}. ¿Cómo lo llevas?'} />
  if (p.clase === 'sin-grabar') return <Escribe p={p} espera semilla="Hola, {nombre}. ¿Has podido probar lo que te corregí? Cuando hagas ese ejercicio, grábame una serie y lo miro." enlace />
  if (sinCuestionario) return <Escribe p={p} espera semilla="Hola, {nombre}. Para prepararte el plan necesito que respondas el cuestionario que tienes al entrar en la app. Si algo no lo ves claro, dímelo y te ayudo." enlace />
  return <Ir p={p} />
}
const alSalir = () => { const j = laJornada(); if (j) ponJornada({ ...j, fuera: true }) }
function Ir({ p, segundo }: { p: Pendiente; segundo?: boolean }) { return <>{!segundo && RESUELVE[p.clase] && <p className="suave">{RESUELVE[p.clase]}</p>}<Link className={segundo ? 'enlace' : 'boton principal lleno'} href={p.ir} onClick={alSalir}>{HACER[p.clase]}</Link></> }

function Escribe({ p, semilla, leyendo, espera, enlace }: { p: Pendiente; semilla?: string; /** hay algo suyo por leer */ leyendo?: boolean; /** escribir no lo resuelve: se aparta tres días por si responde */ espera?: boolean; enlace?: boolean }) {
  const { d, x, base } = useSujeto(), { avisar, avisarEnvio } = useMarco(), yo = d.usuario.id, ms = d.charla(x.id), n1 = x.ficha.nombre.split(' ')[0]!, borrador = semilla ? para(semilla, x.ficha.nombre) : '', [t, pon] = useState(borrador), [rap, ponRap] = useState(false), [ocupado, ocupa] = useState(false), caja = useRef<HTMLTextAreaElement>(null)
  // lo que no ha leído y, delante, hasta dos mensajes para saber de qué se hablaba
  const k = ms.findIndex((m) => m.autorId !== yo && !m.leido), ven = leyendo && k >= 0 ? ms.slice(Math.max(0, k - 2)) : ms.slice(-2), largo = ven.length > 8 ? ven.slice(-8) : ven
  const envia = async () => { const q = t.trim(); if (!q || ocupado) return; ocupa(true); try { await d.enviarMensaje(x.id, q); if (leyendo) await d.marcarLeidos(x.id); if (espera) await aparta(d, avisar, p, sumar(hoy(), 2), `Enviado. Si no responde, vuelve el ${corta(sumar(hoy(), 3))}.`); else avisarEnvio('Mensaje enviado.') } finally { ocupa(false) } }
  return <section className="pila junta jor-escribe"><h3>{leyendo ? 'Vuestra conversación' : `Escribir a ${n1}`}</h3>
    {largo.length > 0 && <ol className="jor-charla">{largo.map((m) => <li key={m.id} data-mio={m.autorId === yo || undefined} data-nuevo={(m.autorId !== yo && !m.leido) || undefined}>{m.adjunto?.tipo === 'audio' && !m.adjunto.borrado ? <Voz m={m} /> : <p>{m.adjunto ? resumenMensaje(m, 400) : m.texto}</p>}<span className="suave chica">{m.autorId === yo ? 'Tú, ' : ''}{iso(new Date(m.creado)) === hoy() ? new Date(m.creado).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : corta(iso(new Date(m.creado)))}</span></li>)}</ol>}
    <textarea ref={caja} className="entrada" aria-label={`Mensaje para ${x.ficha.nombre}`} rows={semilla ? 5 : 3} maxLength={4000} placeholder={`Contesta a ${n1}`} value={t} onChange={(e) => pon(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void envia() } }} />
    {borrador && t === borrador && <p className="suave chica">Es un borrador. Cámbialo a tu gusto: solo sale si lo envías.</p>}
    <button type="button" className="boton principal lleno" title="Ctrl Enter" disabled={!t.trim() || ocupado} onClick={() => void envia()}>Enviar y seguir</button>
    <div className="fila envuelve">{leyendo && <button type="button" className="boton chico" onClick={() => void d.marcarLeidos(x.id)}>Visto, sin respuesta</button>}<button type="button" className="boton chico jor-rapida" aria-label="Respuestas guardadas" title="Respuestas guardadas" onClick={() => ponRap(true)}><Trazo n="rapida" /></button>{enlace ? <Ir p={p} segundo /> : <Link className="enlace" href={`${base}/mensajes`} onClick={alSalir}>Conversación entera</Link>}</div>
    {rap && <Rapidas nombre={n1} escrito={t} usar={(q) => { pon(q); ponRap(false); requestAnimationFrame(() => caja.current?.focus()) }} cerrar={() => ponRap(false)} />}</section>
}

/** Fuera de la jornada, cómo volver a ella. Aparece mientras se resuelve algo en otra pantalla. */
export function VolverAJornada() {
  const { usuario } = useDatos(), j = useJornada(hoy(), usuario.id), { todo } = useCola(), [ruta] = useLocation(), busca = useSearch()
  // el estudio y el cine ocupan la pantalla entera y tienen su propia salida
  if (!j?.fuera || ruta === '/equipo/jornada' || /^\/equipo\/[^/]+\/(estudio|cine)/.test(ruta) || !(/^\/(equipo|mensajes)\/[^/]+/.test(ruta) || ruta.startsWith('/estudio') || (ruta === '/negocio' && /(^|&)de=/.test(busca)))) return null
  const hecho = !todo.some((q) => q.id === j.en), p = hecho ? toca(j, todo) : undefined
  return <div className="siguiente jor-vuelve" data-hecho={hecho || undefined} role="status"><Link href="/equipo/jornada" className="fila-boton"><span className="crece">{hecho ? <><span className="suave chica">Hecho. {p ? `Quedan ${todo.length}. Lo siguiente` : 'No queda nada más'}</span><br />{p ? <><b>{p.quien}.</b> {p.que}</> : <b>Terminar la jornada</b>}</> : <b>Volver a la jornada</b>}</span><Trazo n="delante" /></Link></div>
}
