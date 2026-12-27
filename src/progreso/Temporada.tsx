import { useState } from 'react'
import { Link } from 'wouter'
import { hoy, sumar, corta } from '../dominio/fechas.ts'
import { semanaBloque } from '../dominio/bloque.ts'
import { useSujeto } from '../ui/contexto.tsx'
import type { Cerrada } from './calculo.ts'
import { rival, temporada } from './arena.ts'
export function Temporada({ss}:{ss:Cerrada[]}){
 const {x,base,soyPreparador}=useSujeto(),r=x.rutina?.contenido,f=hoy(),b=r&&semanaBloque(r,f)
 const [codigo,pon]=useState(''), [acepta,aceptar]=useState(false)
 const t=acepta?temporada(x,ss,f):null
 const otro=t?rival(codigo,t.fin):null
 return <section className="tarjeta pila">
 <header><span className="suave chica">SAYAGO ARENA · CARRERA</span><h2>{r?.nombre??'Trayectoria'}</h2></header>
 {b&&r?.bloque&&<><p>{b.antes?'Próxima temporada':b.despues?'Temporada cerrada':'Semana '+(b.k+1)+' de '+b.n} · {b.nombre||(b.descarga?'Descarga':'Entrenamiento')}</p>
 <div style={{display:'flex',gap:4}}>{r.bloque.semanas.map((q,k)=>{
 const inicio=sumar(r.bloque!.inicio,k*7)
 const dias=new Set(ss.filter(s=>s.plan===x.rutina?.id&&s.fecha>=inicio&&s.fecha<sumar(inicio,7)&&s.completa).map(s=>s.dia)).size
 return <span key={k} aria-label={'Semana '+(k+1)+', '+dias+' días completados'} style={{flex:1,borderRadius:6,height:12,background:dias?'#c2974a':'#8885',outline:k===b.k&&!b.antes&&!b.despues?'2px solid currentColor':'none'}} title={q.nombre}/>}
 )}</div><small>Oro indica semanas con algún día completado. El borde marca la semana actual.</small></>}
 {x.objetivos.filter(o=>o.estado!=='cerrado').map(o=><p key={o.id}>{o.estado==='logrado'?'✓ Logrado':'Meta'} · {o.titulo}{o.para?' · '+corta(o.para):''}</p>)}
 <div className="fila envuelve"><Link className="boton" href={base+'/progreso'}>Récords</Link><Link className="boton" href={base+'/progreso/historial'}>Historial</Link></div>
 {!soyPreparador&&<details><summary>Reto privado de constancia</summary>
 <div className="pila junta"><p>Compara las cuatro últimas semanas cerradas con las cuatro anteriores. Hasta 80 puntos por cumplir tu rutina y 20 por mantener o mejorar tu adherencia. Una sesión repetida no suma.</p>
 <p>Intercambia el código solo con quien elijas. Incluye fecha y puntos, sin nombres ni marcas. Comparación de confianza, sin verificación externa.</p>
 <button className="boton" onClick={()=>{aceptar(!acepta);pon('')}}>{acepta?'Salir del reto':'Participar'}</button>
 {acepta&&(t?<><label className="campo">Tu código<input readOnly className="entrada" value={t.codigo} onFocus={e=>e.target.select()}/></label>
 <label className="campo">Código de tu rival<input className="entrada" maxLength={24} value={codigo} onChange={e=>pon(e.target.value)}/></label>
 <p role="status">{codigo&&(otro===null?'Comprueba el código y la semana.':otro===t.puntos?'Empate · '+otro+' puntos':otro>t.puntos?'1. Rival '+otro+' · 2. Tú '+t.puntos:'1. Tú '+t.puntos+' · 2. Rival '+otro)}</p></>:<p>Faltan semanas con rutina. Cada bloque requiere tres semanas evaluables, sin pausas ni cambios de plan a mitad de semana.</p>)}</div></details>}
 </section>
}
