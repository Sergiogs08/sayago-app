import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Redirect, Route, Switch, useLocation } from 'wouter'
import { Almacen, fijarAlmacen, useDatos, type Modo } from '../datos/almacen.ts'
import { ATLETA_DEMO, PREPARADOR } from '../datos/demo-ids.ts'
import type { Usuario } from '../dominio/tipos.ts'
import type { Mundo } from '../mundo/mundo.ts'
import { CtxMarco, guardarPref, hay3D, leerPref, Sujeto, type Marco, type Preferencias } from './contexto.tsx'
import { Acceso } from './Acceso.tsx'
import { Hoy } from '../atleta/Hoy.tsx'
import { Entreno, EnCurso } from '../atleta/Entreno.tsx'

const ACCESO = 'sayago-acceso'
export type Acceso_ = { modo: Modo; usuario: Usuario }
const usuarioDemo = (rol: Usuario['rol']): Usuario => rol === 'preparador' ? { id: PREPARADOR, rol, nombre: 'Sergio Sayago', atletaId: null } : { id: ATLETA_DEMO, rol, nombre: 'Marcos Vidal', atletaId: ATLETA_DEMO }

export function App() {
  const [almacen, ponAlmacen] = useState<Almacen | null>(null), [listo, ponListo] = useState(false)
  const [, ir] = useLocation()
  const abrir = useCallback(async (a: Acceso_) => {
    const s = await Almacen.abrir(a.modo, a.usuario, a.modo === 'demo' ? (await import('../datos/demo.ts')).datosDemo : undefined)
    localStorage.setItem(ACCESO, JSON.stringify(a))
    fijarAlmacen(s); ponAlmacen(s)
  }, [])
  useEffect(() => { try { const a = JSON.parse(localStorage.getItem(ACCESO) ?? 'null') as Acceso_ | null; if (a) { abrir(a).catch(() => localStorage.removeItem(ACCESO)).finally(() => ponListo(true)); return } } catch { /* acceso dañado: se pide de nuevo */ } ponListo(true) }, [abrir])
  const salir = useCallback(async (vaciar = false) => {
    if (vaciar) await almacen?.vaciar(); else almacen?.cerrar()
    localStorage.removeItem(ACCESO); fijarAlmacen(null); ponAlmacen(null); ir('/', { replace: true })
  }, [almacen, ir])
  if (!listo) return null
  if (!almacen) return <Acceso demo={(rol) => { void abrir({ modo: 'demo', usuario: usuarioDemo(rol) }).then(() => ir('/', { replace: true })) }} entrar={(u) => { void abrir({ modo: 'servidor', usuario: u }).then(() => ir('/', { replace: true })) }} />
  return <Dentro key={almacen.usuario.id + almacen.modo} almacen={almacen} salir={salir} />
}

const RUTAS_ATLETA = [['/hoy', 'Hoy'], ['/entreno', 'Entreno'], ['/dieta', 'Dieta'], ['/cuerpo', 'Cuerpo'], ['/progreso', 'Progreso'], ['/revision', 'Revisión']] as const

