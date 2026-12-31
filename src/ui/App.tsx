import { alcance } from '../academia/punto.ts'
import { conModulo } from '../dominio/vista.ts'
import { conPruebas, esMulti } from '../dominio/deporte/agenda.ts'
import { Guia } from './Guia.tsx'
import { createPortal } from 'react-dom'
import { lazy, Suspense, type ComponentType, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Premio } from '../progreso/Gloria.tsx'
import { nativa } from '../salud/puente.ts'
import { ClaveObligada } from './ClaveObligada.tsx'
import { Link, Redirect, Route, Switch, useLocation } from 'wouter'
import { Almacen, fijarAlmacen, useDatos, type Modo } from '../datos/almacen.ts'
import { ATLETA_DEMO, HIBRIDO, PREPARADOR } from '../datos/demo-ids.ts'
import { configurado, servidor, quienSoy, cerrarSesion, olvidarSesion } from '../datos/servidor.ts'
import { hoy } from '../dominio/fechas.ts'
import type { Usuario } from '../dominio/tipos.ts'
import { quitarAvisos, refrescarAvisos } from './avisosMovil.ts'
import { llena } from './mochila.ts'
import { aplicarTema, CtxMarco, guardarPref, leerPref, Sujeto, type Marco, type Preferencias } from './contexto.tsx'
import { Degradado, Icono, Trazo, type Icono_ } from './iconos.tsx'
import { Escena } from '../escena/Escena.tsx'
import { motor } from '../escena/motor.ts'
import { escuchar, sonar } from './sonido.ts'
import { arrancar, mismaHoja, useRiel } from './movimiento.ts'
import { olvidaVista, useVista, visibles } from '../equipo/colas.ts'
import { aparta, BASE_PRACTICA, devuelve, type Entrada as Practica } from '../academia/puerta.ts'
import { Acceso } from './Acceso.tsx'
import { Consentimiento } from './Consentimiento.tsx'
import { Lamina } from './piezas.tsx'
import { Isotipo, Palabra } from './Isotipo.tsx'
import { Red } from './Red.tsx'
import { Vistas, vistasDe } from './Vistas.tsx'
import { recuerda } from './origen.ts'
import { PaginaPrivacidad } from './Privacidad.tsx'
import { marcaEntreno } from './ocupado.ts'
import { latir } from '../datos/uso.ts'
import { leeAvance } from '../academia/progreso.ts'
import { descanso } from '../atleta/descanso.ts'
import { modoDe } from '../dominio/analisis.ts'

