import { useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { consentir, explicar } from '../datos/servidor.ts'
import { CONSENTIMIENTO } from '../dominio/consentimiento.ts'
import { useMarco } from './contexto.tsx'

export function Consentimiento() {
  const d = useDatos(), { salir } = useMarco(), [si, pon] = useState(false), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  if (d.consiente === null) return <main className="acceso"><div className="acceso-caja solo pila"><h1>Preparando tu cuenta</h1><p className="suave">{d.conexion === 'sin-conexion' ? 'Necesitas conexión la primera vez que entras.' : 'Trayendo tus datos.'}</p><button type="button" className="enlace" onClick={() => salir()}>Salir</button></div></main>
  const aceptar = async () => { ponO(true); ponE(''); try { await consentir(); await d.sincronizar() } catch (e) { ponE(explicar(e)) } ponO(false) }
  return (
    <main className="acceso"><div className="acceso-caja solo pila ancha">
      <header className="pila junta"><h1>Tu permiso para usar tus datos de salud</h1><p>{CONSENTIMIENTO.resumen}</p></header>
      <dl className="pila">{CONSENTIMIENTO.puntos.map(([t, x]) => <div key={t}><dt><h3>{t}</h3></dt><dd className="suave">{x}</dd></div>)}</dl>
      <label className="marcar"><input type="checkbox" checked={si} onChange={(e) => pon(e.target.checked)} /><i /><span>{CONSENTIMIENTO.casilla}</span></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pila junta"><button type="button" className="boton principal lleno" disabled={!si || ocupado} onClick={() => void aceptar()}>Aceptar y empezar</button><button type="button" className="boton lleno" onClick={() => salir()}>No acepto, salir</button></div>
    </div></main>
  )
}
