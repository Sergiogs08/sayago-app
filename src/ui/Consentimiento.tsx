import { useState } from 'react'
import { Sala } from '../escena/Sala.tsx'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { consentir, explicar } from '../datos/servidor.ts'
import { CONSENTIMIENTO } from '../dominio/consentimiento.ts'
import { EnlacePrivacidad, Quien, useResponsable } from './Privacidad.tsx'
import { useMarco } from './contexto.tsx'
import { Lamina } from './piezas.tsx'

/** `ampliar`: ya es cliente y tiene un permiso anterior; puede leer el nuevo y aceptarlo o seguir como estaba */
export function Consentimiento({ ampliar }: { ampliar?: boolean }) {
  const d = useDatos(), { salir } = useMarco(), [si, pon] = useState(false), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  const [r] = useResponsable(d.modo)
  if (d.consiente === null) return <main className="acceso"><div className="acceso-caja solo pila"><h1>Preparando tu cuenta</h1><p className="suave">{d.conexion === 'sin-conexion' ? 'Necesitas conexión la primera vez que entras.' : 'Trayendo tus datos.'}</p><button type="button" className="enlace" onClick={() => salir()}>Salir</button></div></main>
  const aceptar = async () => { ponO(true); ponE(''); try { await consentir(); await d.sincronizar() } catch (e) { ponE(explicar(e)) } ponO(false) }
  const texto = <>
    <p>{CONSENTIMIENTO.resumen}</p>
    <section className="tarjeta pila junta"><h3>Responsable de tus datos</h3>{r ? <Quien r={r} /> : <p className="suave">{r === null ? 'Tu preparador todavía no lo ha indicado, o no hay conexión. Hasta entonces no puedes dar tu permiso.' : 'Un momento.'}</p>}</section>
    <dl className="pila">{CONSENTIMIENTO.puntos.map(([t, x]) => <div key={t}><dt><h3>{t}</h3></dt><dd className="suave">{x}</dd></div>)}</dl>
    <p><EnlacePrivacidad r={r} /></p>
    <label className="marcar"><input type="checkbox" checked={si} onChange={(e) => pon(e.target.checked)} /><i /><span>{CONSENTIMIENTO.casilla}</span></label>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="pila junta"><button type="button" className="boton principal lleno" disabled={!si || !r || ocupado} onClick={() => void aceptar()}>{ampliar ? 'Aceptar y activar' : 'Aceptar y empezar'}</button>{ampliar ? <Link href="/hoy" className="boton lleno">Ahora no</Link> : <button type="button" className="boton lleno" onClick={() => salir()}>No acepto, salir</button>}</div>
  </>
  if (ampliar) return <Lamina titulo="Permiso ampliado"><div className="pila ancha"><header>{d.ampliado(d.usuario.atletaId ?? '') ? <><h1 className="medio">Activa las correcciones en vídeo</h1><p className="suave">Se añade guardar los vídeos de técnica que grabes, para que tu preparador los corrija y veas cómo avanzas. Si no lo aceptas, todo lo demás sigue igual.</p></> : <><h1 className="medio">Activa tu seguimiento</h1><p className="suave">Se añaden el agua, el sueño, cómo te encuentras, las medidas, las fotos de control y los vídeos de técnica. Si no lo aceptas, todo lo demás sigue igual.</p></>}</header>{texto}</div></Lamina>
  return (
    <main className="acceso"><section className="bienvenida paso"><Sala /><header><p className="pista">Hola, {d.usuario.nombre.split(' ')[0]}</p><h1 className="medio">Tu permiso para usar tus datos de salud</h1></header></section><div className="acceso-caja pila ancha">{texto}</div></main>
  )
}
