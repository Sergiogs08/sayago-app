import { useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { consentir, explicar } from '../datos/servidor.ts'
import { CONSENTIMIENTO } from '../dominio/consentimiento.ts'
import { EnlacePrivacidad, Quien, useResponsable } from './Privacidad.tsx'
import { useMarco } from './contexto.tsx'

export function Consentimiento() {
  const d = useDatos(), { salir } = useMarco(), [si, pon] = useState(false), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  const [r] = useResponsable(d.modo)
  if (d.consiente === null) return <main className="acceso"><div className="acceso-caja solo pila"><h1>Preparando tu cuenta</h1><p className="suave">{d.conexion === 'sin-conexion' ? 'Necesitas conexión la primera vez que entras.' : 'Trayendo tus datos.'}</p><button type="button" className="enlace" onClick={() => salir()}>Salir</button></div></main>
  const aceptar = async () => { ponO(true); ponE(''); try { await consentir(); await d.sincronizar() } catch (e) { ponE(explicar(e)) } ponO(false) }
  return (
    <main className="acceso"><div className="acceso-caja solo pila ancha">
      <header className="pila junta"><h1>Tu permiso para usar tus datos de salud</h1><p>{CONSENTIMIENTO.resumen}</p></header>
      <section className="tarjeta pila junta"><h3>Responsable de tus datos</h3>{r ? <Quien r={r} /> : <p className="suave">{r === null ? 'Tu preparador todavía no lo ha indicado, o no hay conexión. Hasta entonces no puedes dar tu permiso.' : 'Un momento.'}</p>}</section>
      <dl className="pila">{CONSENTIMIENTO.puntos.map(([t, x]) => <div key={t}><dt><h3>{t}</h3></dt><dd className="suave">{x}</dd></div>)}</dl>
      <p><EnlacePrivacidad r={r} /></p>
      <label className="marcar"><input type="checkbox" checked={si} onChange={(e) => pon(e.target.checked)} /><i /><span>{CONSENTIMIENTO.casilla}</span></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pila junta"><button type="button" className="boton principal lleno" disabled={!si || !r || ocupado} onClick={() => void aceptar()}>Aceptar y empezar</button><button type="button" className="boton lleno" onClick={() => salir()}>No acepto, salir</button></div>
    </div></main>
  )
}
