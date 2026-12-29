import { cola } from '../dominio/jornada.ts'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'wouter'
import { diferencias, revisionPendiente, signo, type Expediente } from '../dominio/analisis.ts'
import { corta, hoy, larga, num, sumar } from '../dominio/fechas.ts'
import { aCinco, semana as resumen } from '../dominio/seguimiento.ts'
import type { Revision as Rev } from '../dominio/tipos.ts'
import { respuestaPropuesta } from '../dominio/copiloto.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { oroSemana } from '../escena/oro.ts'
import { Dato, Lamina } from '../ui/piezas.tsx'

const Decisiones = lazy(()=>import('../equipo/Decisiones.tsx').then(m=>({default:m.Decisiones})))
const Balance = lazy(()=>import('../equipo/Balance.tsx').then(m=>({default:m.Balance})))
export const PREGUNTAS = [['energia', 'Energía', 'Nada', 'Mucha'], ['sueno', 'Sueño', 'Malo', 'Muy bueno'], ['hambre', 'Hambre', 'Nada', 'Mucha'], ['estres', 'Estrés', 'Nada', 'Mucho'], ['agujetas', 'Agujetas', 'Nada', 'Muchas'], ['dieta', 'He seguido la dieta', 'Nada', 'Todo']] as const
type Notas = Record<(typeof PREGUNTAS)[number][0], number>

export function Revision({ que }: { que?: string }) {
  const { d, x, base, soyPreparador } = useSujeto(), pend = revisionPendiente(x, hoy())
  const rev = que ? x.revisiones.find((r) => r.semana === que) : undefined, enviando = !soyPreparador && (que === 'enviar' || (!!que && que === pend))
  if (que === 'cambios') return <Cambios />
  if (enviando && pend) return <Enviar key={pend} semana={pend} previa={undefined} />
  if (rev) return <Una key={rev.id} rev={rev} />
  return (
    <Lamina titulo="Revisión" alto={66} etiqueta="Figura con lo entrenado esta semana resaltado" pose={{ giro: 202, y: 1.06, alto: 1.2, oro: oroSemana(x, d.ejercicios, hoy()) }} portada={<>
        <header><h1>Revisión semanal</h1><p className="suave">{soyPreparador ? 'Una por semana, con tu respuesta.' : 'Cuéntale a tu preparador cómo ha ido. Tardas un minuto.'}</p></header>
        {pend && !soyPreparador && <Link href="/revision/enviar" className="boton principal lleno">Enviar la semana del {corta(pend)}</Link>}
      </>}>
      <div className="pila ancha">
        {pend && soyPreparador && <p>Falta la de la semana del {corta(pend)}.</p>}
        <Link href={base + '/revision/cambios'} className="boton lleno">Qué ha cambiado en el plan y por qué</Link>
        <ul className="lista">{[...x.revisiones].reverse().map((r) => <li key={r.id}><Link href={`${base}/revision/${r.semana}`} className="fila-boton"><span className="crece"><h2>Semana del {corta(r.semana)}</h2><span className="suave recorta">{r.molestias || r.comentario || 'Sin comentarios'}</span></span>{x.respuestas.has(r.id) ? <span className="oculto">Respondida</span> : <span className="pastilla oro">{soyPreparador ? 'Por responder' : 'Enviada'}</span>}</Link></li>)}</ul>
        {!x.revisiones.length && <p className="suave">Todavía no hay ninguna revisión enviada.</p>}
      </div>
    </Lamina>
  )
}

