import type {Rutina,DiaRutina} from '../dominio/tipos.ts'
import {pautaDe,semanasDe} from '../dominio/bloque.ts'
import {useSujeto} from '../ui/contexto.tsx'
import {control,reordenar} from './controlPlan.ts'
import {corta,num} from '../dominio/fechas.ts'
export function Tabla({r,dia,k,abrir,pon}:{r:Rutina;dia:DiaRutina;k:number;abrir:(id:string,w:number)=>void;pon:(items:DiaRutina['items'])=>void}){
 const {d,x}=useSujeto(),avisos=control(r),semanas=Array.from({length:semanasDe(r)},(_,j)=>j)
 const activos=dia.items.filter(i=>pautaDe(i,k).series.length)
 const minutos=Math.round(activos.reduce((s,i)=>{const n=pautaDe(i,k).series.length;return s+n*40+(n-1)*i.descanso+90},0)/60)
 return <details className="tarjeta radar-mas"><summary>Tabla del bloque · {dia.nombre}{avisos.length?' · Revisar '+avisos.length:''}</summary>
 <p className="suave chica">Semana {k+1} · {minutos} min estimados con 40 s por serie, descansos pautados y 90 s por ejercicio para preparar material. Sin calentamiento.</p>
 {avisos.length>0&&<ul>{avisos.map((s,i)=><li key={i}>{s}</li>)}</ul>}
 <p>Selecciona una celda para editar solo esa semana. Arrastra una fila o usa el selector de posición.</p>
 <div style={{overflowX:'auto'}} tabIndex={0} role="region" aria-label="Programación semanal"><table className="sg-tabla"><thead><tr><th>Ejercicio</th>{semanas.map(w=><th key={w}>S{w+1}{r.bloque?.semanas[w]?.descarga?' · Descarga':''}</th>)}</tr></thead>
 <tbody>{dia.items.map((i,j)=>{
 const nombre=d.ejercicios.get(i.ejercicioId)?.nombre??'Ejercicio'
 const previa=x.sesiones.findLast(s=>s.fin&&Object.values(s.series).some(a=>!a.borrada&&a.ejercicioId===i.ejercicioId))
 return <tr key={i.id} draggable onDragStart={e=>e.dataTransfer.setData('application/x-sayago',i.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const n=dia.items.findIndex(q=>q.id===e.dataTransfer.getData('application/x-sayago'));if(n>=0)pon(reordenar(dia.items,n,j))}}>
 <th scope="row">{nombre}<select aria-label={'Posición de '+nombre} value={j} onChange={e=>pon(reordenar(dia.items,j,+e.target.value))}>{dia.items.map((q,n)=><option key={q.id} value={n}>{n+1}</option>)}</select>
 {previa&&<details><summary>Última · {corta(previa.fecha)}</summary>{Object.values(previa.series).filter(a=>!a.borrada&&a.ejercicioId===i.ejercicioId).map(a=><p key={a.id}>{num(a.kg,2)} × {a.reps} · RIR {a.rir??'—'}</p>)}</details>}</th>
 {semanas.map(w=>{const p=pautaDe(i,w);return <td key={w}><button type="button" aria-pressed={w===k} onClick={()=>abrir(i.id,w)}>{p.series.length?p.series.map((s,n)=><span key={n}>{s.amrap?'AMRAP':s.repMin+'–'+s.repMax+' · RIR '+s.rir+(s.rirMax!==undefined?'–'+s.rirMax:'')}</span>):'Sin series'}{p.tecnica?.tipo}</button></td>})}
 </tr>})}</tbody></table></div></details>
}
