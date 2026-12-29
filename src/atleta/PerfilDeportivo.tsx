import {useState} from 'react'
import {useSujeto} from '../ui/contexto.tsx'
import {balance} from '../dominio/balance.ts'
import {comparar,tecnica} from '../dominio/inteligencia.ts'
import {hoy,sumar,corta,num} from '../dominio/fechas.ts'
import {IDS_MUSCULO,MUSCULOS} from '../dominio/tipos.ts'
import {Comparador} from '../ui/Fotos.tsx'
export function PerfilDeportivo(){
 const [ab,abrir]=useState(false)
 return <details className="tarjeta" onToggle={e=>abrir(e.currentTarget.open)}><summary>Perfil deportivo y técnica</summary>{ab&&<Datos/>}</details>
}
function Datos(){
 const {x,d}=useSujeto(),f=hoy()
 const semanas=[0,1,2,3].map(i=>balance(x,sumar(f,-6-i*7)))
 const series=semanas[0]!.completas.flatMap(s=>Object.values(s.series).filter(a=>!a.borrada&&a.reps>0).map(a=>({a,e:d.ejercicios.get(a.ejercicioId),fecha:s.fecha})))
 const ejercicios=comparar(x.sesiones,sumar(f,-55),f)
 return <div className="pila">
 <h2>Cuatro semanas</h2>
 {semanas.map(q=><p key={q.lunes}>Desde {corta(q.lunes)} · {q.series} series · RIR {q.rir===null?'—':num(q.rir)} ({q.conRir} registros) · {q.peso===null?'Sin pesajes':num(q.peso,2)+' kg de media'} · {q.sueno===null?'Sin sueño registrado':num(q.sueno)+' h de sueño'}</p>)}
 <h2>Trabajo muscular · 7 días</h2>
 {IDS_MUSCULO.map(m=>{
 const a=series.filter(t=>t.e?.primarios.includes(m)),b=series.filter(t=>t.e?.secundarios.includes(m)&&!t.e.primarios.includes(m))
 return a.length+b.length?<p key={m}>{MUSCULOS[m].nombre} · {a.length} directas en {new Set(a.map(t=>t.fecha)).size} días · {b.length} indirectas</p>:null})}
 <h2>Primera serie · 8 semanas</h2>
 <small>Igual carga y RIR registrado. Comprueba máquina y técnica.</small>
 {!ejercicios.length&&<p>No hay primeras series comparables.</p>}
 {ejercicios.map(q=><p key={q.id}>{d.ejercicios.get(q.id)?.nombre} · {q.kg} kg · RIR {q.rir} · {q.reps.join(' → ')} reps</p>)}
 <details><summary>Cámara · 7 días</summary><p>Estimaciones según el ángulo de grabación.</p>{series.map(({a,e,fecha})=>tecnica(a.cam)?<p key={a.id}>{fecha} · {e?.nombre} · {tecnica(a.cam)}</p>:null)}</details>
 <details><summary>Historia corporal</summary>{x.medidas.map(m=><p key={m.id}>{m.fecha} · {Object.keys(m.fotos).length} fotos · {balance(x,sumar(m.fecha,-6)).series} series en los 7 días previos incluido el control</p>)}{!!x.medidas.length&&<Comparador x={x}/>}</details>
 </div>
}