type Pantallas = typeof import('../atleta/Rutas.tsx')
let suyas: Pantallas | undefined, pide: Promise<unknown> | undefined
export const traeAtleta = () => pide ??= import('../atleta/Rutas.tsx').then((m) => { suyas = m }, (e: unknown) => { pide = undefined; throw e })
/** Una vez cargadas se pintan en el acto: con `lazy`, cada pantalla parpadearía la primera vez que se abre */
const de = <K extends keyof Pantallas>(k: K) => function Pantalla(p: Pantallas[K] extends () => unknown ? object : Parameters<Pantallas[K]>[0]) { if (!suyas) throw traeAtleta(); const C = suyas[k] as unknown as ComponentType<object>; return <C {...p as object} /> }
const Hoy = de('Hoy'), Entreno = de('Entreno'), EnCurso = de('EnCurso'), Cuestionario = de('Cuestionario'), Dieta = de('Dieta'), Cuerpo = de('Cuerpo'), Medidas = de('Medidas'), MiDia = de('MiDia'), Progreso = de('Progreso'), Revision = de('Revision'), Seguimiento = de('Seguimiento'), Chat = de('Chat'), Ajustes = de('Ajustes')
const PaginaInstalar = lazy(() => import('./PaginaInstalar.tsx'))
const Dispositivos = lazy(() => import('../atleta/Dispositivos.tsx').then((m) => ({ default: m.Dispositivos })))
const Gloria = lazy(() => import('../progreso/Gloria.tsx').then((m) => ({ default: m.Gloria })))
const traeArena = () => import('../arena/ui/Arena.tsx'), Arena = lazy(traeArena)
const traeCine = () => import('../estudio/Cine.tsx'), traeTecnica = () => import('../estudio/Tecnica.tsx')
const PaginaCine = lazy(() => traeCine().then((m) => ({ default: m.PaginaCine })))
const SesionDeporte = lazy(() => import('../atleta/deporte/Sesion.tsx').then((m) => ({ default: m.SesionDeporte }))), NuevaActividad = lazy(() => import('../atleta/deporte/Sesion.tsx').then((m) => ({ default: m.NuevaActividad }))), Pruebas = lazy(() => import('../progreso/Pruebas.tsx').then((m) => ({ default: m.Pruebas }))), Rendimiento = lazy(() => import('../progreso/Rendimiento.tsx').then((m) => ({ default: m.Rendimiento }))), Carga = lazy(() => import('../progreso/Carga.tsx').then((m) => ({ default: m.Carga })))
const Tecnica = lazy(() => traeTecnica().then((m) => ({ default: m.Tecnica })))
/** Con la app ya quieta se adelanta el código de Arena y del estudio: al tocarlos no hay pantalla en blanco */
const adelanta = () => { const t = setTimeout(() => { void Promise.all([traeArena(), traeCine(), traeTecnica()]).catch(() => {}) }, 700); return () => clearTimeout(t) }
const Abriendo = () => <Lamina titulo="Abriendo"><p className="suave" role="status">Abriendo</p></Lamina>
const Guiado = lazy(() => import('../academia/Guiado.tsx').then((m) => ({ default: m.Guiado })))
const Academia = lazy(() => import('../academia/Academia.tsx').then((m) => ({ default: m.Academia })))
const Preparador = lazy(() => import('../equipo/Rutas.tsx'))
const ACCESO = 'sayago-acceso'
type Entrada = { modo: Modo; usuario: Usuario }
const leerAcceso = () => { try { const a = JSON.parse(localStorage.getItem(ACCESO) ?? 'null') as Entrada | null; return a && a.usuario.id + a.modo } catch { return null } }
// quien ya entró en este móvil no espera a que la app arranque para pedir sus pantallas; quien está en la puerta, tampoco las espera al entrar
if (leerAcceso()) void traeAtleta().catch(() => {}); else setTimeout(() => void traeAtleta().catch(() => {}), 1200)
/** Salir nunca se queda esperando: cada paso tiene un tope y un fallo no detiene los demás */
const comoMucho = (ms: number, p: Promise<unknown>) => Promise.race([p.catch(() => {}), new Promise((ok) => setTimeout(ok, ms))])
const LLAVE_H = 'sayago-demo-h', conOpositor = () => localStorage.getItem(LLAVE_H) === '1' || /[?&]hibrido\b/.test(location.search)
const usuarioDemo = (rol: Usuario['rol'] | 'opositor'): Usuario => rol === 'opositor' ? { id: HIBRIDO, rol: 'atleta', nombre: 'Noa Rivas', atletaId: HIBRIDO } : rol === 'preparador' ? { id: PREPARADOR, rol, nombre: 'Sergio Sayago', atletaId: null } : { id: ATLETA_DEMO, rol, nombre: 'Marcos Vidal', atletaId: ATLETA_DEMO }

