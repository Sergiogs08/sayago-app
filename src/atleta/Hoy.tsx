import { tramo } from '../dominio/jornada.ts'
import { SalaHoy } from './SalaHoy.tsx'
import { AvisoResumen } from '../progreso/AvisoResumen.tsx'
import { useEffect, useMemo } from 'react'
import { diario, modoDia } from '../dominio/nutricion.ts'
import { motor } from '../escena/motor.ts'
import { Link, useLocation } from 'wouter'
import type { Almacen } from '../datos/almacen.ts'
import { resumenItem, semanaBloque } from '../dominio/bloque.ts'
import { propuesta, ultimaVez, dietaDe, macros, periodoDe, planDeHoy, revisionPendiente, rutinaVigente, semanaDe, series, tareasDe, type Expediente } from '../dominio/analisis.ts'
import { aFecha, corta, DIAS, hoy, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Rutina, type Tarea } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { ProponerAvisos } from '../ui/Avisos.tsx'
import { AvisoInstalar } from '../ui/Instalar.tsx'
import { poseDe } from '../escena/Escena.tsx'
import type { Pose } from '../escena/motor.ts'
import { oroDe, oroSemana } from '../escena/oro.ts'
import './inicio.css'
import { tituloSemana } from '../ui/Bloque.tsx'
import { MiPausa } from '../ui/Pausa.tsx'
import { enPausa, MOTIVOS } from '../dominio/pausas.ts'
import { Pedidos } from '../ui/Pedidos.tsx'
import { useState, useRef } from 'react'
import { Trazo } from '../ui/iconos.tsx'
import { FotoEj } from '../ui/FotoEj.tsx'
import { Dialogo, Lamina } from '../ui/piezas.tsx'
import { guardarDia, empezar, enCurso } from './acciones.ts'
import { Primeros, pasosPrimeros } from './Primeros.tsx'
import { Come } from './Come.tsx'
import { Pasos, Peso, Cifra, TocaControl } from './MiDia.tsx'
import { correccionesDe } from '../dominio/tecnica.ts'
import { minutos, sinVer } from '../dominio/cine.ts'

