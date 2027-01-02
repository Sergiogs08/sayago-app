import { lazy,Suspense,useState } from 'react'
import { useSujeto } from '../ui/contexto.tsx'
import { Comparador } from '../ui/Fotos.tsx'
import { NotaVoz } from './Dictado.tsx'
import { hoy,sumar } from '../dominio/fechas.ts'
import { adherencia,adherenciaDieta,cargaDe,entrenada,evolucion,ritmoPeso,senalesFatiga,volumenHecho } from '../dominio/analisis.ts'
import { escenario,tendencia } from '../dominio/dna.ts'
import { decisiones } from '../dominio/decisiones.ts'
import { enPausa } from '../dominio/pausas.ts'
import { reparto } from '../dominio/consultasRadar.ts'
import { rutinaSemana,semanaBloque } from '../dominio/bloque.ts'
import { IDS_MUSCULO,MUSCULOS } from '../dominio/tipos.ts'
const Video=lazy(()=>import('./VideoDNA.tsx'))
const pestañas=['Evolución','Memoria','Simular','Fotos','Vídeo','Informe']
export default function DNA({freno}:{freno:boolean}){
  const {x,d}=useSujeto(),[i,ir]=useState(0)
  if(d.usuario.rol!=='preparador'||(d.modo!=='demo'&&!d.clientes.some(c=>c.id===x.id&&c.consiente)))return null
  return <section className="pila" style={{padding:14,borderRadius:18,border:'1px solid #639df566',background:'#4389ff09',minWidth:0,overflowWrap:'anywhere'}}>
    <h2>SAYAGO DNA</h2>
    <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{pestañas.map((t,k)=><button type="button" className={'boton '+(i===k?'principal':'')} key={t} aria-pressed={i===k} onClick={()=>ir(k)}>{t}</button>)}</div>
    {i===0?<Historia/>:i===1?<Memoria/>:i===2?<Simular freno={freno}/>:i===3?<><p>Necesitas dos controles con la misma vista. Alinea la segunda foto y arrastra el separador.</p><Comparador x={x}/></>:i===4?<Suspense fallback="Abriendo vídeo…"><Video/></Suspense>:<Informe/>}
    <NotaVoz/>
  </section>
}

function Historia(){
  const {x,d}=useSujeto(),f=sumar(hoy(),-1),corte=sumar(f,-27),ini=sumar(f,-55)
  const ss=x.sesiones.filter(s=>entrenada(s)&&!s.traida&&s.fecha>=ini&&s.fecha<=f)
  const tramos=[ss.filter(s=>s.fecha<corte),ss.filter(s=>s.fecha>=corte)]
  const vs=tramos.map(a=>volumenHecho(a,d.ejercicios)),fat=senalesFatiga(x,d.ejercicios,hoy())
  const ids=new Set(ss.flatMap(s=>Object.values(s.series).filter(a=>!a.borrada&&!a.tec).map(a=>a.ejercicioId)))
  const cambios=[...ids].flatMap(id=>{
    const e=d.ejercicios.get(id)
    if(!e)return []
    const t=tendencia(evolucion(ss,id,cargaDe(x,e)),corte)
    return t?[{...t,id,nombre:e.nombre}]:[]
  })
  return <>
    <h3>Dos periodos de 28 días</h3>
    <p>{ini} a {sumar(corte,-1)} → {corte} a {f}. Sesiones registradas y completas, sin importaciones.</p>
    {tramos.map((a,i)=>{
      const fin=i?hoy():corte,ad=adherencia(x,fin,28),dt=adherenciaDieta(x,fin,28)
      return <div key={i}><b>{i?'Actual':'Anterior'} · {a.length} sesiones</b>
        <p>Plan {ad?.previstas?ad.pct+' %':'sin referencia'} · Dieta {dt?dt.pct+' % en '+dt.dias+' días':'sin datos suficientes'}</p></div>
    })}
    {fat.map((t,k)=><p key={k} className="ojo-con">{t}</p>)}
    <h3>Fuerza estimada</h3>
    <p className="suave chica">Media de la mejor estimación diaria por ejercicio. Mínimo dos días válidos por periodo. El cambio puede reflejar técnica, esfuerzo o registros incompletos.</p>
    {!cambios.length&&<p>Aún faltan sesiones comparables.</p>}
    {cambios.map(t=><div key={t.id}><b>{t.nombre} · {t.pct>0?'+':''}{t.pct.toFixed(1)} %</b><p>{t.antes} → {t.ahora} días · {Math.min(t.antes,t.ahora)<4?'muestra pequeña':'cuatro o más días por periodo'}</p></div>)}
    <details><summary>Series efectivas y frecuencia por músculo</summary>
      <p>Series ponderadas y días con trabajo efectivo en cada periodo. Un guion indica que faltan sesiones.</p>
      {IDS_MUSCULO.filter(m=>vs.some(v=>v[m])).map(m=><p key={m}>{MUSCULOS[m].nombre} · {tramos.map((a,i)=>a.length?vs[i][m]+' series / '+new Set(a.filter(s=>volumenHecho([s],d.ejercicios)[m]>0).map(s=>s.fecha)).size+' días':'—').join(' → ')}</p>)}
    </details>
  </>
}