// Fuera de Revision a propósito: dentro se volverían a crear con cada dato que llega y borrarían lo que se está escribiendo
function Enviar({ semana, previa }: { semana: string; previa?: Rev }) {
  const { d, x } = useSujeto(), [, ir] = useLocation()
  const { avisar } = useMarco(), [n, ponN] = useState<Partial<Notas>>(() => { if (previa) return previa; const s = resumen(x, semana), q = { energia: aCinco(s.energia), sueno: aCinco(s.calidad), hambre: aCinco(s.hambre), estres: aCinco(s.estres) }; return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined)) }), [traidas] = useState(() => !previa && Object.keys(n).length > 0), [mol, ponM] = useState(previa?.molestias ?? ''), [com, ponC] = useState(previa?.comentario ?? '')
  const falta = PREGUNTAS.filter(([k]) => !n[k]).length
  const [lista,listo]=useState(false),[estado,indicar]=useState(''),[ocupado,bloquear]=useState(false)
  const enviando=useRef(false)
  useEffect(()=>{
    let vivo=true
    void d.borradorRevision(semana).then(texto=>{
      if(!vivo||!texto)return
      const dato=JSON.parse(texto)
      ponN(dato.n);ponM(dato.mol);ponC(dato.com);indicar('Borrador recuperado')
    }).catch(()=>{if(vivo)indicar('No se pudo leer el borrador')}).finally(()=>{if(vivo)listo(true)})
    return ()=>{vivo=false}
  },[d,semana])
  useEffect(()=>{
    if(!lista||enviando.current)return
    void d.borradorRevision(semana,JSON.stringify({n,mol,com})).then(()=>indicar('Borrador guardado en este dispositivo')).catch(()=>indicar('No se pudo guardar el borrador'))
  },[d,semana,lista,n,mol,com])
  const enviar=async()=>{
    if(enviando.current||falta||!lista)return
    enviando.current=true;bloquear(true)
    try{
      const ok=await d.guardar('revision',x.id+'-rev-'+semana,x.id,{...(n as Notas),semana,molestias:mol.trim(),comentario:com.trim(),enviada:new Date().toISOString()})
      if(!ok)return
      if(d.modo==='demo')await d.borradorRevision(semana,null).catch(()=>{})
      avisar(d.modo==='demo'?'Revisión guardada.':'Guardada en el dispositivo. Comprueba el estado de envío.')
      ir('/revision/'+semana)
    }finally{enviando.current=false;bloquear(false)}
  }
  if(!lista)return <Lamina titulo="Revisión"><p>Recuperando tu revisión…</p></Lamina>
  return (
    <Lamina titulo="Enviar revisión"><div className="pila ancha">
      <header><Link href="/revision" className="enlace">Todas las semanas</Link><h1>Semana del {corta(semana)} al {corta(sumar(semana, 6))}</h1></header>
      <EnDatos x={x} semana={semana} />
      <div className="fila entre"><label htmlFor="sg-revision">Sensaciones · {PREGUNTAS.length-falta} de {PREGUNTAS.length}</label><progress id="sg-revision" max={PREGUNTAS.length} value={PREGUNTAS.length-falta}/></div>
      <p className="suave chica">{estado}</p>
      {traidas && <p className="suave chica">Algunas respuestas ya salen de lo que has anotado cada día. Cámbialas si no te encajan.</p>}
      {PREGUNTAS.map(([k, t, a, b]) => <fieldset key={k} className="escala"><legend>{t}</legend><div>{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={n[k] === v} aria-label={`${t}: ${v} de 5`} onClick={() => ponN({ ...n, [k]: v })}>{v}</button>)}</div><p className="fila entre suave chica"><span>{a}</span><span>{b}</span></p></fieldset>)}
      <label className="campo"><span>Molestias o dolor, si hay</span><textarea value={mol} maxLength={1000} onChange={(e) => ponM(e.target.value)} placeholder="Dónde, cuándo y con qué ejercicio" /></label>
      <label className="campo"><span>Cómo ha ido la semana</span><textarea value={com} maxLength={2000} onChange={(e) => ponC(e.target.value)} /></label>
      <p className="suave chica">Si una molestia es fuerte o no se va, consulta a un profesional sanitario. SAYAGO no hace diagnósticos.</p>
      <button type="button" className="boton principal lleno" disabled={ocupado||falta > 0} onClick={() => void enviar()}>{falta ? `Te ${falta === 1 ? 'falta una respuesta' : `faltan ${falta} respuestas`}` : 'Enviar revisión'}</button>
    </div></Lamina>
  )
}
/** La semana en cifras, sin que nadie tenga que copiarlas */
function EnDatos({ x, semana }: { x: Expediente; semana: string }) {
  const s = resumen(x, semana), qs: [string, string, string][] = []; if (s.peso !== null) qs.push(['Peso medio', num(s.peso), 'kg']); if (s.variacion !== null) qs.push(['Cambio', signo(s.variacion), 'kg']); if (s.entrenos || s.previstos) qs.push(['Entrenos', String(s.entrenos), s.previstos ? `de ${s.previstos}` : '']); if (s.dieta) qs.push(['Días con dieta', String(s.dieta.bien), `de ${s.dieta.total}`]); if (s.agua !== null) qs.push(['Agua', num(s.agua), 'l']); if (s.sueno !== null) qs.push(['Sueño', num(s.sueno), 'h']); if (s.pasos !== null) qs.push(['Pasos', num(s.pasos, 0), '']); if (s.cardio) qs.push(['Cardio', num(s.cardio, 0), 'kcal'])
  return qs.length ? <section className="tarjeta pila"><h2>La semana en datos</h2><dl className="datos menudos">{qs.map(([t, v, u]) => <Dato key={t} t={t} v={v} u={u} />)}</dl></section> : null
}
function Una({ rev: r }: { rev: Rev & { id: string } }) {
  const { d, x, base, soyPreparador } = useSujeto()
  const confirmado=!!d.registros.get(r.id)?.seq
  useEffect(()=>{if(!soyPreparador&&confirmado)void d.borradorRevision(r.semana,null).catch(()=>{})},[d,r.semana,confirmado,soyPreparador])
  const res=x.respuestas.get(r.id)
  return (
    <Lamina titulo={`Semana del ${corta(r.semana)}`}><div className="pila ancha">
      <header><Link href={base + '/revision'} className="enlace">Todas las semanas</Link><h1>Semana del {corta(r.semana)}</h1><p className="suave">{soyPreparador||confirmado?'Enviada el '+larga(r.enviada.slice(0,10)):d.modo==='demo'?'Revisión guardada':'Guardada en este dispositivo · pendiente de envío'}</p></header>
      {!soyPreparador&&<><p className="tarjeta" role="status">{res?'Respondida por tu preparador':d.modo==='demo'?'Revisión de demostración':confirmado?'Recibida · pendiente de respuesta':'Guardada en este dispositivo · pendiente de sincronización'}</p><EnDatos x={x} semana={r.semana} /></>}
      <dl className="notas">{PREGUNTAS.map(([k, t2]) => <div key={k}><dt>{t2}</dt><dd className="num"><b>{r[k]}</b> de 5</dd></div>)}</dl>
      {r.molestias && <section className="pila junta"><h2>Molestias</h2><p>{r.molestias}</p></section>}
      {r.comentario && <section className="pila junta"><h2>Comentario</h2><p>{r.comentario}</p></section>}
      {soyPreparador ? <><Suspense fallback={<p>Calculando balance…</p>}><Balance fecha={r.semana}/><Decisiones semana={r.semana}/></Suspense><Responder rev={r}/></>
        : <section className="tarjeta pila junta"><h2>{res ? 'Respuesta de tu preparador' : 'Esperando respuesta'}</h2><p>{res?.texto ?? 'Te avisaremos aquí cuando la lea.'}</p></section>}
    </div></Lamina>
  )
}
function Cambios() {
  const { d, x, base } = useSujeto()
  const ps = x.planes.filter((p) => p.estado === 'activo' || p.estado === 'anterior').reverse()
  return (
    <Lamina titulo="Cambios en el plan"><div className="pila ancha">
      <header><Link href={base + '/revision'} className="enlace">Volver a las revisiones</Link><h1>Qué ha cambiado y por qué</h1></header>
      <ol className="lista">{ps.map((p) => { const cs = p.cambios?.length ? p.cambios : diferencias(x.planes.find((q) => q.id === p.basadoEn)?.contenido ?? null, p.contenido, p.tipo, d.ejercicios, d.alimentos); return <li key={p.id} className="pila junta" style={{ padding: '16px 0' }}><div className="fila entre"><h2>{p.tipo === 'rutina' ? 'Rutina' : 'Dieta'}, versión {p.version}</h2><span className="suave fijo">{corta((p.aprobado ?? p.creado).slice(0, 10))}</span></div><p>{p.motivo}</p><ul className="cambios">{cs.map((c) => <li key={c}>{c}</li>)}</ul></li> })}</ol>
      {!ps.length && <p className="suave">Todavía no hay ningún plan aprobado.</p>}
    </div></Lamina>
  )
}