/** El lienzo de la estatua queda por debajo de todo y sobrevive a los cambios de pantalla */
export function App() {
  useEffect(escuchar, []); useLayoutEffect(arrancar, [])
  return <><Escena /><Degradado /><Raiz /></>
}
function Raiz() {
  const [almacen, ponAlmacen] = useState<Almacen | null>(null), [listo, ponListo] = useState(false), [lugar, ir] = useLocation()
  const abrir = useCallback(async (a: Entrada) => {
    const m = __DEMO__ && a.modo === 'demo' ? await import('../datos/demo.ts') : undefined, op = !!m && conOpositor(), s = await Almacen.abrir(a.modo, a.usuario, m && (op ? () => m.datosDemo(undefined, true) : m.datosDemo), m?.MUESTRAS, undefined, op ? 'sayago-demo-h1' : undefined)
    localStorage.setItem(ACCESO, JSON.stringify(a)); localStorage.setItem('sayago-conocido', '1'); localStorage.removeItem('sayago-salida'); fijarAlmacen(s); ponAlmacen(s)
  }, [])
  const [fallo, errorLocal] = useState(false)
  useEffect(() => {
    async function recuperar() {
      let a: Entrada | null = null
      try { a = JSON.parse(localStorage.getItem(ACCESO) ?? 'null') } catch { /* recuperar con la sesión */ }
      if (a?.modo === 'demo') {
        if (__DEMO__) return abrir(a)
        localStorage.removeItem(ACCESO); indexedDB.deleteDatabase('sayago-demo-2'); indexedDB.deleteDatabase('sayago-demo-3')
        return
      }
      if (localStorage.getItem('sayago-salida') || !configurado || !localStorage.getItem('sayago-sesion')) return
      // Si la sesión guardada es de quien usó la app aquí, se abre ya con lo del móvil: renovar el acceso puede tardar medio minuto sin cobertura.
      // Permisos y caducidad los sigue decidiendo el servidor al sincronizar.
      let dueno: string | undefined
      try { dueno = (JSON.parse(localStorage.getItem('sayago-sesion')!) as { user?: { id?: string } }).user?.id } catch { /* dañada: decide el servidor */ }
      if (dueno && a?.modo === 'servidor' && a.usuario?.id === dueno && (a.usuario.rol === 'preparador' || a.usuario.atletaId === dueno)) return abrir(a)
      const { data, error } = await (await servidor()).auth.getSession()
      if (error) {
        if (error.status === 400 || error.status === 401 || error.status === 403) return
        throw error
      }
      if (!data.session) return
      const usuario = await quienSoy()
      if (usuario.id !== data.session.user.id || (usuario.rol === 'atleta' && usuario.atletaId !== usuario.id)) throw new Error('Perfil incoherente')
      const actual = await (await servidor()).auth.getSession()
      if (actual.data.session?.user.id === usuario.id && !localStorage.getItem('sayago-salida')) await abrir({ modo: 'servidor', usuario })
    }
    void recuperar().catch(() => errorLocal(true)).finally(() => ponListo(true))
  }, [abrir])
  /** Al salir se cierra la sesión y, salvo que caduque con datos sin enviar, no queda nada en el dispositivo */
  const saliendo = useRef(false), salir = useCallback(async (vaciar = true) => {
    if (saliendo.current) return; saliendo.current = true
    const real = almacen?.modo === 'servidor'
    localStorage.setItem('sayago-salida', '1'); localStorage.removeItem(ACCESO); await new Promise((ok) => setTimeout(ok, 80)) // las demás pestañas se cierran antes de vaciar
    void import('../datos/rutasPrivadas.ts').then((m) => m.olvidaBiblioteca())
    if (real && vaciar) await comoMucho(3000, almacen.vaciar()); else almacen?.cerrar()
    if (real) { await comoMucho(2000, import('../salud/motor.ts').then((q) => q.duerme())); await comoMucho(4000, quitarAvisos()); await comoMucho(4000, cerrarSesion()); olvidarSesion() }
    if (vaciar) { olvidaVista(); sessionStorage.removeItem('sayago-tanda'); localStorage.removeItem('sayago-jornada'); dispatchEvent(new Event('sayago-releer')) }
    marcaEntreno(null); localStorage.removeItem('sayago-aparato'); localStorage.removeItem('sayago-descanso'); localStorage.removeItem('sayago-crono'); for (const k of Object.keys(localStorage)) if (k.startsWith('sayago-arena:')) localStorage.removeItem(k); fijarAlmacen(null); ponAlmacen(null); ir('/', { replace: true }); saliendo.current = false
  }, [almacen, ir])
  // en la app del móvil, lo de Apple Salud o Health Connect se pone al día al abrirla; en la web no se descarga nada de esto
  useEffect(() => { if (almacen?.usuario.rol !== 'atleta' || !(nativa() || (__DEMO__ && '__movilPrueba' in globalThis))) return; let m: { para: () => void } | undefined, vivo = true; void import('../salud/uso.ts').then((q) => { if (vivo) m = q.motorDe(almacen) }); return () => { vivo = false; m?.para() } }, [almacen])
  // si se sale o se cambia de cuenta en otra pestaña, esta no se queda con los datos de antes
  useEffect(() => {
    if (!almacen) return
    const f = () => { if (!saliendo.current && leerAcceso() !== almacen.usuario.id + almacen.modo) { almacen.cerrar(); location.replace('/') } }
    addEventListener('storage', f); document.addEventListener('visibilitychange', f); return () => { removeEventListener('storage', f); document.removeEventListener('visibilitychange', f) }
  }, [almacen])
  // ——— Práctica: otra base, con gente inventada. La de verdad sigue abierta detrás y no se toca ———
  const [practica, ponPractica] = useState<{ a: Almacen; e: Practica; n: number; /** cada vez que se siembra */ s: number } | null>(null), [recorre, ponRecorre] = useState<Practica | null>(null), antes = useRef({ ruta: '/', y: 0 }), abierta = useRef<Almacen | null>(null)
  const siembra = useCallback(async (e: Practica, n: number) => {
    const [m, q] = await Promise.all([import('../datos/demo.ts'), import('../academia/escenario.ts')]); abierta.current?.cerrar()
    const a = await Almacen.abrir('demo', usuarioDemo(e.rol), () => q.escenario(m.datosDemo(), e.leccion, m.hibrido), m.MUESTRAS, BASE_PRACTICA); abierta.current = a; localStorage.removeItem('sayago-jornada'); dispatchEvent(new Event('sayago-releer')); fijarAlmacen(a); ponPractica({ a, e, n, s: Date.now() })
  }, [])
  const dejar = useCallback(() => {
    abierta.current?.cerrar(); abierta.current = null; devuelve(); dispatchEvent(new Event('sayago-releer')); aplicarTema(); descanso.releer(); fijarAlmacen(almacen); ponPractica(null); ir(antes.current.ruta, { replace: true })
    const y = antes.current.y; if (y) { let n = 0; const f = () => { const h = document.querySelector('.cuerpo-hoja'); if (h) h.scrollTop = y; if (n++ < 12 && h?.scrollTop !== y) requestAnimationFrame(f) }; requestAnimationFrame(f) }
  }, [almacen, ir])
  useEffect(() => { if (almacen && !abierta.current && devuelve()) { aplicarTema(); ir('/', { replace: true }) } }, [almacen]) // eslint-disable-line -- se cerró la app en plena práctica
  useEffect(() => {
    const f = (ev: Event) => {
      const e = (ev as CustomEvent<Practica>).detail; if (!almacen) return
      if (e.pantalla !== undefined) return abierta.current ? undefined : ponRecorre(e)
      if (!abierta.current) { antes.current = { ruta: location.pathname + location.search, y: document.querySelector('.cuerpo-hoja')?.scrollTop ?? 0 }; aparta() }
      ponRecorre(null); void siembra(e, Date.now())
    }
    addEventListener('sayago-practica', f); return () => removeEventListener('sayago-practica', f)
  }, [almacen, siembra])
  useEffect(() => { if (__DEMO__) void import('../academia/cursos/indice.ts') }, [])
  if (lugar === '/privacidad') return <PaginaPrivacidad />
  if (lugar === '/instalar') return <Suspense fallback={null}><PaginaInstalar /></Suspense>
  if (!listo) return <Lamina titulo="Cargando"><p role="status" className="suave tarda">Abriendo tu sesión</p></Lamina>
  if (fallo) return <Lamina titulo="Recuperar acceso"><h1>No se pudo abrir la sesión</h1><p>Comprueba la conexión y el espacio disponible. Conservamos los registros pendientes.</p><button className="boton principal" onClick={() => location.reload()}>Reintentar</button><button className="boton" onClick={() => errorLocal(false)}>Volver al acceso</button></Lamina>
  const pasar = (a: Entrada) => void abrir(a).then(() => ir('/', { replace: true }))
  if (!almacen) return <Acceso demo={__DEMO__ ? (rol) => { if (rol === 'opositor') localStorage.setItem(LLAVE_H, '1'); pasar({ modo: 'demo', usuario: usuarioDemo(rol) }) } : undefined} entrar={(usuario) => pasar({ modo: 'servidor', usuario })} />
  const vivo = practica?.a ?? almacen, dentro = <><Dentro key={vivo.nombre + vivo.usuario.id + (practica?.s ?? '')} almacen={vivo} salir={practica ? async () => dejar() : salir} />
    {(practica || recorre) && <Suspense fallback={null}><Guiado key={practica?.n ?? 'aqui'} e={practica?.e ?? recorre!} real={almacen} practica={!!practica} repone={() => siembra(practica!.e, practica!.n)} cerrar={() => practica ? dejar() : ponRecorre(null)} /></Suspense>}</>
  return almacen.modo === 'servidor' ? <ClaveObligada prep={almacen.usuario.rol === 'preparador'} salir={() => void salir()}>{dentro}</ClaveObligada> : dentro
}

