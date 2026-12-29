import { AvisoResumen } from '../progreso/AvisoResumen.tsx'
import { useEffect, useMemo } from 'react'
import { diario, modoDe, objetivo } from '../dominio/nutricion.ts'
import { motor } from '../escena/motor.ts'
import { Link, useLocation } from 'wouter'
import type { Almacen } from '../datos/almacen.ts'
import { resumenItem, semanaBloque } from '../dominio/bloque.ts'
import { dietaDe, macros, periodoDe, planDeHoy, revisionPendiente, rutinaVigente, semanaDe, series, tareasDe, type Expediente } from '../dominio/analisis.ts'
import { aFecha, corta, DIAS, hoy, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, type Rutina, type Tarea } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { ProponerAvisos } from '../ui/Avisos.tsx'
import { AvisoInstalar } from '../ui/Instalar.tsx'
import { Mini, poseDe } from '../escena/Escena.tsx'
import type { Pose } from '../escena/motor.ts'
import { oroDe, oroSemana, oroSesion } from '../escena/oro.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { tituloSemana } from '../ui/Bloque.tsx'
import { MiPausa } from '../ui/Pausa.tsx'
import { enPausa, MOTIVOS } from '../dominio/pausas.ts'
import { Pedidos } from '../ui/Pedidos.tsx'
import { Foto } from '../ui/Foto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { FotoEj } from '../ui/FotoEj.tsx'
import { Barra, Lamina } from '../ui/piezas.tsx'
import { empezar, enCurso } from './acciones.ts'
import { Primeros, pasosPrimeros } from './Primeros.tsx'
import { correccionesDe } from '../dominio/tecnica.ts'
import { minutos, sinVer } from '../dominio/cine.ts'
import { Pasos, Peso, TuDia } from './MiDia.tsx'

