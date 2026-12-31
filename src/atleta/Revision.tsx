import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'wouter'
import { conPlanDesde, diferencias, revisionPendiente, signo, type Expediente } from '../dominio/analisis.ts'
import { corta, DIAS, hoy, larga, num, sumar } from '../dominio/fechas.ts'
import { aCinco, semana as resumen } from '../dominio/seguimiento.ts'
import type { Revision as Rev } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { desliza } from '../ui/movimiento.ts'
import { Apertura } from '../ui/Apertura.tsx'
import { elige } from '../dominio/portada.ts'
import { Dato, Lamina } from '../ui/piezas.tsx'

// solo la usa el preparador: el atleta no se la descarga
const RevisionCoach = lazy(() => import('../equipo/RevisionCoach.tsx').then((m) => ({ default: m.RevisionCoach })))
const EnVideo = lazy(() => import('../estudio/Cine.tsx').then((m) => ({ default: m.EnVideo })))

export const PREGUNTAS = [['energia', 'Energía', 'Nada', 'Mucha'], ['sueno', 'Sueño', 'Malo', 'Muy bueno'], ['hambre', 'Hambre', 'Nada', 'Mucha'], ['estres', 'Estrés', 'Nada', 'Mucho'], ['agujetas', 'Agujetas', 'Nada', 'Muchas'], ['dieta', 'He seguido la dieta', 'Nada', 'Todo']] as const
type Notas = Record<(typeof PREGUNTAS)[number][0], number>

export function Revision({ que }: { que?: string }) {
  const { x, base, soyPreparador } = useSujeto(), pend = revisionPendiente(x, hoy())
  const rev = que ? x.revisiones.find((r) => r.semana === que) : undefined, enviando = !soyPreparador && (que === 'enviar' || (!!que && que === pend))
  if (que === 'cambios') return <Cambios />
  if (enviando && pend) return <Enviar key={pend} semana={pend} previa={undefined} />
  if (rev) return soyPreparador ? <Suspense fallback={<Lamina titulo="Revisión"><p className="suave">Reuniendo sus datos</p></Lamina>}><RevisionCoach key={rev.id} rev={rev} /></Suspense> : <Una key={rev.id} rev={rev} />
  const hay = <ul className="lista">{[...x.revisiones].reverse().map((r) => <li key={r.id}><Link href={`${base}/revision/${r.semana}`} className="fila-boton"><span className="crece"><h2>Semana del {corta(r.semana)}</h2><span className="suave recorta cuatro">{[r.molestias, r.comentario].filter(Boolean).join(' ') || 'Sin comentarios'}</span></span>{x.respuestas.has(r.id) ? <span className="oculto">Respondida</span> : <span className="pastilla oro">{soyPreparador ? 'Por responder' : 'Enviada'}</span>}</Link></li>)}</ul>, nada = !x.revisiones.length && <p className="suave">{soyPreparador || pend ? 'Todavía no hay ninguna revisión enviada.' : conPlanDesde(x) ? `La primera se abre el ${DIAS[(x.ficha.diaRevision ?? 7) - 1]!.toLowerCase()}, con tu semana ya apuntada.` : 'La primera llega con tu plan: en cuanto tu preparador lo apruebe, se abre una cada semana.'}</p>
  if (soyPreparador) return <Lamina titulo="Revisiones" ancho={1240}><div className="pila ancha"><header className="cab-pagina"><div><h1>Revisiones</h1><p className="suave">{pend ? `Falta la de la semana del ${corta(pend)}.` : 'Una por semana, con tu respuesta.'}</p></div><div className="acciones-pagina"><Link href={base + '/revision/cambios'} className="boton">Cambios del plan</Link></div></header>
    <div className="dos par"><section>{hay}{nada}</section><Suspense><EnVideo /></Suspense></div></div></Lamina>
  return (
    <Lamina titulo="Revisión" ancho={1080}>
      <div className="pila ancha"><Balance x={x} pend={pend} />
        <div className="dos rev-lista"><aside className="pila">{x.cines.length > 0 && <Suspense><EnVideo /></Suspense>}
          {x.planes.some((p) => p.aprobado) && <Link href={base + '/revision/cambios'} className="boton lleno">Qué ha cambiado en el plan y por qué</Link>}</aside>
          <section>{hay}{nada}</section></div>
      </div>
    </Lamina>
  )
}