type Destino = readonly [string, string, Icono_]
const ATLETA: Destino[] = [['/hoy','Hoy','hoy'],['/entreno','Entreno','entreno'],['/dieta','Nutrición','dieta'],['/seguimiento','Progreso','progreso'],['/arena','Arena','arena']]
function activa(ruta: string, r: string, prep: boolean) {
  if (!prep && /^\/(pruebas|carga|rendimiento)(\/|$)/.test(ruta)) return r === '/seguimiento'
  if (/^\/sesion(\/|$)/.test(ruta)) return r === '/hoy'
  const v = vistasDe(ruta, prep); if (v) return r === v.de
  if (/^\/equipo\/[^/]+\/estudio/.test(ruta)) return r === '/estudio'
  if (ruta === '/equipo/jornada' || ruta === '/equipo/revisar') return r === '/equipo'
  if (ruta.startsWith('/equipo/')) return r === '/clientes'
  if (ruta === '/progreso/logros' || ruta.startsWith('/arena')) return r === '/arena'
  if (/^\/(dia|cuestionario)(\/|$)/.test(ruta)) return r === '/hoy'
  if (/^\/(cuerpo|medidas|revision|cine|permiso)(\/|$)/.test(ruta)) return r === '/seguimiento'
  if (/^\/(tecnica|correccion)(\/|$)/.test(ruta)) return r === '/entreno'
  return ruta === r || ruta.startsWith(r + '/')
}
const PREP: Destino[] = [['/equipo', 'Radar', 'radar'], ['/clientes','Clientes','equipo'], ['/planificar','Planificar','planificar'], ['/estudio','Estudio','estudio'], ['/mensajes', 'Mensajes', 'mensajes'], ['/negocio','Negocio','negocio']]

