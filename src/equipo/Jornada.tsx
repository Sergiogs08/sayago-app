import {Consultas} from './Laboratorio.tsx'
import { decisiones } from '../dominio/decisiones.ts'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { cola } from '../dominio/jornada.ts'
import { cuotas, resumen } from './cuotas.ts'

export function Jornada(){
  const d=useDatos(), lista=cola(d.atletas), primera=lista[0]
  const hoyISO=hoy(), cuentas=cuotas(d.atletas)
  const citas=d.atletas.flatMap(x=>decisiones(x.notas).filter(q=>!q.resultado).map(q=>({
    ...q,nombre:x.ficha.nombre,enlace:'/equipo/'+x.id+'/revision'+(x.revisiones.some(r=>r.semana===q.semana)?'/'+q.semana:'')
  }))).sort((a,b)=>a.fecha.localeCompare(b.fecha))
  const deuda=resumen(cuentas,hoyISO.slice(0,7),hoyISO).vencido
  const pendientes=d.atletas.filter(x=>x.planes.some(p=>p.estado==='borrador'))
  return <section className="tarjeta pila" aria-label="Organizar jornada">
    <div className="fila entre envuelve"><h2>Revisiones · {lista.length}</h2>
      <span className="suave chica">{lista.filter(q=>q.aviso).length} con anotaciones de molestias</span></div>
    {primera ? <>
      <Link className="boton principal lleno" href={primera.enlace}>Revisar · {primera.nombre}</Link>
      <details><summary>Ver cola completa</summary>
        <p className="suave chica">Primero las que incluyen texto en molestias. Dentro de cada grupo, las más antiguas.</p>
        <ul className="lista">{lista.map(q=><li key={q.enlace}><Link className="fila-boton" href={q.enlace}>
          <span><b>{q.nombre}</b> · Semana del {corta(q.semana)}<br/>
          <span className="suave chica">{q.aviso?'Revisar molestias · ':''}Enviada el {corta(q.fecha.slice(0,10))}</span></span>
        </Link></li>)}</ul>
      </details>
    </>:<p role="status">No hay revisiones por responder.</p>}
    <Consultas/>{!!citas.length&&<details><summary>Reevaluaciones · {citas.filter(q=>q.fecha<=hoyISO).length} pendientes hoy o anteriores · {citas.length} abiertas</summary>
      <ul className="lista">{citas.map(q=><li key={q.id}><Link className="fila-boton" href={q.enlace}>
        <span><b>{q.nombre}</b> · {q.accion}<br/>{q.fecha<hoyISO?'Atrasada · ':q.fecha===hoyISO?'Hoy · ':''}{q.fecha}</span>
      </Link></li>)}</ul>
    </details>}
    <div className="fila envuelve">
      <Link className="boton crece" href="/planificar">Clientes con borradores · {pendientes.length}</Link>
      <Link className="boton crece" href="/negocio">{deuda?'Negocio · Hay vencidos':'Negocio'}</Link>
    </div>
  </section>
}
