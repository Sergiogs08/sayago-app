import {useState} from 'react'
import {Link} from 'wouter'
import {useSujeto} from '../ui/contexto.tsx'
import {useDatos,nuevoId} from '../datos/almacen.ts'
import {hoy,sumar,num} from '../dominio/fechas.ts'
import {balance} from '../dominio/balance.ts'
import {comparar,simular} from '../dominio/inteligencia.ts'
import {finBloque,pautaDe} from '../dominio/bloque.ts'
export function Consultas(){
 const d=useDatos(),f=hoy(),[modo,elegir]=useState(0),[busca,filtrar]=useState('')
 const opciones=['Selecciona consulta','Dieta inferior al 80 %','Menos de 4 registros de dieta','Tres series sin subir repeticiones','Fin de bloque próximo o vencido','Molestias en el diario','Vídeos recibidos']
 return <details><summary>Consultar al equipo</summary>
 <label className="campo">Últimos 7 días salvo rendimiento (8 semanas)<select value={modo} onChange={e=>elegir(+e.target.value)}>{opciones.map((o,i)=><option key={o} value={i}>{o}</option>)}</select></label>
 <input className="entrada" aria-label="Filtrar resultados" placeholder="Nombre o ejercicio" value={busca} onChange={e=>filtrar(e.target.value)}/>
 {modo>0&&d.atletas.map(x=>{
 const q=balance(x,sumar(f,-6)),a=q.dieta,fin=x.rutina&&finBloque(x.rutina.contenido)
 let t=''
 if(modo===1&&a&&a.total>=4&&a.bien/a.total<.8)t=a.bien+' días completos de '+a.total+' registrados'
 if(modo===2&&(!a||a.total<4))t=(a?.total??0)+' registros'
 if(modo===3)t=comparar(x.sesiones,sumar(f,-55),f).filter(z=>z.plana).map(z=>d.ejercicios.get(z.id)?.nombre+' · '+z.reps.join(' → ')).join(', ')
 if(modo===4&&fin&&fin<=sumar(f,7))t='Fin '+fin+(x.siguiente?' · Siguiente aprobado':'')
 if(modo===5&&q.molestias)t=q.molestias+' días'
 if(modo===6){const n=d.charla(x.id).filter(m=>m.autorId!==d.usuario.id&&m.adjunto?.tipo==='video'&&!m.adjunto.borrado&&m.creado.slice(0,10)>=sumar(f,-6)).length;if(n)t=n+' vídeos'}
 return t&&(x.ficha.nombre+' '+t).toLowerCase().includes(busca.toLowerCase())?<Link key={x.id} className="fila-boton" href={'/equipo/'+x.id+(modo===6?'/mensajes':'')}>{x.ficha.nombre} · {t}</Link>:null
 })}
 </details>
}
export function Laboratorio(){
 const {x,d}=useSujeto(),f=hoy(),r=x.rutina?.contenido
 const [n,durar]=useState(2),[fin,elegir]=useState(f),[nota,editar]=useState(''),[estado,avisar]=useState('')
 const [planes,cambiar]=useState([['0','0','100'],['0','0','100']])
 const base=balance(x,sumar(f,-6)).series
 const textos=planes.map((p,i)=>(i?'B':'A')+' · '+(p.every(v=>v.trim())?simular(+p[0]!,+p[1]!,+p[2]!,base):''))
 const resumen=[1,0].map(i=>{
 const inicio=sumar(fin,1-(i+1)*n*7)
 const semanas=Array.from({length:n},(_,j)=>balance(x,sumar(inicio,j*7)))
 return inicio+' a '+sumar(inicio,n*7-1)+' · '+semanas.reduce((s,q)=>s+q.series,0)+' series · Medias semanales de peso en kg · '+semanas.map(q=>q.peso===null?'—':num(q.peso,2)).join(' / ')
 })
 async function guardar(){
 avisar('Guardando')
 try{const ok=await d.guardar('nota',nuevoId(),x.id,{texto:['Laboratorio · '+nota.trim(),...resumen,'Base de 7 días · '+base+' series',...textos].join('\n'),at:new Date().toISOString()})
 avisar(ok?'Guardado en notas privadas':'No se pudo guardar');if(ok)editar('')}catch{avisar('No se pudo guardar')}
 }
 return <details className="tarjeta pila"><summary>Laboratorio de decisiones</summary>
 {r?.bloque?.semanas.map((s,k)=>{
 const series=r.dias.flatMap(dia=>dia.items.flatMap(i=>pautaDe(i,k).series))
 return <p key={k}>Semana {k+1}{s.descarga?' · Descarga':''} · {series.length} series previstas · {series.filter(a=>a.amrap||a.rir<=1).length} con RIR mínimo 0–1 o AMRAP</p>})}
 <label className="campo">Semanas por bloque<select value={n} onChange={e=>durar(+e.target.value)}>{[1,2,3,4,6,8].map(i=><option key={i}>{i}</option>)}</select></label>
 <label className="campo">Fin del segundo bloque<input type="date" max={f} value={fin} onChange={e=>{if(e.target.value&&e.target.value<=f)elegir(e.target.value)}}/></label>
 {resumen.map(t=><p key={t}>{t}</p>)}
 <p>Simulación sobre {base} series registradas en los últimos 7 días. No predice el peso ni modifica planes.</p>
 {planes.map((p,i)=><div key={i} className="pila"><b>Opción {i?'B':'A'}</b>
 {['Cambio diario de kcal','Cambio diario de pasos','Volumen relativo (%)'].map((t,j)=><label className="campo" key={t}>{t}<input type="number" value={p[j]} onChange={e=>cambiar(planes.map((v,k)=>k===i?v.map((a,b)=>b===j?e.target.value:a):v))}/></label>)}
 <p>{textos[i]!.endsWith(' · ')?'Revisa los valores. Volumen entre 0 y 200 %.':textos[i]}</p></div>)}
 <label className="campo">Hipótesis, resultado y contexto<textarea disabled={estado==='Guardando'} maxLength={1000} value={nota} onChange={e=>editar(e.target.value)}/></label>
 <button className="boton" disabled={!nota.trim()||estado==='Guardando'||textos.some(t=>t.endsWith(' · '))} onClick={()=>void guardar()}>Guardar comparación privada</button><p role="status">{estado}</p></details>
}
