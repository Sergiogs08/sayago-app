import { Dictado, RespuestaLocal } from './Dictado.tsx'
import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { cargaDe, entrenada, evolucion, type Expediente } from '../dominio/analisis.ts'
import { finBloque } from '../dominio/bloque.ts'
import { destino, interpretar, norm, reparto, sinMejora, temas, type Tema } from '../dominio/consultasRadar.ts'
import { caso, mensajeDe } from '../dominio/decidir.ts'
import { hoy, sumar } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import { useCola } from './colas.ts'
import './asistente.css'

const ejemplos=['¿Quién necesita una decisión hoy?', 'Prepara las revisiones del sábado', '¿A quién escribo?', '¿Qué bloques terminan este mes?', '¿Quién lleva dos semanas sin progresar?', 'Siguiente bloque', 'Adaptar a 4 días', 'Vídeos', 'Pagos', 'Primer plan', 'Resumen']
const nombre=(x:Expediente)=>x.ficha.nombre
export function Asistente(){
  const [abierto,abrir]=useState(false)
  return <section className="as-radar"><button type="button" className="boton" aria-expanded={abierto} onClick={()=>abrir(!abierto)}>{abierto?'Cerrar asistente':'Preguntar al asistente'}</button>
    {abierto && <Consulta/>}</section>
}

function Consulta(){
  const d=useDatos(), {todo}=useCola(), ref=hoy()
  const [texto,escribir]=useState(''),[q,buscar]=useState(''),[id,elegir]=useState(''),[limite,ampliar]=useState(6)
  if(d.usuario.rol!=='preparador')return null
  const permisos=new Set(d.clientes.filter(c=>c.consiente).map(c=>c.id))
  const equipo=d.atletas.filter(x=>d.modo==='demo'||permisos.has(x.id)).slice().sort((a,b)=>nombre(a).localeCompare(nombre(b),'es'))
  const t=' '+norm(q)+' '
  const coincide=(n:string)=>n.length>=3&&t.includes(' '+n+' ')
  const exactos=equipo.filter(x=>coincide(norm(nombre(x))))
  const nombres=exactos.length?exactos:equipo.filter(x=>coincide(norm(nombre(x)).split(' ')[0]))
  const tema:Tema=q?interpretar(q):'turno'
  const personal=['dias','bloque','ficha'].includes(tema)
  const ambiguo=!id&&(nombres.length>1||(personal&&!nombres.length))
  const personas=id?equipo.filter(x=>x.id===id):ambiguo?[]:nombres.length?nombres:equipo
  const consultar=(s:string)=>{escribir(s);buscar(s);ampliar(6)}
  const filas=personas.flatMap(x=>{
    const ps=todo.filter(p=>p.atletaId===x.id).sort((a,b)=>b.urgencia-a.urgencia)
    const r=x.rutina, fin=r?.hasta||(r&&finBloque(r.contenido)), pausa=enPausa(x,ref)
    const raiz='/equipo/'+encodeURIComponent(x.id)
    let detalle='',ir=raiz+'/decidir',prioridad=ps[0]?.urgencia??0
    if(tema==='desconocido')return []
    if(tema==='fin'){
      if(!fin||fin.slice(0,7)!==ref.slice(0,7))return []
      detalle='Fin del bloque · '+fin+(x.siguiente?' · Ya hay relevo':' · Sin relevo aprobado')
      ir=raiz+'/rutina'
    }else if(tema==='progreso'){
      if(!r||pausa)return []
      const ss=x.sesiones.filter(s=>s.planId===r.id&&entrenada(s)&&s.fecha>=sumar(ref,-13)&&s.fecha<=ref&&!s.traida)
      const marcas:string[]=[]
      for(const codigo of new Set(r.contenido.dias.flatMap(a=>a.items.filter(i=>!i.tecnico).map(i=>i.ejercicioId)))){
        const e=d.ejercicios.get(codigo)
        if(!e)continue
        const p=sinMejora(evolucion(ss,codigo,cargaDe(x,e)),sumar(ref,-13),sumar(ref,-6),ref)
        if(p)marcas.push(e.nombre+' · '+p.antes.toFixed(1)+' → '+p.ahora.toFixed(1))
      }
      if(!marcas.length)return []
      detalle=marcas.join(' / ')
    }else if(personal){
      detalle=[x.ficha.fase,x.ficha.objetivo,r?.contenido.nombre,fin&&'Fin '+fin].filter(Boolean).join(' · ')
      if(tema!=='ficha')ir=raiz+'/rutina'
    }else{
      const p=ps.find(a=>tema==='turno'?a.urgencia>=50:tema==='hablar'?['mensajes','duda','atencion','sin-registrar','vuelta'].includes(a.clase):tema==='tecnica'?['tecnica','video','reevaluar','sin-grabar'].includes(a.clase):tema==='pagos'?['cobro','renovar'].includes(a.clase):tema==='alta'?['sin-plan','cuestionario'].includes(a.clase):a.clase==='revision')
      if(!p)return []
      detalle=[p.que,p.detalle].filter(Boolean).join(' · ')
      prioridad=p.urgencia
      if(tema!=='revision')ir=p.ir
    }
    return [{x,detalle,ir,prioridad}]
  }).sort((a,b)=>b.prioridad-a.prioridad)
  return <div className="as-caja">
    <form onSubmit={e=>{e.preventDefault();consultar(texto.trim())}}>
      <label>Consultar Radar<input className="entrada" value={texto} maxLength={160} autoComplete="off" placeholder="¿A quién tengo que escribir hoy?" onChange={e=>escribir(e.target.value)}/></label>
      <label>Cliente<select className="entrada" value={id} onChange={e=>{elegir(e.target.value);ampliar(6)}}><option value="">Todo el equipo</option>{equipo.map(x=><option key={x.id} value={x.id}>{nombre(x)}</option>)}</select></label>
      <button className="boton principal">Consultar</button>
    </form><Dictado poner={s=>escribir(s.slice(0,160))}/>
    <div className="as-ideas">{ejemplos.map(s=><button key={s} type="button" className="boton" onClick={()=>consultar(s)}>{s}</button>)}</div>
    <p className="suave chica">Consultas locales. El selector de cliente tiene prioridad. Nada se publica ni se envía desde aquí.</p>
    <h3 role="status">{temas[tema]}{!ambiguo&&tema!=='desconocido'?' · '+filas.length:''}</h3>
    {tema==='progreso'&&<p>Mejor fuerza estimada por ejercicio en cada tramo de 7 días. Mismo plan y al menos 3 fechas fiables entre ambos tramos. Revisa esfuerzo, técnica y descargas antes de decidir.</p>}
    {tema==='revision'&&<p>Revisiones ya recibidas y pendientes de respuesta. <Link className="enlace" href="/equipo/revisar">Revisar seguidas en Radar</Link></p>}
    {ambiguo?<p>Selecciona un cliente arriba para concretar la consulta.</p>:tema==='desconocido'?<p>Prueba una de las preguntas sugeridas.</p>:!filas.length?<p>Sin coincidencias con los datos disponibles. Puede faltar información.</p>:null}
    {filas.slice(0,limite).map(({x,detalle,ir})=><article key={x.id+tema+q}><h3>{nombre(x)}</h3><p>{detalle}</p>
      <Detalle x={x} tema={tema} n={destino(q)}/>
      <Link className="enlace" href={ir}>Abrir en {ir.endsWith('/decidir')?'Decidir':ir.endsWith('/rutina')?'Rutina':'Radar'} ↗</Link>
    </article>)}
    {filas.length>limite&&<button className="boton" onClick={()=>ampliar(limite+6)}>Ver más</button>}
  </div>
}

