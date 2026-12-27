import { useMemo, useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { hoy, num, sumar } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { respuesta } from './respuesta.ts'

const campos=['Series/sem','Días/sem','Carga registrada (kg)','RIR','Descanso pautado (s)','Sueño (h)','Peso (kg)','Dieta cumplida (%)']
const prefijo='ADN · '
export function Respuesta({id}:{id:string}){
 const {d,x,soyPreparador}=useSujeto()
 const [n,semanas]=useState(4), [fin,fecha]=useState(hoy()), [idea,escribe]=useState(''), [estado,avisa]=useState('')
 const corte=sumar(fin,1-7*n)
 const {a,b,pares}=useMemo(()=>respuesta(x,id,corte,n),[x,id,corte,n])
 const e=d.ejercicios.get(id)
 if(!soyPreparador||!e)return null
 const etiqueta=prefijo+e.nombre+' · '
 const historial=x.notas.filter(q=>q.texto.startsWith(etiqueta))
 return <details className="tarjeta"><summary>ADN de respuesta · {e.nombre}</summary>
 <div className="pila">
 <p>Compara las semanas anteriores y posteriores al cambio del {corte}.</p>
 <div className="fila envuelve"><label className="campo">Semanas por bloque<select className="entrada" value={n} onChange={ev=>semanas(Number(ev.target.value))}>{[2,3,4,6,8].map(v=><option key={v}>{v}</option>)}</select></label>
 <label className="campo">Último día<input className="entrada" type="date" value={fin} max={hoy()} onChange={ev=>{const f=ev.target.value;if(f&&f<=hoy())fecha(f)}}/></label></div>
 <p className="chica">A · {a.desde} — {a.hasta} ({a.fechas} días entrenados)<br/>B · {b.desde} — {b.hasta} ({b.fechas} días entrenados)</p>
 <table className="num"><thead><tr><th scope="col">Media</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
 <tbody>{campos.map((c,i)=><tr key={c}><th scope="row" style={{textAlign:'left'}}>{c}</th>{[a,b].map(t=><td key={t.desde} style={{textAlign:'center'}}>{t.datos[i]==null?'—':num(t.datos[i]!,1)}</td>)}</tr>)}</tbody></table>
 <p className="suave chica">Solo sesiones cerradas con fecha conocida. Hábitos y peso requieren tres registros por semana de media. Dieta indica días declarados completos entre los informados.</p>
 {a.pausa||b.pausa?<p>Hay una pausa en el periodo. Evita comparar estos bloques.</p>:e.equipo==='peso corporal'||!pares.length?<p>Sin referencia comparable. Se necesitan tres días por bloque con la misma carga externa y RIR en la primera serie. Se excluye el peso corporal.</p>:pares.map(p=><p key={p.clave}><b>{p.clave}</b> · {num(p.antes,1)} → {num(p.ahora,1)} reps de media en la primera serie ({p.n} y {p.k} días).</p>)}
 <p>Una diferencia no demuestra la causa. Contrasta técnica, orden de ejercicios y otros cambios simultáneos.</p>
 <form className="pila junta" onSubmit={async ev=>{ev.preventDefault();if(!idea.trim()||estado==='Guardando…')return
 avisa('Guardando…')
 try{const ok=await d.guardar('nota',nuevoId(),x.id,{texto:etiqueta+a.desde+' / '+corte+' / '+fin+' · '+idea.trim(),at:new Date().toISOString()})
 if(ok)escribe('')
 avisa(ok?'Guardado en notas privadas.':'No se pudo guardar.')}catch{avisa('No se pudo guardar.')}}}>
 <label className="campo">Intervención, hipótesis o resultado<textarea className="entrada" maxLength={1500} placeholder="Qué cambiaste, qué esperas observar y cuándo revisarlo" value={idea} onChange={ev=>escribe(ev.target.value)}/></label>
 <button className="boton" disabled={!idea.trim()||estado==='Guardando…'}>Guardar nota privada</button><span role="status">{estado}</span></form>
 {historial.map(q=><p key={q.id}><b>{q.at.slice(0,10)}</b> · {q.texto.slice(etiqueta.length)}</p>)}
 </div></details>
}
