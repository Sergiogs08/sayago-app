import {Informe} from './Informe.tsx'
import {Tendencia} from './Tendencia.tsx'
import { useState } from 'react'
import { Link } from 'wouter'
import { useSujeto } from '../ui/contexto.tsx'
import { corta, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { balance } from '../dominio/balance.ts'

type Datos=ReturnType<typeof balance>
const valor=(n:number|null, unidad='',dec=1)=>n===null?'—':num(n,dec)+unidad
const filas:[string,(s:Datos)=>string][]=[
 ['Días con datos',s=>s.dias+'/7'],
 ['Peso medio',s=>valor(s.peso,' kg',2)],
 ['Pesajes',s=>String(s.pesajes)],
 ['Días de entreno',s=>s.entrenos+(s.previstos?' / '+s.previstos:'')],
 ['Series',s=>s.completas.length?String(s.series):'—'],
 ['RIR medio',s=>valor(s.rir)],
 ['Series con RIR',s=>s.series?s.conRir+'/'+s.series:'—'],
 ['Dieta cumplida',s=>s.dieta?s.dieta.bien+'/'+s.dieta.total:'—'],
 ['Dieta parcial',s=>s.dieta?String(s.dieta.parcial):'—'],
 ['Sueño',s=>valor(s.sueno,' h')],
 ['Pasos',s=>valor(s.pasos,'',0)],
 ['Cardio total',s=>valor(s.cardio,' kcal',0)],
 ['Agua',s=>valor(s.agua,' L')],
 ['Días con molestias',s=>s.dias?String(s.molestias):'—']
]
export function Balance({fecha}:{fecha?:string}){
 const {x,d,base}=useSujeto(), actual=lunes(hoy())
 const [inicio,elegir]=useState(fecha??actual)
 const [intervalo,comparar]=useState(1)
 const a=balance(x,inicio), b=balance(x,sumar(inicio,-7*intervalo))
 const previa=x.revisiones.find(r=>r.semana===b.lunes)
 const anterior=previa&&x.respuestas.get(previa.id)
 const pendiente=x.revisiones.find(r=>!x.respuestas.has(r.id))
 return <section className="tarjeta pila balance-coach">
   <h2>{fecha?'Balance de la revisión':'Balance semanal'}</h2>
   {!fecha&&pendiente&&<Link className="boton principal lleno" href={base+'/revision/'+pendiente.semana}>Responder · {corta(pendiente.semana)}</Link>}
   {!fecha&&<div className="fila entre"><button className="boton chico" onClick={()=>elegir(sumar(inicio,-7))}>Anterior</button><b>{corta(inicio)}</b><button className="boton chico" disabled={inicio>=actual} onClick={()=>elegir(sumar(inicio,7))}>Siguiente</button></div>}
   <label className="campo"><span>Comparar con</span><select value={intervalo} onChange={e=>comparar(Number(e.target.value))}>{[1,2,3,4,6,8].map(n=><option key={n} value={n}>{n===1?'Semana anterior':'Hace '+n+' semanas'}</option>)}</select></label>
   {inicio===actual&&<p className="suave chica">Semana en curso. Los totales aún pueden cambiar.</p>}
   <Tendencia inicio={inicio}/>
   <Informe inicio={inicio}/>
   <table aria-label="Comparativa semanal"><thead><tr><th>Semana del</th><th>{corta(b.lunes)}</th><th>{corta(a.lunes)}</th></tr></thead>
   <tbody>{filas.map(([t,f])=><tr key={t}><th scope="row">{t}</th><td>{f(b)}</td><td>{f(a)}</td></tr>)}</tbody></table>
   <p className="suave chica">Las medias usan solo registros disponibles. Dieta sobre días registrados. Series de sesiones finalizadas. El guion indica que falta información.</p>
   {anterior&&<details><summary>Tu respuesta del {corta(b.lunes)}</summary><p>{anterior.texto}</p></details>}
   {[a,b].map(s=><details key={s.lunes}><summary>Sesiones del {corta(s.lunes)} · {s.completas.length}</summary>
   {!s.completas.length&&<p>Sin sesiones finalizadas.</p>}
   {s.completas.map(q=><section className="pila junta" key={q.id}><h3>{corta(q.fecha)} · {q.nombre}</h3>{q.nota&&<p>{q.nota}</p>}
   {Object.values(q.series).filter(z=>!z.borrada).sort((u,v)=>u.at-v.at).map(z=><p key={z.id} className="chica">{d.ejercicios.get(z.ejercicioId)?.nombre??'Ejercicio'} · {num(z.kg,2)} kg × {z.reps}{z.extra?' + '+z.extra:''} · RIR {z.rir??'—'}</p>)}</section>)}</details>)}
   <div className="accesos-ficha">{[['rutina','Rutina'],['dieta','Dieta'],['seguimiento/medidas','Medidas y fotos'],['tareas','Tareas']].map(([k,t])=><Link className="boton" key={k} href={base+'/'+k}>{t}</Link>)}</div>
 </section>
}