function Detalle({x,tema,n}:{x:Expediente;tema:Tema;n:number}){
  const [ver,abrir]=useState(['dias','bloque','ficha'].includes(tema))
  if(tema==='pagos')return null
  return <><button type="button" className="enlace" aria-expanded={ver} onClick={()=>abrir(!ver)}>{ver?'Ocultar análisis':'Ver análisis y propuesta'}</button>
    {ver&&<Informe x={x} tema={tema} n={n}/>}</>
}

function Informe({x,tema,n}:{x:Expediente;tema:Tema;n:number}){
  const d=useDatos(),rev=x.revisiones.find(r=>!x.respuestas.has(r.id)),ref=hoy()
  const mensajes=d.charla(x.id).filter(m=>m.autorId!==d.usuario.id&&!m.leido)
  const c=caso(x,d.ejercicios,d.alimentos,ref,{rev,mensajes,reglas:d.reglas})
  const o=c.opciones.find(a=>a.id===(tema==='bloque'?'bloque':c.elegida)&&!a.fuera)
  const r=x.rutina?.contenido
  const bloqueado=!!(enPausa(x,ref)||c.freno.length||c.pide.length)
  const grupos=tema==='dias'&&r&&!bloqueado&&!r.otras?.length?reparto(r.dias,n):null
  return <div className="as-info">
    <p>{c.conclusion}</p>
    {c.anterior&&<p>Desde la última decisión · {c.anterior.medido}</p>}
    {c.confianza.falta.length>0&&<p>Faltan datos · {c.confianza.falta.join(' · ')}</p>}
    {bloqueado?<strong>Revisión manual · {[...c.freno.map(f=>f.que),...c.pide,enPausa(x,ref)&&'Pausa activa'].filter(Boolean).join(' · ')}</strong>
    :tema==='dias'?grupos?<><strong>Simulación de {n} días · series base</strong>{grupos.map((g,i)=><p key={i}>Día {i+1} · {g.map(a=>(d.ejercicios.get(a.ejercicioId)?.nombre??'Ejercicio')+' × '+a.series).join(', ')}</p>)}<p>Comprueba descansos, prioridades, tiempo disponible y pautas semanales en Rutina. El calendario sigue igual.</p></>:<p>Indica otra frecuencia entre 1 y 7 días. Las variantes y los planes multideporte requieren ajuste manual.</p>
    :tema==='bloque'&&x.siguiente?<p>Ya tiene un bloque aprobado para después.</p>
    :o?<><strong>{o.titulo}</strong><p>{o.porque.join(' ')}</p><p>{o.datos.join(' · ')}</p>
      {o.planes.map((p,i)=><p key={i}>{p.cambios.join(' · ')}</p>)}
      <p>Confianza · {o.confianza.nivel}. {o.confianza.por} {o.limites.join(' ')}</p>
      <p>{o.espera} Revisar en {o.dias} días.</p>
      {tema!=='bloque'&&<RespuestaLocal key={x.id+tema+ref+o.id+(rev?.id??"")} texto={mensajeDe(x,c,[o],d.ejercicios,{rev,reglas:d.reglas})}/>}
    </>:<p>Sin propuesta disponible. Revisa la ficha antes de preparar cambios.</p>}
  </div>
}
