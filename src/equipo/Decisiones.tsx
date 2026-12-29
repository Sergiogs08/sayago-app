import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { hoy, sumar } from '../dominio/fechas.ts'
import { decisiones, redactar, type Decision } from '../dominio/decisiones.ts'

export function Decisiones({semana}:{semana:string}){
  const {x,d}=useSujeto()
  const [accion,elegir]=useState('Mantener'),[motivo,anotar]=useState('')
  const [fecha,programar]=useState(()=>sumar(hoy(),7))
  const [resultados,editar]=useState<Record<string,string>>({})
  const [ocupado,bloquear]=useState(false),[estado,avisar]=useState('')
  const planes=x.planes.filter(p=>p.estado==='activo').map(p=>p.tipo+' v'+p.version).join(', ')||'Sin plan activo'
  const todas=decisiones(x.notas)
  const visibles=todas.filter(q=>q.semana===semana||(!q.resultado&&q.semana<semana))
  async function guardar(id:string,dato:Decision,nueva:boolean){
    if(ocupado)return
    const texto=redactar(dato)
    if(!texto){avisar('Revisa la fecha y el motivo.');return}
    bloquear(true)
    try{
      if(!await d.guardar('nota',id,x.id,{texto,at:new Date().toISOString()})){
        avisar('No se guardó. Conserva el texto y vuelve a intentarlo.');return
      }
      if(nueva)anotar('')
      avisar('Nota privada guardada en este dispositivo.')
    }catch{avisar('Error al guardar. Vuelve a intentarlo.')}finally{bloquear(false)}
  }
  return <section className="tarjeta pila">
    <h2>Decisiones privadas</h2>
    <p className="suave chica">Solo para ti. Se registran en las notas de la ficha. No cambian el plan.</p>
    {visibles.map(q=><article key={q.id} className="pila junta">
      <b>{q.accion} · Semana del {q.semana}</b>
      <p>{q.motivo}</p><small>{q.planes} · Reevaluar el {q.fecha}</small>
      {q.resultado?<p>Resultado · {q.resultado}</p>:<details>
        <summary>{q.fecha<=hoy()?'Pendiente de reevaluar':'Anotar resultado'}</summary>
        <label className="campo"><span>Qué ocurrió</span><textarea rows={2} maxLength={900} disabled={ocupado} value={resultados[q.id]??''} onChange={e=>editar({...resultados,[q.id]:e.target.value})}/></label>
        <button type="button" className="boton" disabled={ocupado||!resultados[q.id]?.trim()}
          onClick={()=>void guardar(q.id,{...q,resultado:resultados[q.id]!},false)}>Cerrar seguimiento</button>
      </details>}
    </article>)}
    <details><summary>Registrar decisión de esta semana</summary>
      <label className="campo"><span>Decisión</span><select disabled={ocupado} value={accion} onChange={e=>elegir(e.target.value)}>
        {['Mantener','Ajustar entrenamiento','Ajustar nutrición','Solicitar datos','Revisar técnica'].map(a=><option key={a}>{a}</option>)}
      </select></label>
      <label className="campo"><span>Motivo y qué vas a comprobar</span><textarea rows={3} disabled={ocupado} maxLength={1000} value={motivo} onChange={e=>anotar(e.target.value)}/></label>
      <label className="campo"><span>Reevaluar el</span><input type="date" disabled={ocupado} min={hoy()} value={fecha} onChange={e=>programar(e.target.value)}/></label>
      <button type="button" className="boton lleno" disabled={ocupado||!motivo.trim()||fecha<hoy()}
        onClick={()=>void guardar('decision-v1-'+nuevoId(),{semana,fecha,accion,motivo,planes,resultado:''},true)}>Guardar decisión privada</button>
    </details>
    <span role="status">{estado}</span>
  </section>
}