function Dentro({ almacen, salir }: { almacen: Almacen; salir: (v?: boolean) => Promise<void> }) {
  const [pref, ponP] = useState(leerPref), [aviso, ponAviso] = useState<{ t: string; a?: { texto: string; hacer: () => void } } | null>(null)
  const [ruta, irA] = useLocation(), d = useDatos(), prep = almacen.usuario.rol === 'preparador', ocultos = useVista().ocultos, esperan = new Set(visibles(d.pendientesMios, ocultos).map((p) => p.atletaId)).size
  const caja = useRef<HTMLDivElement>(null); useLayoutEffect(() => { caja.current?.removeAttribute('data-baja'); mismaHoja(); if (prep) recuerda(ruta) }, [ruta])
  const avisar = useCallback<Marco['avisar']>((t, a) => { ponAviso({ t, a }); sonar('aviso') }, [])
  useEffect(() => { if (!aviso) return; const h = setTimeout(() => ponAviso(null), aviso.a ? 9000 : 4500); return () => clearTimeout(h) }, [aviso])
  const avisarEnvio = useCallback<Marco['avisarEnvio']>((si) => { const h = setTimeout(() => avisar('Guardado. Enviando.'), 600); void almacen.llegado().then((v) => { clearTimeout(h); if (v !== null) avisar(v ? si : 'Guardado en este dispositivo. Se envía solo al volver la conexión.') }) }, [almacen, avisar])
  useEffect(() => { almacen.avisar = (t) => avisar(t); almacen.alCaducar = () => avisar('Tu acceso ha caducado. Lo pendiente sigue guardado aquí.', { texto: 'Entrar', hacer: () => void salir(false) }) }, [almacen, avisar, salir])
  // aparte de los demás avisos: ninguno lo tapa para siempre, y no sale a mitad de un entreno
  const [nueva, ponNueva] = useState<(() => void) | null>(null); useEffect(() => { const f = (e: Event) => ponNueva(() => (e as CustomEvent<() => void>).detail); addEventListener('sayago-version', f); /* el servidor ya no entiende esta versión: se busca la nueva en cuanto se puede */ const v = () => void import('./version.ts').then((q) => q.buscaVersion()).then((entra) => { if (entra) ponNueva(() => entra) }, () => {}); addEventListener('sayago-vieja', v); return () => { removeEventListener('sayago-version', f); removeEventListener('sayago-vieja', v) } }, [])
  useEffect(() => { if (almacen.modo === 'servidor') void refrescarAvisos().catch(() => {}) }, [almacen])
  // tocar un aviso con la app abierta lleva a su pantalla
  useEffect(() => { const s = navigator.serviceWorker, f = (e: MessageEvent<{ sayago?: string; ir?: string }>) => { if (e.data?.sayago === 'ir' && e.data.ir?.startsWith('/')) irA(e.data.ir) }; s?.addEventListener('message', f); return () => s?.removeEventListener('message', f) }, [irA])
  useEffect(() => { motor.quieto = pref.movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches; document.documentElement.classList.toggle('quieto', pref.movimiento === 'no') /* en la raíz: los diálogos y avisos cuelgan del cuerpo */; motor.despierta() }, [pref.movimiento])
  const suyo = prep ? null : d.expediente(almacen.usuario.atletaId ?? ''), planes = `${suyo?.rutina?.id} ${suyo?.dieta?.id}`; useEffect(() => prep || almacen.nombre === BASE_PRACTICA ? undefined : llena(suyo?.rutina?.contenido, suyo?.dieta?.contenido, async () => { if (!suyo?.rutina) return []; const [{ deLaSemana }, { rutaToma }] = await Promise.all([import('../dominio/portada.ts'), import('../dominio/fotos-sayago.ts')]); return deLaSemana(suyo, suyo.rutina.contenido, d.ejercicios, hoy(), pref.fotos).map((f) => rutaToma(f.id, 832)) }, async () => suyo ? (await import('../arena/llevar.ts')).paraLlevar(suyo, d.ejercicios, hoy()) : { medallas: [], marca: [] }), [prep, planes, pref.fotos]) // eslint-disable-line
  alcance.multi = !suyo || esMulti(suyo) || conPruebas(suyo)
  const guiado = !prep && !!Object.keys(leeAvance(almacen.usuario.id).hechas).length; useEffect(() => { if (almacen.nombre !== BASE_PRACTICA) void latir(almacen, guiado) }, [d.conexion, d.pendientes, guiado]) // eslint-disable-line
  // con un entreno sin terminar, ninguna versión nueva entra sola, aunque se cierre y se vuelva a abrir la app
  const abierto = suyo && almacen.nombre !== BASE_PRACTICA ? suyo.sesiones.findLast((s) => !s.fin && !s.traida && Date.now() - s.inicio < 6 * 36e5)?.inicio ?? null : null; useEffect(() => { if (almacen.nombre !== BASE_PRACTICA && (prep || suyo)) marcaEntreno(abierto) }, [abierto, prep, !suyo]) // eslint-disable-line
  // la celebración vive fuera de la pantalla que la gana: así cerrar la app a media fiesta no deja a nadie en un entreno ya terminado
  const [premios, celebrar] = useState<Premio[]>([])
  const marco = useMemo<Marco>(() => ({ pref, avisar, avisarEnvio, celebrar, salir, ponerPref: (p: Partial<Preferencias>) => ponP((v) => { const n = { ...v, ...p }; guardarPref(n); return n }) }), [pref, avisar, avisarEnvio, salir])
  useEffect(() => prep ? undefined : adelanta(), [prep])
  const riel = useRiel<HTMLElement>(`${ruta} ${prep || d.consiente}`)
  if (!prep && d.consiente !== true) return <CtxMarco value={marco}><Consentimiento />{aviso && <Flota {...aviso} cerrar={() => ponAviso(null)} />}</CtxMarco>
  const yo = almacen.usuario.atletaId ?? '', lista = prep || d.expediente(yo), sin = d.noLeidos(), enMarcha = /^\/entreno\/./.test(ruta), pest = lista ? vistasDe(ruta, prep, suyo ? { pruebas: conPruebas(suyo), multi: esMulti(suyo) } : {}) : null, vistas = pest?.de === '/dieta' && !(lista && lista !== true && modoDe(lista.dieta?.contenido) === 'cerrada' && lista.dieta) ? null : pest
  return (
    <CtxMarco value={marco}>
      <div ref={caja} className="app" data-marcha={enMarcha ? '' : undefined} data-prep={prep || undefined} data-vistas={vistas ? '' : undefined} onScrollCapture={(e) => { const t = e.target as HTMLElement; if (t.matches('.cuerpo-hoja')) { const q = t.querySelector('.portada-texto'); e.currentTarget.toggleAttribute('data-baja', q && innerWidth < 900 && !t.querySelector('.cinta') ? q.getBoundingClientRect().top < 74 : t.scrollTop > 16) } }}>
        {!enMarcha && <Cabecera prep={prep} ruta={ruta} sin={sin} />}
        {vistas && <Vistas key={vistas.de} {...vistas} />}
        <Red ruta={ruta}>{!lista ? <Lamina titulo="Cargando"><h1>Trayendo tu ficha</h1><p className="suave">{d.conexion === 'sin-conexion' ? 'Necesitas conexión la primera vez.' : 'Un momento.'}</p></Lamina> : prep ? (
          <Suspense fallback={<Lamina titulo="Cargando"><span /></Lamina>}><Preparador /></Suspense>
        ) : (
          <Sujeto id={yo}>
            <Suspense fallback={<Abriendo />}><Switch>
              <Route path="/seguimiento/:que?">{(p) => <Seguimiento que={p.que} />}</Route>
              <Route path="/arena/:que?/:sub?">{(p) => <Suspense fallback={<Abriendo />}><Arena que={p.que} sub={p.sub} /></Suspense>}</Route>
              <Route path="/academia/:que?/:sub?">{(p) => <Suspense fallback={<Abriendo />}><Academia que={p.que} sub={p.sub} /></Suspense>}</Route>
              <Route path="/hoy"><Hoy /></Route>
              <Route path="/entreno"><Entreno /></Route>
              <Route path="/entreno/:id">{(p) => <EnCurso key={p.id} id={p.id} />}</Route>
              <Route path="/sesion/nueva"><Suspense fallback={<Abriendo />}><NuevaActividad /></Suspense></Route>
              <Route path="/sesion/:fecha/:clave">{(p) => <Suspense fallback={<Abriendo />}><SesionDeporte fecha={p.fecha} clave={decodeURIComponent(p.clave)} /></Suspense>}</Route>
              <Route path="/pruebas/:conv?/:prueba?">{(p) => <Suspense fallback={<Abriendo />}><Pruebas conv={p.conv && decodeURIComponent(p.conv)} prueba={p.prueba && decodeURIComponent(p.prueba)} /></Suspense>}</Route>
              <Route path="/rendimiento"><Suspense fallback={<Abriendo />}><Rendimiento /></Suspense></Route>
              <Route path="/carga"><Suspense fallback={<Abriendo />}><Carga /></Suspense></Route>
              <Route path="/cuestionario"><Cuestionario /></Route>
              <Route path="/dieta/:que?">{(p) => <Dieta key={location.search} que={p.que} />}</Route>
              <Route path="/cuerpo/:m?">{(p) => <Cuerpo m={p.m} />}</Route>
              {d.ampliado(yo) ? <Route path="/dia/:fecha?">{(p) => <MiDia fecha={p.fecha} />}</Route> : <Route path="/dia/:fecha?"><Redirect to="/permiso" replace /></Route>}
              {d.ampliado(yo) ? <Route path="/medidas/:que?">{(p) => <Medidas que={p.que} />}</Route> : <Route path="/medidas/:que?"><Redirect to="/permiso" replace /></Route>}
              <Route path="/tecnica/:que?">{(p) => <Suspense fallback={<Abriendo />}><Tecnica que={p.que} /></Suspense>}</Route>
              <Route path="/correccion/:id">{(p) => <Suspense fallback={<Abriendo />}><Tecnica que={'ver-' + p.id} /></Suspense>}</Route>
              <Route path="/cine/:id?">{(p) => p.id ? <Suspense fallback={<Abriendo />}><PaginaCine id={p.id} /></Suspense> : <Redirect to="/revision" replace />}</Route>
              <Route path="/dispositivos"><Suspense fallback={<Abriendo />}><Dispositivos /></Suspense></Route>
              <Route path="/permiso">{d.tecnica(yo) ? <Redirect to={new URLSearchParams(location.search).get('para') === 'tecnica' ? '/tecnica' : '/dia'} replace /> : <Consentimiento ampliar />}</Route>
              <Route path="/progreso/:que?">{(p) => <Progreso que={p.que} />}</Route>
              <Route path="/revision/:que?">{(p) => <Revision que={p.que} />}</Route>
              <Route path="/mensajes"><Chat atletaId={yo} con="Tu preparador" /></Route>
              <Route path="/ajustes"><Ajustes /></Route>
              <Route><Redirect to="/hoy" replace /></Route>
            </Switch></Suspense>
          </Sujeto>
        )}</Red>
        {!enMarcha && <nav className="nav" aria-label="Secciones" ref={riel}><i className="corre" aria-hidden="true" />{(prep ? PREP : ATLETA.filter(([r]) => !suyo || (r === '/dieta' ? conModulo(suyo.ficha, 'nutricion') || !!suyo.dieta : r === '/arena' ? conModulo(suyo.ficha, 'arena') : r === '/entreno' ? conModulo(suyo.ficha, 'gimnasio') || !!suyo.rutina : true))).map(([r, t, i]) => <Link key={r} href={r} aria-current={activa(ruta, r, prep) ? 'page' : undefined}><Icono n={i} />{t}{prep && r === '/equipo' && esperan > 0 && <b className="cuenta" aria-label={esperan === 1 ? 'Te espera una persona' : `Te esperan ${esperan} personas`}>{esperan}</b>}{prep && i === 'mensajes' && sin > 0 && <b className="cuenta" aria-label={`${sin} sin leer`}>{sin}</b>}</Link>)}</nav>}
        {premios.length > 0 && <Suspense fallback={null}><Gloria ps={premios} cerrar={() => celebrar([])} /></Suspense>}
        {aviso ? <Flota {...aviso} cerrar={() => ponAviso(null)} /> : nueva && !enMarcha && <Flota abajo t="Hay una versión nueva de SAYAGO." a={{ texto: 'Actualizar', hacer: nueva }} cerrar={() => ponNueva(null)} />}
      </div>
    </CtxMarco>
  )
}
const Flota = ({ t, a, cerrar, abajo }: { /** espera a que se pulse: se pone donde no tapa la cabecera */ abajo?: boolean; t: string; a?: { texto: string; hacer: () => void }; cerrar: () => void }) => createPortal(<div className={abajo ? 'aviso-flota abajo' : 'aviso-flota'} role="status"><span className="crece">{t}</span>{a && <button type="button" onClick={() => { a.hacer(); cerrar() }}>{a.texto}</button>}</div>, document.body) // en el cuerpo: también se lee y se pulsa con el estudio abierto