/** Abre con lo que de verdad ha pasado esa semana. Lo que no se ha apuntado no sale: ni cero ni guion. */
function Balance({ x, pend }: { x: Expediente; pend: string | null }) {
  const { pref } = useMarco(), l = pend ?? x.revisiones.at(-1)?.semana, s = l ? resumen(x, l) : null, v = s?.variacion ?? null, p = s?.peso ?? null
  const cifras: [string, string, string][] = !s ? [] : [...(s.entrenos ? [['Entrenos', String(s.entrenos), s.previstos ? `de ${s.previstos}` : ''] as [string, string, string]] : []), ...(s.dieta ? [['Días de dieta', String(s.dieta.bien), `de ${s.dieta.total}`] as [string, string, string]] : []), ...(p !== null ? [['Peso medio', num(p, 1), v === null ? 'kg' : Math.abs(v) < 0.05 ? 'kg, igual' : `kg, ${signo(v)}`] as [string, string, string]] : [])]
  return <Apertura foto={elige(s?.entrenos ? ['hecho'] : ['calma', 'descanso'], { fecha: l ?? hoy(), persona: x.id, gusto: pref.fotos })}><header><h1>Revisión semanal</h1><p className="suave">{pend ? 'Cuéntale a tu preparador cómo ha ido. Tardas un minuto.' : l ? `Tu semana del ${corta(l)}, en datos.` : 'Una por semana. Tardas un minuto.'}</p></header>
    {cifras.length > 0 && <dl className="apertura-cifras">{cifras.map(([t, n, c]) => <div key={t}><dt>{t}</dt><dd>{n} <small>{c}</small></dd></div>)}</dl>}
    {pend && <Link href="/revision/enviar" className="boton principal lleno">Enviar la semana del {corta(pend)}</Link>}</Apertura>
}
// Fuera de Revision a propósito: dentro se volverían a crear con cada dato que llega y borrarían lo que se está escribiendo
function Enviar({ semana, previa }: { semana: string; previa?: Rev }) {
  const { d, x } = useSujeto(), [, ir] = useLocation()
  const { avisar } = useMarco(), [n, ponN] = useState<Partial<Notas>>(() => { if (previa) return previa; const s = resumen(x, semana), q = { energia: aCinco(s.energia), sueno: aCinco(s.calidad), hambre: aCinco(s.hambre), estres: aCinco(s.estres) }; return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined)) }), [previo] = useState<Partial<Notas>>(() => previa ? {} : n), trae = Object.keys(previo), traidas = trae.length > 0, [mol, ponM] = useState(previa?.molestias ?? ''), [com, ponC] = useState(previa?.comentario ?? '')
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
    <Lamina titulo="Enviar revisión" ancho={1080}><div className="pila ancha">
      <header><Link href="/revision" className="enlace">Todas las semanas</Link><h1>Semana del {corta(semana)} al {corta(sumar(semana, 6))}</h1></header>
      <div className="dos par rev-enviar"><div className="pila">
        <div className="pila junta"><h2>Cómo te has encontrado</h2><p className="suave chica">Del 1, lo mínimo, al 5, lo máximo.{traidas && ' Lo marcado sale de lo que has anotado cada día: cámbialo si no te encaja.'}</p>{falta > 0 && falta < PREGUNTAS.length && <p role="status"><b>Te {falta === 1 ? 'falta' : 'faltan'}:</b> {PREGUNTAS.filter(([k]) => !n[k]).map(([k, t]) => k === 'dieta' ? 'la dieta' : t.toLowerCase()).join(', ')}.</p>}</div>
        <div className="escalas">{PREGUNTAS.map(([k, t, a, b]) => <fieldset key={k} className="escala" data-falta={n[k] ? undefined : ''}><legend>{t}{n[k] ? trae.includes(k) && previo[k] === n[k] && <small className="suave"> De tu diario</small> : <small className="oro"> Sin responder</small>}</legend><div>{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={n[k] === v} aria-label={`${t}: ${v} de 5`} title={v === 1 ? a : v === 5 ? b : undefined} onClick={() => ponN({ ...n, [k]: v })}>{v}</button>)}</div></fieldset>)}</div></div>
      <div className="pila">
        <label className="campo"><span>Molestias o dolor, si hay</span><textarea value={mol} rows={2} maxLength={1000} onChange={(e) => ponM(e.target.value)} placeholder="Dónde, cuándo y con qué ejercicio" /></label>
        <label className="campo"><span>Cómo ha ido la semana</span><textarea value={com} rows={2} maxLength={2000} onChange={(e) => ponC(e.target.value)} placeholder="Lo que no se ve en los datos" /></label>
        <p className="suave chica">Si una molestia es fuerte o no se va, consulta a un profesional sanitario. SAYAGO no hace diagnósticos.</p>
        <button type="button" className={falta ? 'boton lleno' : 'boton principal lleno'} disabled={ocupado} onClick={(e) => { if (!falta) return void enviar(); const q = e.currentTarget.closest('.rev-enviar')?.querySelector<HTMLElement>('[data-falta] button'); q?.scrollIntoView({ block: 'center', behavior: desliza() }); q?.focus({ preventScroll: true }) }}>{falta ? `Te ${falta === 1 ? 'falta una respuesta' : `faltan ${falta} respuestas`}` : 'Enviar revisión'}</button>
        <p className="suave chica" role="status">{estado}</p></div></div>
      <EnDatos x={x} semana={semana} />
    </div></Lamina>
  )
}
/** La semana en cifras, sin que nadie tenga que copiarlas */
function EnDatos({ x, semana }: { x: Expediente; semana: string }) {
  const s = resumen(x, semana), qs: [string, string, string][] = []; if (s.peso !== null) qs.push(['Peso medio', num(s.peso), 'kg']); if (s.variacion !== null) qs.push(['Cambio', signo(s.variacion), 'kg']); if (s.entrenos || s.previstos) qs.push(['Entrenos', String(s.entrenos), s.previstos ? `de ${s.previstos}` : '']); if (s.dieta) qs.push(['Días con dieta', String(s.dieta.bien), `de ${s.dieta.total}`]); if (s.agua !== null) qs.push(['Agua', num(s.agua), 'l']); if (s.sueno !== null) qs.push(['Sueño', num(s.sueno), 'h']); if (s.pasos !== null) qs.push(['Pasos', num(s.pasos, 0), '']); if (s.cardio) qs.push(['Cardio', num(s.cardio, 0), 'kcal'])
  return qs.length ? <section className="tarjeta pila"><h2>La semana en datos</h2><dl className="datos menudos">{qs.map(([t, v, u]) => <Dato key={t} t={t} v={v} u={u} />)}</dl></section> : null
}
function Una({ rev: r }: { rev: Rev & { id: string } }) {
  const { d, x, base } = useSujeto()
  const confirmado=!!d.registros.get(r.id)?.seq
  useEffect(()=>{if(confirmado)void d.borradorRevision(r.semana,null).catch(()=>{})},[d,r.semana,confirmado])
  const res=x.respuestas.get(r.id), cine=x.cines.findLast((c)=>c.semana===r.semana&&c.estado==='enviada'&&c.lista)
  return (
    <Lamina titulo={`Semana del ${corta(r.semana)}`}><div className="pila ancha">
      <header><Link href={base + '/revision'} className="enlace">Todas las semanas</Link><h1>Semana del {corta(r.semana)}</h1><p className="suave">{confirmado?'Enviada el '+larga(r.enviada.slice(0,10)):d.modo==='demo'?'Revisión guardada':'Guardada en este dispositivo, pendiente de envío'}</p></header>
      <p className="tarjeta" role="status">{res?'Respondida por tu preparador':d.modo==='demo'?'Revisión de demostración':confirmado?'Recibida, pendiente de respuesta':'Guardada en este dispositivo, pendiente de sincronización'}</p>
      {cine && <Link href={`${base}/cine/${cine.id}`} className="boton principal lleno"><Trazo n="claqueta" />Ver la revisión en vídeo</Link>}
      <EnDatos x={x} semana={r.semana} />
      <dl className="notas">{PREGUNTAS.map(([k, t2]) => <div key={k}><dt>{t2}</dt><dd className="num"><b>{r[k]}</b> de 5</dd></div>)}</dl>
      {r.molestias && <section className="pila junta"><h2>Molestias</h2><p>{r.molestias}</p></section>}
      {r.comentario && <section className="pila junta"><h2>Comentario</h2><p>{r.comentario}</p></section>}
      <section className="tarjeta pila junta"><h2>{res ? 'Respuesta de tu preparador' : 'Esperando respuesta'}</h2><p>{res?.texto ?? 'Te avisaremos aquí cuando la lea.'}</p></section>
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