function Memoria(){
  const {x}=useSujeto(),f=x.inicial?.enviada?x.inicial:null,ds=decisiones(x.notas).reverse()
  return <>
    <h3>Lo que debes recordar</h3>
    <p>{[x.ficha.limitaciones,f?.lesiones,f?.material,f?.gusta&&'Prefiere '+f.gusta,f?.evita&&'Evita '+f.evita,f?.alergias&&'Alergias · '+f.alergias,f?.noCome&&'No come '+f.noCome].filter(Boolean).join(' · ')||'Sin preferencias registradas.'}</p>
    <p>Decisiones y resultados que anotaste. Revisa si las condiciones siguen siendo comparables.</p>
    {!ds.length&&<p>Aún no hay decisiones registradas.</p>}
    {ds.map(a=><details key={a.id}><summary>{a.semana} · {a.accion}</summary><p>{a.motivo}</p><p>{a.resultado||'Por evaluar · '+a.fecha}</p></details>)}
  </>
}

function Simular({freno}:{freno:boolean}){
  const {x,d}=useSujeto(),f=hoy(),p=ritmoPeso(x,f),r=x.rutina?.contenido
  const [n,pon]=useState(4),[dias,elegir]=useState(r?.dias.length||3),[id,cambiar]=useState(''),[equipo,filtrar]=useState('')
  if(freno||enPausa(x,f))return <p>Revisa primero las alertas, pausas o datos pendientes en la ficha.</p>
  const semana=r?rutinaSemana(r,semanaBloque(r,f)?.k??0):null
  const grupos=semana&&!semana.otras?.length?reparto(semana.dias,dias):null
  const ids=[...new Set(semana?.dias.flatMap(q=>q.items.filter(t=>!t.tecnico).map(t=>t.ejercicioId))??[])]
  const elegido=ids.includes(id)?d.ejercicios.get(id):undefined
  const opciones=elegido?[...d.ejercicios.values()].filter(e=>!ids.includes(e.id)&&e.primarios.some(m=>elegido.primarios.includes(m))):[]
  const ficha=x.inicial?.enviada?x.inicial:null
  return <>
    <h3>Escenarios de peso</h3>
    {p?<><label>Horizonte · {n} semanas<input className="entrada" type="range" min="1" max="8" value={n} onChange={e=>pon(+e.target.value)}/></label>
      <p>Media reciente {p.ahora.toFixed(1)} kg. Si el ritmo semanal fuese constante, sin estimar cambios de composición corporal…</p>
      {[p.pct,...x.ficha.ritmo].map((v,i)=><p key={i}>{['Observado','Objetivo inferior','Objetivo superior'][i]} · {v.toFixed(2)} % → {escenario(p.ahora,v,n)?.toFixed(1)??'fuera de rango'} {Math.abs(v)<=2?'kg':''}</p>)}
      <small>Simulación matemática limitada al ±2 % semanal. No es una pauta.</small></>:<p>Faltan pesajes suficientes en semanas distintas.</p>}
    {semana&&<><h3>Redistribuir la semana</h3>
      <p>Vista previa. Comprueba descansos, material, preferencias y limitaciones antes de editar el plan.</p>
      <label>Días disponibles<select className="entrada" value={dias} onChange={e=>elegir(+e.target.value)}>{[1,2,3,4,5,6,7].map(a=><option key={a}>{a}</option>)}</select></label>
      {grupos?grupos.map((g,i)=><p key={i}><b>Día {i+1} · {g.reduce((a,b)=>a+b.series,0)} series</b><br/>{g.map(t=>t.series+' × '+(d.ejercicios.get(t.ejercicioId)?.nombre??t.ejercicioId)).join(' · ')}</p>):<p>{dias===semana.dias.length?'Coincide con la distribución actual.':'Esta combinación requiere revisión manual.'}</p>}
      <h3>Máquina ocupada</h3>
      <p>{[x.ficha.limitaciones,ficha?.lesiones,ficha?.evita&&'Evita '+ficha.evita,ficha?.material].filter(Boolean).join(' · ')}</p>
      <select aria-label="Ejercicio a sustituir" className="entrada" value={id} onChange={e=>{cambiar(e.target.value);filtrar('')}}><option value="">Elige ejercicio</option>{ids.map(a=><option key={a} value={a}>{d.ejercicios.get(a)?.nombre??a}</option>)}</select>
      {elegido&&<><select aria-label="Material disponible" className="entrada" value={equipo} onChange={e=>filtrar(e.target.value)}><option value="">Todo el material</option>{[...new Set(opciones.map(e=>e.equipo))].map(a=><option key={a}>{a}</option>)}</select>
      <p>Coincidencias por músculo principal. Verifica patrón, molestias y carga antes de sustituir.</p>
      {opciones.filter(e=>!equipo||e.equipo===equipo).slice(0,5).map(e=><p key={e.id}>{e.nombre} · {e.equipo}</p>)}{!opciones.length&&<p>Sin coincidencias.</p>}</>}
    </>}
  </>
}