export const marcarTarea = (d: Almacen, x: Expediente, t: Tarea & { id: string }, hecha: boolean) => { const periodo = periodoDe(t, hoy()); return d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha, at: new Date().toISOString() }) }
const FREC = { una: '', diaria: 'Cada día', semanal: 'Cada semana' }

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy()
  const r = x.rutina?.contenido ?? null, dia = r && planDeHoy(r, f), ej = d.ejercicios, sem = r && semanaBloque(r, f)
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && s.fin && s.diaId === dia?.id), ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f), sig = modoDe(x.dieta?.contenido) === 'cerrada' ? comidas?.comidas.find((c) => !dd?.comidas[c.id]) : undefined, ob = sig || (x.dieta && modoDe(x.dieta.contenido) === 'cerrada') ? null : objetivo(x, f, d.alimentos), lleva = ob ? diario(x, f, d.alimentos).v : null
  const tareas = tareasDe(x, f), pend = revisionPendiente(x, f), sin = d.noLeidos(x.id), corr = correccionesDe(x), cine = sinVer(x)[0]
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const proximo = r?.dias.filter((q) => q.dia).map((q) => ({ q, n: (q.dia! - (aFecha(f).getDay() || 7) + 7) % 7 || 7 })).sort((a, b) => a.n - b.n)[0]
  const parado = r ? enPausa(x, f) : null
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.basadoEn && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  // La estatua enseña el día: en oro lo que toca. Si se descansa, lo que ya se ha trabajado esta semana. Sin rutina todavía, se dora con cada cosa que deja hecha.
  const ps = r ? null : pasosPrimeros(d, x), van = ps ? ps.filter((q) => q.hecho).length / ps.length : 0, sigue = ps?.[0]!.hecho === false ? ps[0]! : null
  const pose = useMemo<Pose>(() => { if (!r) return { giro: 22, y: 0.9, alto: 1.56, lleno: 0.3 + 0.7 * van }; const oro = dia ? oroDe(dia.items, ej) : oroSemana(x, ej, f); const q = poseDe(IDS_MUSCULO.filter((m) => (oro[m] ?? 0) > 0.5), 0.89, 1.3); return { ...q, alto: q.bajo ? 2.1 : q.alto, oro } }, [r, dia, x, ej, f, van])
  useEffect(() => { const h = setTimeout(() => motor.destello(), 1100); return () => clearTimeout(h) }, [dia?.id])
  return (
    <Lamina titulo="Hoy" ancho={1080} pose={pose} alto={82} etiqueta={dia ? `Figura con los músculos de ${dia.nombre} resaltados` : 'Figura'} portada={<>
          <header><h1>{parado ? MOTIVOS[parado.motivo].estado : dia ? dia.nombre : r ? 'Hoy descansas' : sigue ? 'Empezamos por ti' : 'Tu plan está en camino'}</h1>
            {!parado && dia ? <><p className="linea-datos num"><span><b>{dia.items.length}</b> {dia.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><span><b>{total}</b> series</span><span><b>{Math.round(dia.items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5}</b> minutos</span></p>{sem && <p className="suave">{tituloSemana(r!, sem.k)}</p>}</>
              : <p className="suave">{parado ? `Hasta el ${corta(parado.hasta)}. Sin prisa: tu rutina te espera.` : proximo ? `Lo siguiente es ${proximo.q.nombre}, el ${DIAS[proximo.q.dia! - 1]!.toLowerCase()}.` : sigue ? 'Tu preparador hace tu plan a medida con lo que le cuentes.' : 'Tu preparador ya tiene tus respuestas. En cuanto apruebe tu rutina, la verás aquí.'}</p>}</header>
          {dia && <button type="button" className={'boton lleno' + (parado && !abierta ? '' : ' principal')} data-son="abre" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : 'Empezar'}</button>}
          {sigue && <Link href={sigue.ir} className="boton principal lleno">{x.inicial ? 'Seguir con el cuestionario' : 'Responder el cuestionario'}</Link>}
    </>}>
      <div className="pila ancha">
      {r && <Semana r={r} f={f} />}
      <div className="dos par">
        {r && <section className="pila">
          {!dia && r && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}
          {dia && <><h2>{hecha ? 'Lo de hoy' : 'Lo que toca'}</h2><ol className="lista">{dia.items.map((i) => { const n = ses ? series(ses).filter((s) => s.itemId === i.id).length : 0; return <li key={i.id}><button type="button" className="fila-boton" onClick={() => void comenzar(i.id)}><FotoEj ej={ej.get(i.ejercicioId)} /><span className="crece"><b>{ej.get(i.ejercicioId)?.nombre}</b><br /><span className="suave num chica">{resumenItem(i)}</span></span>{ses ? <span className="pasos" aria-label={`${n} de ${i.series} series`}>{Array.from({ length: i.series }, (_, k) => <i key={k} className={k < n ? 'si' : ''} />)}</span> : null}</button></li> })}</ol></>}
        </section>}
        <div className="pila ancha">
          {!r && <><Primeros /><ProponerAvisos /></>}
          <AvisoResumen />
          {(corr.length > 0 || cine || sin > 0 || pend || cambio || x.siguiente) && <section className="pila junta">
            {cine && <Link href={`/cine/${cine.id}`} className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}><Trazo n="claqueta" /><span className="crece"><b>{cine.titulo}</b><br /><span className="suave chica">{cine.narracion ? `Tu preparador te la explica en ${minutos(cine.narracion.dur)}` : 'Tu preparador te ha montado la revisión'}</span></span></Link>}
            {corr.map(({ c, e, t }) => <Link key={c.id} href={`/correccion/${c.id}`} className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}>{t?.mini ? <span className="mini-toma"><img src={t.mini} alt="" /><Trazo n="ver" /></span> : <Trazo n="ver" />}<span className="crece"><b>{e === 'conseguida' ? `Conseguida: ${c.titulo}` : c.titulo}</b><br /><span className="suave chica">{e === 'enviada' ? 'Corrección nueva de tu preparador' : e === 'conseguida' ? 'Tu preparador la da por buena' : e === 'repetir' ? 'Ha mirado tu serie. Toca grabarla otra vez' : c.para ? `Grábalo de nuevo antes del ${corta(c.para)}` : 'Grábalo la próxima vez que lo hagas'}</span></span></Link>)}
            {sin > 0 && <Link href="/mensajes" className="tarjeta fila entre" style={{ textDecoration: 'none' }}><b>Tu preparador te ha escrito</b><span className="cuenta">{sin}</span></Link>}
            {pend && <Link href="/revision/enviar" className="tarjeta" style={{ textDecoration: 'none' }}><b>Toca enviar la revisión</b><br /><span className="suave chica">Semana del {corta(pend)}. Tardas un minuto.</span></Link>}
            {x.siguiente && <Link href="/entreno" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu próximo bloque empieza el {corta(x.siguiente.contenido.bloque!.inicio)}</b><br /><span className="suave chica">{x.siguiente.contenido.nombre}. Hasta entonces sigues con el de ahora.</span></Link>}
            {cambio && cambio.id !== x.siguiente?.id && <Link href="/revision/cambios" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu {cambio.tipo} ha cambiado</b><br /><span className="suave chica">{cambio.motivo}</span></Link>}
          </section>}
          {tareas.length > 0 && <section><h2>Tareas</h2><ul className="lista">{tareas.map((t) => <li key={t.id} className="fila" style={{ padding: '13px 0' }}><button type="button" className="casilla" role="checkbox" aria-checked={t.hecha} aria-label={t.titulo} onClick={() => void marcarTarea(d, x, t, !t.hecha)} /><div className="crece"><b>{t.titulo}</b>{(t.detalle || t.para || FREC[t.repetir]) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), FREC[t.repetir], t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}</div></li>)}</ul></section>}
          <Pedidos />
          {ob && lleva && <section className="pila junta"><div className="fila entre"><div className="crece"><h2>{ob.meta.kcal >= lleva.kcal ? `Te quedan ${num(ob.meta.kcal - lleva.kcal, 0)} kcal` : `${num(lleva.kcal - ob.meta.kcal, 0)} kcal por encima`}</h2><p className="suave num chica">Proteína, {num(lleva.p, 0)} de {num(ob.meta.p, 0)} g</p></div><Link href="/dieta" className="boton chico">Apuntar comida</Link></div><Barra pct={(lleva.kcal / ob.meta.kcal) * 100} /></section>}
          {sig && <section className="fila entre"><div className="crece"><h2>{sig.nombre}, a las {sig.hora}</h2><p className="suave num chica">{num(macros(sig.items, d.alimentos).kcal, 0)} kcal, {num(macros(sig.items, d.alimentos).p, 0)} g de proteína</p></div><Link href="/dieta" className="boton chico">Ver comida</Link></section>}
          {sig && <Link href="/dieta" aria-label={`Ver ${sig.nombre.toLowerCase()}`}><Foto c={sig} clase="redonda" /></Link>}
          {d.ampliado(x.id) ? <TuDia fecha={f} /> : <><Link href="/permiso" className="tarjeta" style={{ textDecoration: 'none' }}><b>Activa tu seguimiento</b><br /><span className="suave chica">Agua, sueño, medidas y fotos de control. Necesitan que leas y aceptes el permiso ampliado.</span></Link><Peso fecha={f} />{x.ficha.pasos ? <Pasos fecha={f} /> : null}</>}
          {parado && <MiPausa />}
          <Grafico que="constancia" />
          {r && !parado && <MiPausa />}
        </div>
        <AvisoInstalar />{r && <ProponerAvisos />}
      </div>
      </div>
    </Lamina>
  )
}
/** La semana en siete figuras: las de los días entrenados quedan en oro */
function Semana({ r, f }: { r: Rutina; f: string }) {
  const { d, x } = useSujeto(), l = semanaDe(f)
  const dias = Array.from({ length: 7 }, (_, i) => { const q = sumar(l, i); return { q, plan: planDeHoy(rutinaVigente(x, q) ?? r, q), ses: x.sesiones.filter((s) => s.fecha === q && s.fin).at(-1) } }), tocan = dias.filter((q) => q.plan).length, van = dias.filter((q) => q.ses).length
  return <section className="pila junta"><div className="fila entre"><h2>Tu semana</h2><span className="suave chica">{van} de {Math.max(tocan, van)} entrenos</span></div>
    <ol className="semana">{dias.map(({ q, plan, ses }, i) => { const dentro = <><span className="chica">{q === f ? 'Hoy' : DIAS[i]!.slice(0, 3)}</span>{ses || plan ? <Mini oro={ses ? oroSesion(series(ses), d.ejercicios) : oroDe(plan!.items, d.ejercicios)} /> : <i className="mini" />}<b className="chica">{ses?.nombre ?? plan?.nombre ?? <span className="oculto">Descanso</span>}{ses && <i className="ya"><span className="oculto">, hecho</span></i>}</b></>
      return <li key={q} className={(q === f ? 'hoy' : '') + (ses ? ' hecho' : plan ? '' : ' libre')}>{ses ? <Link href={'/entreno/' + ses.id}>{dentro}</Link> : <div>{dentro}</div>}</li> })}</ol></section>
}
