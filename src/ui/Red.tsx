import { anotarFallo } from '../datos/fallos.ts'
import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; /** toda la app, no solo una pantalla */ total?: boolean; /** al cambiar, se vuelve a intentar */ ruta?: string }
/** Si una pantalla falla, se queda en esa pantalla: el resto de la app sigue y lo guardado no se toca. */
export class Red extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidUpdate(p: Props) { if (p.ruta !== this.props.ruta && this.state.error) this.setState({ error: null }) }
  componentDidCatch(e: Error, i: ErrorInfo) { console.error('Pantalla caída', e, i.componentStack); anotarFallo(e) }
  render() {
    const e = this.state.error; if (!e) return this.props.children
    // Tras publicar una versión, una pestaña vieja puede pedir trozos que ya no existen: se arregla recargando
    const vieja = /dynamically imported module|Importing a module script failed|preload CSS/i.test(e.message)
    return (
      <main className={'hoja' + (this.props.total ? ' caida' : '')} aria-label="Algo ha fallado"><div className="cuerpo-hoja"><div className="entra pila ancha" role="alert">
        <header><h1>{vieja ? 'Hay una versión nueva' : 'Esta pantalla ha fallado'}</h1><p className="suave">{vieja ? 'Vuelve a cargar SAYAGO para seguir.' : 'Lo que ya habías guardado sigue en tu dispositivo y no se ha perdido nada.'}</p></header>
        <button type="button" className="boton principal lleno" onClick={() => vieja || this.props.total ? void Promise.resolve((window as { sayagoRepara?: () => Promise<void> }).sayagoRepara?.()).catch(() => {}).then(() => location.reload()) : this.setState({ error: null })}>{vieja || this.props.total ? 'Volver a cargar' : 'Probar otra vez'}</button>
        <button type="button" className="boton lleno" onClick={() => location.assign('/')}>Ir al inicio</button>
        {!vieja && <p className="suave chica">Si se repite, manda una captura a tu preparador con este detalle: {e.message.slice(0, 160)}</p>}
      </div></div></main>
    )
  }
}
