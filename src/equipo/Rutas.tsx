import { PreparaRelevos } from './Renovar.tsx'
import {Planificar} from './Planificar.tsx'
import { Intervenciones } from './Intervenciones.tsx'
import {Negocio} from './Negocio.tsx'
import { Nutricion } from './Nutricion.tsx'
import { lazy, Suspense } from 'react'
import { Redirect, Route, Switch } from 'wouter'
import { Lamina } from '../ui/piezas.tsx'
import { Ajustes } from '../ui/Ajustes.tsx'
import { Atleta } from './Atleta.tsx'
import { Biblioteca } from './Biblioteca.tsx'
import { Centro } from './Centro.tsx'
import { useDatos } from '../datos/almacen.ts'
import { Equipo } from './Equipo.tsx'
import { Mensajes } from './Mensajes.tsx'
import Oficio from '../estudio/Oficio.tsx'
import { Reglas } from './Reglas.tsx'
import { Revisar } from './Revisar.tsx'
import { Jornada, Pulso, Uno, VolverAJornada } from './Jornada.tsx'
import { Buscador, Siguiente } from './Turno.tsx'
import { Atajos } from './Atajos.tsx'

const Academia = lazy(() => import('../academia/Academia.tsx').then((m) => ({ default: m.Academia })))
/** Sin clientes todavía no hay nada que organizar: se empieza por invitar */
const Inicio = () => useDatos().atletas.length ? <Centro /> : <Equipo />
/** Todo lo del preparador, en su propio trozo: el cliente no se lo descarga */
export default function Rutas() {
  return (
    <><Switch>
      <Route path="/equipo"><Inicio /></Route>
      <Route path="/planificar"><Planificar /></Route><Route path="/planificar/intervenciones"><Intervenciones /></Route><Route path="/planificar/reglas"><Reglas /></Route><Route path="/negocio"><Negocio/></Route>
      <Route path="/equipo/:id/decidir">{(p: { id: string }) => <Uno key={p.id} id={decodeURIComponent(p.id)} />}</Route>
      <Route path="/clientes"><Equipo /></Route>
      <Route path="/equipo/revisar"><Revisar /></Route>
      <Route path="/equipo/jornada"><Jornada /></Route>
      <Route path="/equipo/nutricion"><Nutricion /></Route>
      <Route path="/equipo/:id/:que?/:sub?/:mas?">{(p: { id?: string; que?: string; sub?: string; mas?: string }) => { const de = (q?: string) => { try { return q && decodeURIComponent(q) } catch { return q } }; return <Atleta key={p.id} id={p.id!} que={p.que} sub={de(p.sub)} mas={de(p.mas)} /> }}</Route>
      <Route path="/estudio"><Oficio /></Route>
      <Route path="/mensajes/:id?">{(p: { id?: string }) => <Mensajes id={p.id} />}</Route>
      <Route path="/biblioteca"><Biblioteca /></Route>
      <Route path="/academia/:que?/:sub?">{(p: { que?: string; sub?: string }) => <Suspense fallback={<Lamina titulo="Academy"><p className="suave" role="status">Abriendo</p></Lamina>}><Academia que={p.que} sub={p.sub} /></Suspense>}</Route>
      <Route path="/ajustes"><Ajustes /></Route>
      <Route><Redirect to="/equipo" replace /></Route>
    </Switch><Siguiente /><Pulso /><PreparaRelevos /><VolverAJornada /><Buscador /><Atajos /></>
  )
}