export const ESTADO = { local: ['', 'Demostración'], 'al-dia': ['', 'Al día'], enviando: ['espera', 'Enviando'], 'sin-conexion': ['espera', 'Sin conexión'], error: ['mal', 'Sin enviar'] } as const
function Cabecera({ prep, ruta, sin }: { prep: boolean; ruta: string; sin: number }) {
  const d = useDatos(), [clase, t0] = ESTADO[d.conexion], texto = d.nombre === BASE_PRACTICA ? 'Práctica' : t0, aqui = (r: string) => ruta === r ? 'page' as const : undefined
  return (
    <header className="cabecera-app">
      <Link href="/" className="marca" aria-label="SAYAGO, inicio"><Isotipo t={22} /><Palabra t={13} /></Link>
      <span className="estado" role="status" data-bien={d.conexion === 'al-dia' && !d.pendientes || undefined}><i className={'punto ' + clase} /><span className="texto">{texto}{d.pendientes > 0 && ` (${d.pendientes})`}</span></span>
      <Guia avisa={d.nombre !== BASE_PRACTICA && ruta === (prep ? '/equipo' : '/hoy') ? prep ? 'preparador' : 'atleta' : undefined} key={ruta} ruta={ruta} id={d.usuario.id} />
      {prep && ruta !== '/equipo' && <button type="button" className="icono busca-movil" aria-label="Buscar" onClick={() => dispatchEvent(new Event('sayago-buscar'))}><Trazo n="buscar" /></button>}
      {prep&&<Link href="/ajustes" className="icono" aria-label="Perfil y ajustes" aria-current={aqui('/ajustes')}><span className="sg-avatar">{d.usuario.nombre.slice(0,1).toUpperCase()}</span></Link>}
      {!prep && <><Link href="/mensajes" className="icono" aria-label={sin ? `Mensajes, ${sin} sin leer` : 'Mensajes'} aria-current={aqui('/mensajes')}><Icono n="mensajes" />{sin > 0 && <b className="cuenta">{sin}</b>}</Link><Link href="/ajustes" className="icono" aria-label="Perfil y ajustes" aria-current={aqui('/ajustes')}><span className="sg-avatar">{d.usuario.nombre.trim().slice(0,1).toUpperCase()||'S'}</span></Link></>}
    </header>
  )
}
