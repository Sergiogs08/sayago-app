import { tramo } from '../dominio/jornada.ts'
import { SalaHoy } from './SalaHoy.tsx'
import { AvisoResumen } from '../progreso/AvisoResumen.tsx'
import { useEffect, useMemo } from 'react'
import { diario, modoDe, objetivo } from '../dominio/nutricion.ts'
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
import { FotoEj } from '../ui/FotoEj.tsx'
import { Dialogo, Barra, Lamina } from '../ui/piezas.tsx'
import { guardarDia, empezar, enCurso } from './acciones.ts'
import { Primeros, pasosPrimeros } from './Primeros.tsx'
import { Pasos, Peso, Cifra } from './MiDia.tsx'

export const marcarTarea = (d: Almacen, x: Expediente, t: Tarea & { id: string }, hecha: boolean) => { const periodo = periodoDe(t, hoy()); return d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha, at: new Date().toISOString() }) }
const FREC = { una: '', diaria: 'Cada día', semanal: 'Cada semana' }

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy()
  const r = x.rutina?.contenido ?? null, dia = r && planDeHoy(r, f), ej = d.ejercicios, sem = r && semanaBloque(r, f)
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && s.fin && s.diaId === dia?.id), ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f), sig = modoDe(x.dieta?.contenido) === 'cerrada' ? comidas?.comidas.find((c) => !dd?.comidas[c.id]) : undefined, ob = sig || (x.dieta && modoDe(x.dieta.contenido) === 'cerrada') ? null : objetivo(x, f, d.alimentos), lleva = ob ? diario(x, f, d.alimentos).v : null
  const [campo,abrirCampo]=useState<'Peso'|'Pasos'|'Sueño'|null>(null), sumando=useRef(false)
  const agua=async()=>{
    if(sumando.current)return
    sumando.current=true
    try{const actual=d.expediente(x.id)?.dias.find(q=>q.fecha===f)?.agua??0
      if(actual<15)await guardarDia(d,x,f,{agua:Math.min(15,Math.round((actual+.25)*1000)/1000)})
    }finally{sumando.current=false}
  }
  const tareas = tareasDe(x, f), pend = revisionPendiente(x, f), sin = d.noLeidos(x.id)
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  const [hora,reloj]=useState(()=>new Date().getHours())
  useEffect(()=>{const actualizar=()=>reloj(new Date().getHours()),t=setInterval(actualizar,60000);document.addEventListener('visibilitychange',actualizar);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',actualizar)}},[])
  const completada=hecha??x.sesiones.findLast(s=>s.fecha===f&&s.fin)
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const proximo = r?.dias.filter((q) => q.dia).map((q) => ({ q, n: (q.dia! - (aFecha(f).getDay() || 7) + 7) % 7 || 7 })).sort((a, b) => a.n - b.n)[0]
  const parado = r ? enPausa(x, f) : null
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.basadoEn && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  // La estatua enseña el día: en oro lo que toca. Si se descansa, lo que ya se ha trabajado esta semana. Sin rutina todavía, se dora con cada cosa que deja hecha.
  const ps = r ? null : pasosPrimeros(d, x), van = ps ? ps.filter((q) => q.hecho).length / ps.length : 0, sigue = ps?.[0]!.hecho === false ? ps[0]! : null
  const pose = useMemo<Pose>(() => { if (!r) return { giro: 22, y: 0.9, alto: 1.56, lleno: 0.3 + 0.7 * van }; const oro = dia ? oroDe(dia.items, ej) : oroSemana(x, ej, f); const q = poseDe(IDS_MUSCULO.filter((m) => (oro[m] ?? 0) > 0.5), 0.89, 1.3); return { ...q, alto: q.bajo ? 2.1 : q.alto, oro } }, [r, dia, x, ej, f, van])
  useEffect(() => { const h = setTimeout(() => motor.destello(), 1100); return () => clearTimeout(h) }, [dia?.id])
  return (
    <><SalaHoy /><Lamina titulo="Hoy" ancho={1080} pose={pose} alto={57} etiqueta={dia ? `Figura con los músculos de ${dia.nombre} resaltados` : 'Figura'} portada={<>
          <header className="sg-sesion"><div className="sg-marca"><i/>{abierta?'En curso':hecha?'Sesión terminada':DIAS[(aFecha(f).getDay()+6)%7]} · {corta(f)}</div><h1>{abierta?.nombre??(parado ? MOTIVOS[parado.motivo].estado : dia ? dia.nombre : r ? 'Hoy descansas' : sigue ? 'Empezamos por ti' : 'Tu plan está en camino')}</h1>
            {!parado && dia ? <><p className="linea-datos num"><span><b>{dia.items.length}</b> {dia.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><span><b>{total}</b> series</span><span><b>{Math.round(dia.items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5}</b> minutos</span></p>{sem && <p className="suave">{tituloSemana(r!, sem.k)}</p>}</>
              : <p className="suave">{parado ? `Hasta el ${corta(parado.hasta)}. Sin prisa: tu rutina te espera.` : proximo ? `Lo siguiente es ${proximo.q.nombre}, el ${DIAS[proximo.q.dia! - 1]!.toLowerCase()}.` : sigue ? 'Tu preparador hace tu plan a medida con lo que le cuentes.' : 'Tu preparador ya tiene tus respuestas. En cuanto apruebe tu rutina, la verás aquí.'}</p>}</header>
          {(dia||abierta) && <button type="button" className={'boton lleno' + (parado && !abierta ? '' : ' principal')} data-son="abre" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : 'Empezar'}</button>}
          {sigue && <Link href={sigue.ir} className="boton principal lleno">{x.inicial ? 'Seguir con el cuestionario' : 'Responder el cuestionario'}</Link>}
    </>}>
      <div className="pila ancha">
      {r&&<Semana r={r} f={f}/>}
      <div className="sg-panel">
        <div className="fila entre"><h2>{tramo(hora,!!abierta,!!completada,!!dia&&!parado&&!sem?.despues&&dia.items.length>0)}</h2><Link className="enlace sg-touch" href={d.ampliado(x.id)?'/dia':'/permiso'}>Ver registro →</Link></div>
        {abierta?<p>{series(abierta).length} series guardadas · {abierta.nombre}</p>:completada?<Link className="sg-review" href={'/progreso/historial?sesion='+encodeURIComponent(completada.id)}>{completada.nombre} · {series(completada).length} series · Ver sesión →</Link>:hora<12&&d.ampliado(x.id)&&dd?.sueno==null?<button className="boton lleno" onClick={()=>abrirCampo('Sueño')}>¿Cuánto has dormido?</button>:hora>=20&&sig?<Link className="sg-review" href="/dieta">{sig.nombre} sin registrar →</Link>:null}
        <div className="sg-grid">
          <Link href="/dieta"><span>Nutrición</span><strong>{ob&&lleva?num(lleva.kcal,0)+' kcal':comidas?comidas.comidas.filter(q=>dd?.comidas[q.id]).length+' / '+comidas.comidas.length+' comidas':'Ver plan'}</strong></Link>
          {d.ampliado(x.id)?<button type="button" disabled={(dd?.agua??0)>=15} onClick={()=>void agua()}><span>Agua · + 250 ml</span><strong aria-live="polite">{num(dd?.agua??0,2)} L</strong></button>:<Link href="/permiso"><span>Agua y sueño</span><strong>Activar</strong></Link>}
          <button type="button" onClick={()=>abrirCampo('Pasos')}><span>Pasos</span><strong>{dd?.pasos==null?'Anotar':num(dd.pasos,0)}</strong></button>
          <button type="button" onClick={()=>abrirCampo('Peso')}><span>Peso</span><strong>{dd?.peso?num(dd.peso,2)+' kg':'Anotar'}</strong></button>
        </div>
      </div>
      {campo&&<Dialogo titulo={campo} cerrar={()=>abrirCampo(null)}>{campo==='Sueño'?<Cifra fecha={f} k="sueno" paso={0.5} parte={x.ficha.metas?.sueno??7.5} titulo="Sueño" ayuda="Horas de descanso" dec={1} max={24}/>:campo==='Peso'?<Peso fecha={f}/>:<Pasos fecha={f}/>}</Dialogo>}
      {pend&&<Link className="sg-review" href="/revision/enviar">Completar revisión semanal <span>→</span></Link>}
      {dia && !parado && !hecha && !abierta && !sem?.despues && dia.items.length>0 && <details className="tarjeta">
        <summary>Live Coach · orientación automática</summary>
        <ul className="lista">{dia.items.map(i=>{const e=ej.get(i.ejercicioId)
          if(!e)return null
          const anterior=ultimaVez(x.sesiones.filter(s=>s.fin&&s.fecha<f),e.id)
          return <li key={i.id}><b>{e.nombre}</b><p>{propuesta(i,e,anterior,0,{descarga:sem?.descarga}).texto}</p></li>})}</ul>
      </details>}
      <div className="dos par">
        {r && <details className="tarjeta"><summary>Ejercicios de hoy</summary><section className="pila">
          {!dia && r && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}
          {dia && <><h2>{hecha ? 'Lo de hoy' : 'Lo que toca'}</h2><ol className="lista">{dia.items.map((i) => { const n = ses ? series(ses).filter((s) => s.itemId === i.id).length : 0; return <li key={i.id}><button type="button" className="fila-boton" onClick={() => void comenzar(i.id)}><FotoEj ej={ej.get(i.ejercicioId)} /><span className="crece"><b>{ej.get(i.ejercicioId)?.nombre}</b><br /><span className="suave num chica">{resumenItem(i)}</span></span>{ses ? <span className="pasos" aria-label={`${n} de ${i.series} series`}>{Array.from({ length: i.series }, (_, k) => <i key={k} className={k < n ? 'si' : ''} />)}</span> : null}</button></li> })}</ol></>}
        </section></details>}
        <div className="pila ancha">
          {!r && <><Primeros /><ProponerAvisos /></>}

          {(sin > 0 || cambio || x.siguiente) && <section className="pila junta">
            {sin > 0 && <Link href="/mensajes" className="tarjeta fila entre" style={{ textDecoration: 'none' }}><b>Tu preparador te ha escrito</b><span className="cuenta">{sin}</span></Link>}
            {x.siguiente && <Link href="/entreno" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu próximo bloque empieza el {corta(x.siguiente.contenido.bloque!.inicio)}</b><br /><span className="suave chica">{x.siguiente.contenido.nombre}. Hasta entonces sigues con el de ahora.</span></Link>}
            {cambio && cambio.id !== x.siguiente?.id && <Link href="/revision/cambios" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu {cambio.tipo} ha cambiado</b><br /><span className="suave chica">{cambio.motivo}</span></Link>}
          </section>}
          {tareas.length > 0 && <section><h2>Tareas</h2><ul className="lista">{tareas.map((t) => <li key={t.id} className="fila" style={{ padding: '13px 0' }}><button type="button" className="casilla" role="checkbox" aria-checked={t.hecha} aria-label={t.titulo} onClick={() => void marcarTarea(d, x, t, !t.hecha)} /><div className="crece"><b>{t.titulo}</b>{(t.detalle || t.para || FREC[t.repetir]) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), FREC[t.repetir], t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}</div></li>)}</ul></section>}
          <Pedidos />
          {ob && lleva && <section className="pila junta"><div className="fila entre"><div className="crece"><h2>{ob.meta.kcal >= lleva.kcal ? `Te quedan ${num(ob.meta.kcal - lleva.kcal, 0)} kcal` : `${num(lleva.kcal - ob.meta.kcal, 0)} kcal por encima`}</h2><p className="suave num chica">Proteína, {num(lleva.p, 0)} de {num(ob.meta.p, 0)} g</p></div><Link href="/dieta" className="boton chico">Apuntar comida</Link></div><Barra pct={(lleva.kcal / ob.meta.kcal) * 100} /></section>}
          {sig && <section className="fila entre"><div className="crece"><h2>{sig.nombre}, a las {sig.hora}</h2><p className="suave num chica">{num(macros(sig.items, d.alimentos).kcal, 0)} kcal, {num(macros(sig.items, d.alimentos).p, 0)} g de proteína</p></div><div className="fila envuelve"><Link href="/dieta" className="boton chico">Ver</Link><button type="button" className="boton chico" onClick={()=>void guardarDia(d,x,f,{comida:[sig.id,true]})}>Comida hecha</button></div></section>}
          {parado && <MiPausa />}
          {r && !parado && <details><summary>Gestionar pausa</summary><MiPausa /></details>}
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
    <div className="fila entre"><h2>Tu semana</h2><span className="chica suave">{van} días entrenados · {tocan} previstos</span></div>
    <div className="sg-cal">{dias.map(({q,plan,ses},i)=><button type="button" key={q} aria-current={q===f?'date':undefined} aria-pressed={i===indice} onClick={()=>seleccionar(i===indice?null:i)}>
      <span className="oculto">{corta(q)} · {ses?'Entrenado · '+ses.nombre:plan?.nombre??'Descanso'} · </span><small>{q===f?'Hoy':DIAS[i]!.slice(0,3)}</small><b>{Number(q.slice(-2))}</b><span aria-hidden="true">{ses?'✓':plan?'━':'·'}</span>
    </button>)}</div>
    {elegido&&<div className="sg-dia" aria-live="polite">
      <b>{elegido.ses?.nombre??elegido.plan?.nombre??'Descanso'} · {corta(elegido.q)}</b>
      {elegido.ses?<Link className="enlace" href={'/progreso/historial?sesion='+encodeURIComponent(elegido.ses.id)}>Ver {series(elegido.ses).length} series →</Link>:elegido.plan?<><p className="suave chica">{[...new Set(elegido.plan.items.flatMap(i=>d.ejercicios.get(i.ejercicioId)?.primarios??[]))].map(m=>MUSCULOS[m].nombre).join(' · ')}</p>
      {elegido.plan.items.map(i=><p key={i.id} className="chica">{d.ejercicios.get(i.ejercicioId)?.nombre} · {resumenItem(i)}</p>)}</>:<p className="suave">Sin sesión programada.</p>}
    </div>}
  </section>
}