function Dentro({ almacen, salir }: { almacen: Almacen; salir: (v?: boolean) => void }) {
  const [pref, ponP] = useState(leerPref), [mundo, ponMundo] = useState<Mundo | null>(null), [sin3d, ponSin] = useState(false)
  const [aviso, ponAviso] = useState<{ t: string; a?: { texto: string; hacer: () => void } } | null>(null)
  const caja = useRef<HTMLDivElement>(null), oyentes = useRef(new Map<string, (x: unknown) => void>()).current
  const [ruta, ir] = useLocation(), refRuta = useRef(ruta); refRuta.current = ruta
  const activo = pref.tres !== 'no' && !sin3d
  const avisar = useCallback<Marco['avisar']>((t, a) => ponAviso({ t, a }), [])
  useEffect(() => { if (!aviso) return; const h = setTimeout(() => ponAviso(null), aviso.a ? 9000 : 4500); return () => clearTimeout(h) }, [aviso])
  useEffect(() => { almacen.avisar = (t) => avisar(t); almacen.alCaducar = () => avisar('Tu acceso ha caducado. Lo pendiente sigue guardado aquí.', { texto: 'Entrar', hacer: () => salir() }) }, [almacen, avisar, salir])

  // El 3D se descarga después de pintar la interfaz: la app se puede usar desde el primer momento
  useEffect(() => {
    if (!activo) return
    let m: Mundo | null = null, vivo = true
    if (!hay3D()) { ponSin(true); return }
    const rutas = almacen.usuario.rol === 'atleta' ? RUTAS_ATLETA.map((r) => r[0] as string) : []
    const h = setTimeout(() => {
      import('../mundo/mundo.ts').then(({ Mundo }) => {
        if (!vivo || !caja.current) return
        m = new Mundo(caja.current)
        m.alAccion = (a, x) => oyentes.get(a)?.(x)
        m.alSalir = (d) => { const i = rutas.findIndex((r) => refRuta.current === r), s = rutas[i + d]; if (i >= 0 && s) ir(s) }
        m.alLento = () => avisar('El 3D va justo en este dispositivo.', { texto: 'Usar sin 3D', hacer: () => poner({ tres: 'no' }) })
        m.alListo = () => caja.current?.classList.remove('apagado')
        ponMundo(m)
      }).catch(() => ponSin(true))
    }, 30)
    return () => { vivo = false; clearTimeout(h); m?.destruir(); ponMundo(null) }
  }, [activo, almacen]) // eslint-disable-line
  const reducido = pref.movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => { if (mundo) mundo.movimiento = !reducido }, [mundo, reducido])
  // Al escribir, la escena se queda quieta
  useEffect(() => { if (!mundo) return; const f = (e: FocusEvent) => { mundo.quieto = e.type === 'focusin' && /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) }; addEventListener('focusin', f); addEventListener('focusout', f); return () => { removeEventListener('focusin', f); removeEventListener('focusout', f) } }, [mundo])
  const poner = (p: Partial<Preferencias>) => ponP((v) => { const n = { ...v, ...p }; guardarPref(n); return n })
  const marco = useMemo<Marco>(() => ({ mundo, pref, ponerPref: poner, avisar, salir, oyentes }), [mundo, pref, avisar, salir, oyentes])
  return (
    <CtxMarco value={marco}>
      <div className={`app${activo ? '' : ' sin3d'}${reducido ? ' quieto' : ''}`}>
        <div ref={caja} className="mundo apagado" />
        <Marco_ />
        <Sujeto id={almacen.usuario.atletaId ?? ATLETA_DEMO}>
          <Switch>
            <Route path="/hoy"><Hoy /></Route>
            <Route path="/entreno"><Entreno /></Route>
            <Route path="/entreno/:id">{(p) => <EnCurso key={p.id} id={p.id} />}</Route>
            <Route><Redirect to="/hoy" replace /></Route>
          </Switch>
        </Sujeto>
        {aviso && <div className="aviso-flota" role="status"><span className="crece">{aviso.t}</span>{aviso.a && <button type="button" onClick={() => { aviso.a!.hacer(); ponAviso(null) }}>{aviso.a.texto}</button>}</div>}
      </div>
    </CtxMarco>
  )
}

const ESTADO = { local: ['', 'Demostración'], 'al-dia': ['', 'Al día'], enviando: ['espera', 'Enviando'], 'sin-conexion': ['espera', 'Sin conexión'], error: ['mal', 'Sin enviar'] } as const
function Marco_() {
  const d = useDatos(), [ruta] = useLocation(), [clase, texto] = ESTADO[d.conexion]
  return (
    <div className="marco">
      <Link href="/hoy" className="marca" aria-label="SAYAGO, inicio">SAYAGO</Link>
      <div className="esquina mono"><Link href="/ajustes"><i className={'punto ' + clase} />{texto}{d.pendientes > 0 && ` (${d.pendientes})`}</Link></div>
      <nav className="nav" aria-label="Secciones">{RUTAS_ATLETA.map(([r, t]) => <Link key={r} href={r} aria-current={ruta.startsWith(r) ? 'page' : undefined}>{t}</Link>)}</nav>
    </div>
  )
}