function Responder({rev:r}:{rev:Rev & {id:string}}){
  const {d,x}=useSujeto(), {avisar}=useMarco()
  const res=x.respuestas.get(r.id), id=r.id+'-resp', clave='respuesta:'+x.id+':'+r.id
  const [texto,editar]=useState(res?.texto??''), [listo,habilitar]=useState(false)
  const [estado,indicar]=useState(''), [ocupado,bloquear]=useState(false)
  const [propuesta,mostrar]=useState(''), original=useRef(res?.texto??'')
  const pendientes=cola(d.atletas)
  const siguiente=pendientes.find(p=>p.cliente!==x.id||p.semana!==r.semana)
  const distinto=original.current!==(res?.texto??'')
  useEffect(()=>{
    let vivo=true
    void d.borradorRevision(clave).then(raw=>{
      if(!vivo||!raw)return
      const dato=JSON.parse(raw)
      if(dato.original===original.current && typeof dato.texto==='string'){
        editar(dato.texto);indicar('Borrador recuperado')
      }
    }).catch(()=>{if(vivo)indicar('No se pudo leer el borrador')}).finally(()=>{if(vivo)habilitar(true)})
    return ()=>{vivo=false}
  },[d,clave])
  function escribir(t:string){
    editar(t)
    void d.borradorRevision(clave,t===original.current?null:JSON.stringify({original:original.current,texto:t}))
      .then(()=>indicar(t===original.current?'':'Borrador en este dispositivo'))
      .catch(()=>indicar('No se pudo guardar el borrador'))
  }
  async function guardar(){
    if(ocupado||distinto||!texto.trim())return
    bloquear(true)
    try{
      const ok=await d.guardar('respuesta',id,x.id,{revisionId:r.id,texto:texto.trim(),at:new Date().toISOString()})
      if(!ok)return
      original.current=texto.trim()
      editar(texto.trim());mostrar('');indicar('')
      await d.borradorRevision(clave,null).catch(()=>{})
      avisar('Respuesta guardada en el dispositivo.')
    }finally{bloquear(false)}
  }
  return <section className="pila">
    {res&&<p role="status">{d.modo==='demo'?'Respuesta de demostración':d.registros.get(id)?.seq?'Respuesta sincronizada':'Guardada en este dispositivo · pendiente de sincronización'}</p>}
    {distinto&&<div role="alert">La respuesta ha cambiado. Copia tu borrador antes de cargar la versión actual.<button className="boton" onClick={()=>{original.current=res?.texto??'';escribir(original.current)}}>Cargar versión actual</button></div>}
    <details className="tarjeta pila">
      <summary>Preparar respuesta</summary>
      <p className="chica">Completa el texto antes de responder. El plan se edita por separado.</p>
      <div className="fila envuelve">{['Mantenemos el plan porque','Esta semana ajustamos','Antes de decidir, necesito saber'].map(t=>
        <button key={t} type="button" className="boton chico" disabled={!listo||ocupado||distinto||texto.length+t.length+3>3000}
          onClick={()=>escribir(texto+(texto?'\n\n':'')+t+' ')}>{t}…</button>)}</div>
    </details>
    <label className="campo"><span>Tu respuesta para {x.ficha.nombre}</span><textarea rows={7} maxLength={3000} disabled={!listo||ocupado} value={texto} onChange={e=>escribir(e.target.value)}/></label>
    <p className="suave chica">{estado} · {texto.length}/3000</p>
    {!res&&<button className="boton" onClick={()=>mostrar(propuesta?'':respuestaPropuesta(x,r,d.ejercicios))}>{propuesta?'Ocultar sugerencia':'Ver sugerencia automática'}</button>}
    {propuesta&&<div className="tarjeta pila"><h2>Sugerencia automática</h2><p style={{whiteSpace:'pre-line'}}>{propuesta}</p><button className="boton" disabled={!listo||ocupado||texto.length+propuesta.length+(texto?2:0)>3000} onClick={()=>{escribir(texto?texto+'\n\n'+propuesta:propuesta);mostrar('')}}>Añadir a mi borrador</button></div>}
    <button className="boton principal lleno" disabled={!listo||ocupado||distinto||!texto.trim()||texto.trim()===res?.texto} onClick={()=>void guardar()}>{res?'Guardar respuesta':'Responder revisión'}</button>
    {res&&texto===res.texto&&!ocupado&&<div className="tarjeta pila">
      <strong>{pendientes.length?'Por responder · '+pendientes.length:'Revisiones al día'}</strong>
      {siguiente&&<Link className="boton principal lleno" href={siguiente.enlace}>Siguiente · {siguiente.nombre} · {corta(siguiente.semana)}</Link>}
      <Link className="boton lleno" href="/equipo">Volver al radar</Link>
    </div>}
  </section>
}
