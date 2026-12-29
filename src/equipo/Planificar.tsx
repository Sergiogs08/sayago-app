import {useState} from 'react'
import {Link} from 'wouter'
import {useDatos} from '../datos/almacen.ts'
import {useSujeto} from '../ui/contexto.tsx'
import {Lamina} from '../ui/piezas.tsx'
import {iso,corta,hoy,diasEntre} from '../dominio/fechas.ts'
import {prefijo} from '../dominio/cuotas.ts'
export function Planificar(){
 const d=useDatos(),[id,elegir]=useState(''),x=d.atletas.find(q=>q.id===id)
 const xs=x?[x]:d.atletas
 const videos=xs.flatMap(q=>d.charla(q.id).filter(m=>m.autorId!==d.usuario.id&&m.adjunto?.tipo==='video'&&!m.adjunto.borrado).map(m=>({m,q}))).sort((a,b)=>b.m.creado.localeCompare(a.m.creado))
 const [estadoVideo,filtrarVideos]=useState('Todos')
 const [errorVideo,error]=useState('')
 const [,refrescar]=useState(0)
 const claveVideo=(cliente:string,mensaje:string)=>'sayago:video:'+d.usuario.id+':'+cliente+':'+mensaje
 function estado(clave:string){
   try{
     const dato=localStorage.getItem(clave)
     return dato==='Corregido'||dato==='Solicitada otra serie'?dato:'Por revisar'
   }catch{return 'Sin acceso'}
 }
 function cambiar(clave:string,valor:string){
   try{
     if(valor==='Por revisar')localStorage.removeItem(clave)
     else localStorage.setItem(clave,valor)
     error('')
     refrescar(n=>n+1)
   }catch{error('No se pudo guardar el estado en este dispositivo.')}
 }
 const bandeja=videos.map(({q,m})=>{
   const clave=claveVideo(q.id,m.id)
   return {q,m,clave,valor:estado(clave)}
 })
 const visibles=bandeja.filter(v=>estadoVideo==='Todos'||v.valor===estadoVideo)
 const objetivos=xs.flatMap(q=>q.objetivos.flatMap(o=>o.estado==='abierto'&&o.para?[{q,o,fecha:o.para,n:diasEntre(hoy(),o.para)}]:[])).sort((a,b)=>a.n-b.n)
 const altas=xs.filter(q=>!q.rutina&&!q.dieta)
 const borradores=xs.flatMap(q=>q.planes.filter(p=>p.estado==='borrador').map(p=>({p,q})))
 return <Lamina titulo="Planificar"><div className="pila ancha">
 <header><h1>Planificar</h1><p className="suave">Elige a quién vas a preparar o retoma un borrador.</p></header>
 <label className="campo"><span>Cliente</span><select value={id} onChange={e=>elegir(e.target.value)}><option value="">Todo el equipo</option>{d.atletas.map(q=><option key={q.id} value={q.id}>{q.ficha.nombre}</option>)}</select></label>
 {x&&<section className="tarjeta pila"><h2>{x.ficha.nombre}</h2><p>{x.ficha.objetivo||x.ficha.fase}</p>
 <div className="accesos-ficha">{[['rutina','Entrenamiento'],['dieta','Nutrición'],['tareas','Tareas'],['revision','Revisiones'],['progreso','Progreso'],['ficha','Datos']].map(([k,t])=><Link className="boton" href={'/equipo/'+id+'/'+k} key={k}>{t}</Link>)}</div></section>}
 <div className="fila envuelve"><Link className="boton crece" href="/biblioteca">Biblioteca</Link><Link className="boton crece" href="/equipo/nutricion">Dieta del equipo</Link></div>
 <details className="radar-mas tarjeta"><summary>Objetivos con fecha · {objetivos.length}</summary>
 <p className="suave chica">En Tareas puedes fijar un objetivo con fecha para una competición o el cierre de una fase.</p>
 <ul className="lista">{objetivos.map(({q,o,fecha,n})=><li key={o.id}><Link className="fila-boton" href={'/equipo/'+q.id+'/tareas'}><span><b>{q.ficha.nombre}</b> · {o.titulo}<br/>{fecha} · {n<0?'Fecha superada':n===0?'Hoy':Math.floor(n/7)+' sem. y '+n%7+' días'}</span></Link></li>)}</ul></details>
 <details className="radar-mas tarjeta"><summary>Sin plan activo · {altas.length}</summary><ul className="lista">{altas.map(q=><li key={q.id}><Link className="fila-boton" href={'/equipo/'+q.id}><span>{q.ficha.nombre}<br/>{q.inicial?.enviada?'Revisar cuestionario':'Cuestionario pendiente'}</span></Link></li>)}</ul></details>
 <section><h2>Borradores · {borradores.length}</h2>
 {!borradores.length&&<p>No hay planes a medio editar.</p>}
 <ul className="lista">{borradores.map(({p,q})=><li key={p.id}><Link className="fila-boton" href={'/equipo/'+q.id+'/'+p.tipo}><span><b>{q.ficha.nombre}</b><br/>{p.tipo} · {p.contenido.nombre}</span></Link></li>)}</ul></section>
 <details className="radar-mas tarjeta"><summary>Correcciones de vídeo · {bandeja.filter(v=>v.valor==='Por revisar').length} por revisar</summary>
 <p className="suave chica">Los estados se guardan solo en este navegador. Cambiarlos no envía mensajes. Abre el vídeo para responder desde el chat.</p>
 {errorVideo&&<p role="alert">{errorVideo}</p>}
 <label className="campo"><span>Mostrar vídeos</span>
 <select value={estadoVideo} onChange={e=>filtrarVideos(e.target.value)}>
 {['Todos','Por revisar','Solicitada otra serie','Corregido'].map(t=><option key={t} value={t}>{t} · {t==='Todos'?bandeja.length:bandeja.filter(v=>v.valor===t).length}</option>)}
 </select></label>
 {!visibles.length&&<p role="status">No hay vídeos en esta selección.</p>}
 <ul className="lista">{visibles.map(({q,m,clave,valor})=><li key={m.id} className="pila">
 <Link className="fila-boton" href={'/equipo/'+q.id+'/mensajes/'+encodeURIComponent(m.id)}><span><b>{q.ficha.nombre}</b><br/>{m.adjunto?.titulo||'Vídeo'} · {corta(iso(new Date(m.creado)))}</span></Link>
 {valor==='Sin acceso'?<p role="alert">Almacenamiento local bloqueado.</p>:<label className="campo"><span>Estado de la corrección</span>
 <select value={valor} onChange={e=>cambiar(clave,e.target.value)}>
 {['Por revisar','Solicitada otra serie','Corregido'].map(t=><option key={t}>{t}</option>)}
 </select></label>}</li>)}</ul></details>
 </div></Lamina>
}
export function Historia(){
 const {x,base}=useSujeto(),[todo,mostrar]=useState(false)
 const eventos=[
 ...x.planes.filter(p=>p.aprobado).map(p=>({f:p.aprobado!,t:p.contenido.nombre,d:p.motivo,url:'revision/cambios'})),
 ...x.revisiones.map(r=>({f:r.enviada,t:'Revisión',d:r.comentario,url:'revision/'+r.semana})),
 ...x.revisiones.flatMap(r=>{const a=x.respuestas.get(r.id);return a?[{f:a.at,t:'Tu respuesta',d:a.texto,url:'revision/'+r.semana}]:[]}),
 ...x.medidas.map(m=>({f:m.fecha,t:'Control de medidas',d:m.nota,url:'seguimiento/medidas'})),
 ...x.notas.filter(n=>!n.id.startsWith(prefijo)).map(n=>({f:n.at,t:'Nota privada',d:n.texto,url:''}))
 ].sort((a,b)=>b.f.localeCompare(a.f))
 return <details className="radar-mas tarjeta"><summary>Historial de decisiones · {eventos.length}</summary>
 <ol className="lista">{eventos.slice(0,todo?undefined:6).map((e,i)=><li key={i} style={{padding:'12px 0',overflowWrap:'anywhere'}}><small>{e.f.slice(0,10)}</small><br/>{e.url?<Link className="enlace" href={base+'/'+e.url}>{e.t}</Link>:<b>{e.t}</b>}<p>{e.d}</p></li>)}</ol>
 {eventos.length>6&&<button className="boton" onClick={()=>mostrar(!todo)}>{todo?'Ver recientes':'Ver todo'}</button>}</details>
}