export const marcarTarea = (d: Almacen, x: Expediente, t: Tarea & { id: string }, hecha: boolean) => { const periodo = periodoDe(t, hoy()); return d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha, at: new Date().toISOString() }) }
const FREC = { una: '', diaria: 'Cada día', semanal: 'Cada semana' }

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy()
  const r = x.rutina?.contenido ?? null, dia = r && planDeHoy(r, f), ej = d.ejercicios, sem = r && semanaBloque(r, f)
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && s.fin && s.diaId === dia?.id), ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f), sig = modoDia(x.dieta?.contenido, comidas) === 'cerrada' ? comidas?.comidas.find((c) => !dd?.comidas[c.id]) : undefined, come = !x.dieta || modoDia(x.dieta.contenido, comidas) !== 'cerrada'
  const [campo,abrirCampo]=useState<'Peso'|'Pasos'|'Sueño'|null>(null), sumando=useRef(false)
  const agua=async()=>{
    if(sumando.current)return
    sumando.current=true
    try{const actual=d.expediente(x.id)?.dias.find(q=>q.fecha===f)?.agua??0
      if(actual<15)await guardarDia(d,x,f,{agua:Math.min(15,Math.round((actual+.25)*1000)/1000)})
    }finally{sumando.current=false}
  }
  const tareas = tareasDe(x, f), pend = revisionPendiente(x, f), sin = d.noLeidos(x.id), corr = correccionesDe(x), cine = sinVer(x)[0]
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  const [hora,reloj]=useState(()=>new Date().getHours())
  useEffect(()=>{const actualizar=()=>reloj(new Date().getHours()),t=setInterval(actualizar,60000);document.addEventListener('visibilitychange',actualizar);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',actualizar)}},[])
  const completada=hecha??x.sesiones.findLast(s=>s.fecha===f&&s.fin)
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const proximo = r?.dias.filter((q) => q.dia).map((q) => ({ q, n: (q.dia! - (aFecha(f).getDay() || 7) + 7) % 7 || 7 })).sort((a, b) => a.n - b.n)[0]
  const parado = r ? enPausa(x, f) : null
  // la propuesta de carga, ya antes de empezar: solo con la sesión por hacer
  const consejo = (i: Rutina['dias'][number]['items'][number]) => { const e = ej.get(i.ejercicioId); return e && dia && !parado && !hecha && !abierta && !sem?.despues ? propuesta(i, e, ultimaVez(x.sesiones.filter((s) => s.fin && s.fecha < f), e.id), 0, { descarga: sem?.descarga }).texto : '' }
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.basadoEn && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  // La estatua enseña el día: en oro lo que toca. Si se descansa, lo que ya se ha trabajado esta semana. Sin rutina todavía, se dora con cada cosa que deja hecha.
  const ps = r ? null : pasosPrimeros(d, x), van = ps ? ps.filter((q) => q.hecho).length / ps.length : 0, sigue = ps?.[0]!.hecho === false ? ps[0]! : null
  const pose = useMemo<Pose>(() => { if (!r) return { giro: 22, y: 0.9, alto: 1.56, lleno: 0.3 + 0.7 * van }; const oro = dia ? oroDe(dia.items, ej) : oroSemana(x, ej, f); const q = poseDe(IDS_MUSCULO.filter((m) => (oro[m] ?? 0) > 0.5), 0.89, 1.3); return { ...q, alto: q.bajo ? 2.1 : q.alto, oro } }, [r, dia, x, ej, f, van])
  useEffect(() => { const h = setTimeout(() => motor.destello(), 1100); return () => clearTimeout(h) }, [dia?.id])
  return (
    <><SalaHoy /><Lamina titulo="Hoy" ancho={1080} pose={pose} alto={57} etiqueta={dia ? `Figura con los músculos de ${dia.nombre} resaltados` : 'Figura'} portada={<>
          <header className="sg-sesion"><p className="suave">{abierta?'En curso':hecha?'Sesión terminada':DIAS[(aFecha(f).getDay()+6)%7]}, {corta(f)}</p><h1>{abierta?.nombre??(parado ? MOTIVOS[parado.motivo].estado : dia ? dia.nombre : r ? 'Hoy descansas' : sigue ? 'Empezamos por ti' : 'Tu plan está en camino')}</h1>
            {!parado && dia ? <><p className="linea-datos num"><span><b>{dia.items.length}</b> {dia.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><span><b>{total}</b> series</span><span><b>{Math.round(dia.items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5}</b> minutos</span></p>{sem && <p className="suave">{tituloSemana(r!, sem.k)}</p>}</>
              : <p className="suave">{parado ? `Hasta el ${corta(parado.hasta)}. Sin prisa: tu rutina te espera.` : proximo ? `Lo siguiente es ${proximo.q.nombre}, el ${DIAS[proximo.q.dia! - 1]!.toLowerCase()}.` : sigue ? 'Tu preparador hace tu plan a medida con lo que le cuentes.' : 'Tu preparador ya tiene tus respuestas. En cuanto apruebe tu rutina, la verás aquí.'}</p>}</header>
          {(dia||abierta) && <button type="button" className={'boton lleno' + (parado && !abierta ? '' : ' principal')} data-son="abre" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : 'Empezar'}</button>}
          {sigue && <Link href={sigue.ir} className="boton principal lleno">{x.inicial ? 'Seguir con el cuestionario' : 'Responder el cuestionario'}</Link>}
    </>}>
      <div className="pila ancha">
      {r&&<Semana r={r} f={f}/>}
      <div className="sg-panel">
        <div className="fila entre"><h2>{tramo(hora,!!abierta,!!completada,!!dia&&!parado&&!sem?.despues&&dia.items.length>0)}</h2><Link className="enlace sg-touch" href={d.ampliado(x.id)?'/dia':'/permiso'}>Ver registro</Link></div>
        {abierta?<p>{series(abierta).length} series guardadas en {abierta.nombre}</p>:completada?<Link className="sg-review" href={'/progreso/historial?sesion='+encodeURIComponent(completada.id)}>{completada.nombre}, {series(completada).length} series. Ver la sesión</Link>:hora<12&&d.ampliado(x.id)&&dd?.sueno==null?<button className="boton lleno" onClick={()=>abrirCampo('Sueño')}>¿Cuánto has dormido?</button>:hora>=20&&sig?<Link className="sg-review" href="/dieta">{sig.nombre} sin registrar</Link>:null}
        <div className="sg-grid">
          <Link href="/dieta"><span>Nutrición</span><strong>{come?num(diario(x,f,d.alimentos).v.kcal,0)+' kcal':comidas?comidas.comidas.filter(q=>dd?.comidas[q.id]).length+' de '+comidas.comidas.length+' comidas':'Ver plan'}</strong></Link>
          {d.ampliado(x.id)?<button type="button" disabled={(dd?.agua??0)>=15} onClick={()=>void agua()}><span>Agua, suma 250 ml</span><strong aria-live="polite">{num(dd?.agua??0,2)} L</strong></button>:<Link href="/permiso"><span>Agua y sueño</span><strong>Activar</strong></Link>}
          <button type="button" onClick={()=>abrirCampo('Pasos')}><span>Pasos</span><strong>{dd?.pasos==null?'Anotar':num(dd.pasos,0)}</strong></button>
          <button type="button" onClick={()=>abrirCampo('Peso')}><span>Peso</span><strong>{dd?.peso?num(dd.peso,2)+' kg':'Anotar'}</strong></button>
        </div>
      </div>
      {campo&&<Dialogo titulo={campo} cerrar={()=>abrirCampo(null)}>{campo==='Sueño'?<Cifra fecha={f} k="sueno" paso={0.5} parte={x.ficha.metas?.sueno??7.5} titulo="Sueño" ayuda="Horas de descanso" dec={1} max={24}/>:campo==='Peso'?<Peso fecha={f}/>:<Pasos fecha={f}/>}</Dialogo>}
      {pend&&<Link className="sg-review" href="/revision/enviar">Enviar la revisión semanal</Link>}
      {d.ampliado(x.id)&&<TocaControl fecha={f}/>}
      <div className="dos par">
        {r && <section className="pila">
          {!dia && r && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}
          {dia && <><header><h2>{hecha ? 'Lo de hoy' : 'Lo que toca'}</h2>{!hecha && !parado && <p className="suave chica">Con una propuesta de carga según tu última vez. Manda lo que te pida tu preparador.</p>}</header><ol className="lista">{dia.items.map((i) => { const n = ses ? series(ses).filter((s) => s.itemId === i.id).length : 0; return <li key={i.id}><button type="button" className="fila-boton" onClick={() => void comenzar(i.id)}><FotoEj ej={ej.get(i.ejercicioId)} /><span className="crece"><b>{ej.get(i.ejercicioId)?.nombre}</b><br /><span className="suave num chica">{resumenItem(i)}</span>{consejo(i) && <><br /><span className="chica">{consejo(i)}</span></>}</span>{ses ? <span className="pasos" aria-label={`${n} de ${i.series} series`}>{Array.from({ length: i.series }, (_, k) => <i key={k} className={k < n ? 'si' : ''} />)}</span> : null}</button></li> })}</ol></>}
        </section>}
        <div className="pila ancha">
          {!r && <><Primeros /><ProponerAvisos /></>}
          {(corr.length > 0 || cine || sin > 0 || cambio || x.siguiente) && <section className="pila junta">
            {cine && <Link href={`/cine/${cine.id}`} className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}><Trazo n="claqueta" /><span className="crece"><b>{cine.titulo}</b><br /><span className="suave chica">{cine.narracion ? `Tu preparador te la explica en ${minutos(cine.narracion.dur)}` : 'Tu preparador te ha montado la revisión'}</span></span></Link>}
            {corr.map(({ c, e, t }) => <Link key={c.id} href={`/correccion/${c.id}`} className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}>{t?.mini ? <span className="mini-toma"><img src={t.mini} alt="" /><Trazo n="ver" /></span> : <Trazo n="ver" />}<span className="crece"><b>{e === 'conseguida' ? `Conseguida: ${c.titulo}` : c.titulo}</b><br /><span className="suave chica">{e === 'enviada' ? 'Corrección nueva de tu preparador' : e === 'conseguida' ? 'Tu preparador la da por buena' : e === 'repetir' ? 'Ha mirado tu serie. Toca grabarla otra vez' : c.para ? `Grábalo de nuevo antes del ${corta(c.para)}` : 'Grábalo la próxima vez que lo hagas'}</span></span></Link>)}
            {sin > 0 && <Link href="/mensajes" className="tarjeta fila entre" style={{ textDecoration: 'none' }}><b>Tu preparador te ha escrito</b><span className="cuenta">{sin}</span></Link>}
            {x.siguiente && <Link href="/entreno" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu próximo bloque empieza el {corta(x.siguiente.contenido.bloque!.inicio)}</b><br /><span className="suave chica">{x.siguiente.contenido.nombre}. Hasta entonces sigues con el de ahora.</span></Link>}
            {cambio && cambio.id !== x.siguiente?.id && <Link href="/revision/cambios" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu {cambio.tipo} ha cambiado</b><br /><span className="suave chica">{cambio.motivo}</span></Link>}
          </section>}
          {tareas.length > 0 && <section><h2>Tareas</h2><ul className="lista">{tareas.map((t) => <li key={t.id} className="fila" style={{ padding: '13px 0' }}><button type="button" className="casilla" role="checkbox" aria-checked={t.hecha} aria-label={t.titulo} onClick={() => void marcarTarea(d, x, t, !t.hecha)} /><div className="crece"><b>{t.titulo}</b>{(t.detalle || t.para || FREC[t.repetir]) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), FREC[t.repetir], t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}</div></li>)}</ul></section>}
          {come && <Come f={f} />}
          <Pedidos />
          {sig && <section className="fila entre"><div className="crece"><h2>{sig.nombre}, a las {sig.hora}</h2><p className="suave num chica">{num(macros(sig.items, d.alimentos).kcal, 0)} kcal, {num(macros(sig.items, d.alimentos).p, 0)} g de proteína</p></div><div className="fila envuelve"><Link href="/dieta" className="boton chico">Ver</Link><button type="button" className="boton chico" onClick={()=>void guardarDia(d,x,f,{comida:[sig.id,true]})}>Comida hecha</button></div></section>}
          {r && <MiPausa />}
        </div>
        <AvisoResumen /><AvisoInstalar />{r && <ProponerAvisos />}
      </div>
      </div>
    </Lamina></>
  )
}
/** La semana en siete figuras: las de los días entrenados quedan en oro */
function Semana({ r, f }: { r: Rutina; f: string }) {
  const { d, x } = useSujeto(), l = semanaDe(f)
  const dias = Array.from({ length: 7 }, (_, i) => { const q = sumar(l, i); return { q, plan: planDeHoy(rutinaVigente(x, q) ?? r, q), ses: x.sesiones.filter((s) => s.fecha === q && s.fin).at(-1) } }), tocan = dias.filter((q) => q.plan).length, van = dias.filter((q) => q.ses).length
  const [indice,seleccionar]=useState<number|null>(null)
  const elegido=indice===null?null:dias[indice]
  return <section className="sg-semana">
    <div className="fila entre"><h2>Tu semana</h2><span className="chica suave">{van} de {Math.max(tocan, van)} entrenos</span></div>
    <div className="sg-cal">{dias.map(({q,plan,ses},i)=><button type="button" key={q} aria-current={q===f?'date':undefined} aria-pressed={i===indice} onClick={()=>seleccionar(i===indice?null:i)}>
      <span className="oculto">{corta(q)}, {ses?'entrenado, '+ses.nombre:plan?.nombre??'descanso'}. </span><small>{q===f?'Hoy':DIAS[i]!.slice(0,3)}</small><b>{Number(q.slice(-2))}</b><i className={ses ? 'hecho' : plan ? 'plan' : ''} />
    </button>)}</div>
    {elegido&&<div className="sg-dia" aria-live="polite">
      <b>{elegido.ses?.nombre??elegido.plan?.nombre??'Descanso'}, {corta(elegido.q)}</b>
      {elegido.ses?<Link className="enlace" href={'/progreso/historial?sesion='+encodeURIComponent(elegido.ses.id)}>Ver {series(elegido.ses).length} series</Link>:elegido.plan?<><p className="suave chica">{[...new Set(elegido.plan.items.flatMap(i=>d.ejercicios.get(i.ejercicioId)?.primarios??[]))].map(m=>MUSCULOS[m].nombre).join(', ')}</p>
      {elegido.plan.items.map(i=><p key={i.id} className="chica">{d.ejercicios.get(i.ejercicioId)?.nombre}, {resumenItem(i)}</p>)}</>:<p className="suave">Sin sesión programada.</p>}
    </div>}
  </section>
}