function Informe(){
  const {x}=useSujeto(),f=hoy(),[mes,cambiar]=useState(sumar(f.slice(0,7)+'-01',-1).slice(0,7)),[nota,pon]=useState(''),[error,avisar]=useState('')
  const ss=x.sesiones.filter(s=>entrenada(s)&&s.fecha.startsWith(mes+'-')&&s.fecha<=f)
  const ds=x.dias.filter(d=>d.fecha.startsWith(mes+'-')&&d.fecha<=f),pesos=ds.flatMap(d=>d.peso?[d.peso]:[])
  const filas=[1,8,15,22,29].flatMap(n=>{
    const inicio=mes+'-'+String(n).padStart(2,'0')
    if(!mes||inicio>f||!Number.isFinite(Date.parse(inicio))||new Date(inicio).toISOString().slice(0,10)!==inicio)return []
    const fin=sumar(inicio,6)
    return [{dia:n,cantidad:ss.filter(s=>s.fecha>=inicio&&s.fecha<=fin).length}]
  })
  const titulo='SAYAGO · '+x.ficha.nombre+' · '+mes
  const resumen=ss.length+' sesiones registradas · '+ds.length+' días de diario'+(pesos.length>=3?' · Peso medio '+(pesos.reduce((a,b)=>a+b,0)/pesos.length).toFixed(1)+' kg en '+pesos.length+' registros':'')
  function imprimir(){
    const w=window.open('','_blank')
    if(!w)return avisar('Habilita ventanas emergentes para imprimir.')
    w.opener=null
    const doc=w.document
    doc.title='SAYAGO · '+mes
    doc.documentElement.lang='es'
    doc.body.style.cssText='font:17px/1.6 system-ui;color:#162338;margin:8%;white-space:pre-wrap;overflow-wrap:anywhere'
    function linea(tipo:string,t:string){
      const el=doc.createElement(tipo);el.textContent=t;doc.body.append(el);return el
    }
    linea('h2',titulo).style.color='#1459c0'
    linea('p',resumen)
    linea('h3','Sesiones por semana del mes')
    for(const a of filas){
      linea('div','Desde el día '+a.dia+' · '+a.cantidad)
      linea('div','').style.cssText='margin-bottom:14px;border-bottom:7px solid #286ddd;width:'+Math.min(100,a.cantidad*12)+'%'
    }
    if(nota.trim()){linea('h3','Próximo objetivo');linea('p',nota)}
    linea('small','Solo se incluyen registros disponibles hasta '+f+'.')
    w.focus();w.print()
  }
  return <><h3>Informe mensual</h3>
    <input className="entrada" type="month" max={f.slice(0,7)} value={mes} aria-label="Mes" onChange={e=>{cambiar(e.target.value);pon('');avisar('')}}/>
    {!!filas.length&&(ss.length||ds.length)?<>
      <b>{titulo}</b><p>{resumen}</p>
      {filas.map(a=><label key={a.dia}>Desde el día {a.dia} · {a.cantidad} sesiones <progress value={a.cantidad} max={Math.max(8,...filas.map(q=>q.cantidad))}/></label>)}
      <textarea className="entrada" placeholder="Próximo objetivo" aria-label="Próximo objetivo" value={nota} onChange={e=>pon(e.target.value)}/>
      <small>Revisa el nombre, las cifras y tu texto antes de compartir. No se incluyen fotos ni notas privadas.</small>
      <button type="button" className="boton" onClick={imprimir}>Imprimir o guardar PDF</button>{error&&<p role="alert">{error}</p>}
    </>:<p>Elige un mes con registros.</p>}</>
}
