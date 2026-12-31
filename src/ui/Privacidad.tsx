import { useEffect, useState } from 'react'
import { useDatos, type Almacen } from '../datos/almacen.ts'
import { llamar } from '../datos/servidor.ts'
import { PRIVACIDAD, type Responsable } from '../dominio/consentimiento.ts'
import { Dialogo } from './piezas.tsx'

const DEMO: Responsable = { nombre: 'Preparador de ejemplo', correo: 'contacto@ejemplo.es', domicilio: null }
/** undefined: cargando. null: el preparador no lo ha rellenado o no hay conexión. */
export function useResponsable(modo: Almacen['modo'] | null): [Responsable | null | undefined, (r: Responsable) => void] {
  const [r, pon] = useState<Responsable | null | undefined>(modo === 'demo' ? DEMO : modo ? undefined : null)
  useEffect(() => { if (modo !== 'servidor') return; let v = true; llamar<Responsable | null>('ver_responsable').then((x) => { if (v) pon(x) }, () => { if (v) pon(null) }); return () => { v = false } }, [modo])
  return [r, pon]
}
export const Quien = ({ r }: { r: Responsable }) => <address className="responsable"><b>{r.nombre}</b><br /><a className="en-linea" href={`mailto:${r.correo}`}>{r.correo}</a>{r.domicilio && <><br />{r.domicilio}</>}</address>
export const Politica = ({ r }: { r: Responsable | null | undefined }) => <dl className="pila politica">
  <div><dt><h3>Responsable de tus datos</h3></dt><dd>{r ? <Quien r={r} /> : <span className="suave">El preparador que te ha invitado. Su nombre y su correo aparecen al abrir la invitación y dentro de la app.</span>}</dd></div>
  {PRIVACIDAD.map(([t, x]) => <div key={t}><dt><h3>{t}</h3></dt><dd className="suave">{x}</dd></div>)}
  <div><dt><h3>Cómo usas la app</h3></dt><dd className="suave">Se guarda si la abres instalada o en el navegador, si es iPhone, Android u ordenador, qué versión llevas, cuándo entraste y cuándo se envió lo último. Tu preparador lo ve para saber si algo te falla. No se guarda tu ubicación, ni el modelo de tu móvil, ni tu dirección de internet.</dd></div>
  <div><dt><h3>Escáner de productos</h3></dt><dd className="suave">Es opcional. La imagen de la cámara se lee en tu móvil y no se guarda ni se envía. Si el producto no está en la app, se pregunta por su número de código de barras a Open Food Facts, una asociación francesa sin ánimo de lucro; no recibe tu nombre ni lo que comes, aunque sí la dirección IP, como cualquier web.</dd></div>
</dl>
/** Enlace a la política. Se abre encima para no perder lo que se estuviera rellenando; también tiene dirección propia. */
export function EnlacePrivacidad({ r, clase = 'en-linea' }: { r: Responsable | null | undefined; clase?: string }) {
  const [abierta, pon] = useState(false)
  return <><a href="/privacidad" className={clase} onClick={(e) => { e.preventDefault(); pon(true) }}>Política de privacidad</a>{abierta && <Dialogo titulo="Política de privacidad" cerrar={() => pon(false)}><Politica r={r} /></Dialogo>}</>
}
/** Dirección pública, sin necesidad de entrar */
export function PaginaPrivacidad() { return <main className="acceso"><div className="acceso-caja solo pila ancha"><h1>Política de privacidad</h1><Politica r={null} /><a href="/" className="boton lleno">Ir a SAYAGO</a></div></main> }

/** Ajustes del preparador: sin esto no se puede invitar a nadie */
export function FormResponsable({ r, listo }: { r: Responsable | null | undefined; listo: (r: Responsable) => void }) {
  const d = useDatos(), [f, pon] = useState<{ nombre: string; correo: string; domicilio: string }>({ nombre: r?.nombre ?? '', correo: r?.correo ?? '', domicilio: r?.domicilio ?? '' }), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  if (d.modo === 'demo') return <p className="suave">En la demostración no se rellenan datos personales.</p>
  return <form className="pila" onSubmit={(e) => { e.preventDefault(); if (ocupado) return; ponO(true); ponE(''); llamar<Responsable>('fijar_responsable', { nombre: f.nombre, correo: f.correo, domicilio: f.domicilio }).then(listo).catch((x: { message?: string }) => ponE(/fetch|network/i.test(x.message ?? '') ? 'No hay conexión con el servidor.' : x.message ?? 'No se ha podido guardar.')).finally(() => ponO(false)) }}>
    <label className="campo"><span>Nombre y apellidos, o razón social</span><input value={f.nombre} onChange={(e) => pon({ ...f, nombre: e.target.value })} maxLength={120} required autoComplete="name" /></label>
    <label className="campo"><span>Correo de contacto</span><input type="email" value={f.correo} onChange={(e) => pon({ ...f, correo: e.target.value })} maxLength={200} required autoComplete="email" /></label>
    <label className="campo"><span>Dirección postal, si quieres que aparezca</span><input value={f.domicilio} onChange={(e) => pon({ ...f, domicilio: e.target.value })} maxLength={200} autoComplete="street-address" /></label>
    {error && <p className="error" role="alert">{error}</p>}<button className="boton principal lleno" disabled={ocupado || !f.nombre.trim() || !f.correo.trim()}>Guardar responsable</button></form>
}
