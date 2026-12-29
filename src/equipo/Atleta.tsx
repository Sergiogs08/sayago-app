import {PerfilDeportivo} from '../atleta/PerfilDeportivo.tsx'
import {Laboratorio} from './Laboratorio.tsx'
import { libres } from '../dominio/notas.ts'
import {Historia} from './Planificar.tsx'
import { Balance } from './Balance.tsx'
import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { adherencia, adherenciaDieta, avisos, ritmoPeso, signo } from '../dominio/analisis.ts'
import { corta, hace, hoy, num, sumar } from '../dominio/fechas.ts'
import { Objetivos, Progreso } from '../atleta/Progreso.tsx'
import { Cuerpo } from '../atleta/Cuerpo.tsx'
import { Revision } from '../atleta/Revision.tsx'
import { Chat } from '../ui/Chat.tsx'
import { Sujeto, useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { motor } from '../escena/motor.ts'
import { oroSemana } from '../escena/oro.ts'
import { useRiel } from '../ui/movimiento.ts'
import { SuPausa } from '../ui/Pausa.tsx'
import { Dialogo, Dato, Lamina } from '../ui/piezas.tsx'
import { nuevoId } from '../datos/almacen.ts'
import { EditorPlan } from './Editor.tsx'
import { Respuestas } from './Respuestas.tsx'
import { Ficha } from './Ficha.tsx'
import { RUTA } from './Equipo.tsx'
import { Seguimiento } from './Seguimiento.tsx'
import { Tareas } from './Tareas.tsx'

const PEST = [['', 'Resumen'], ['rutina', 'Rutina'], ['dieta', 'Dieta'], ['seguimiento', 'Seguimiento'], ['progreso', 'Progreso'], ['cuerpo', 'Volumen'], ['revision', 'Revisiones'], ['tareas', 'Tareas'], ['mensajes', 'Mensajes'], ['ficha', 'Ficha']] as const

export function Atleta({ id, que = '', sub }: { id: string; que?: string; sub?: string }) {
  const [menu, mostrar] = useState(false)
  const d = useDatos(), x = d.expediente(id), base = '/equipo/' + id, tira = useRiel<HTMLElement>(que), sin = d.noLeidos(id)
  useEffect(() => { const t = tira.current, a = t?.querySelector<HTMLElement>('[aria-current]'); if (t && a) t.scrollTo({ left: a.offsetLeft - (t.clientWidth - a.clientWidth) / 2, behavior: motor.quieto || !t.scrollLeft ? 'auto' : 'smooth' }) }, [que])
  if (!x) return <Lamina titulo="Atleta"><h1>No puedes ver a este atleta</h1><p className="suave">Ya no es cliente tuyo o ha retirado su permiso.</p><Link href="/equipo" className="enlace">Volver al equipo</Link></Lamina>
  const por = x.revisiones.filter((r) => !x.respuestas.has(r.id)).length
  return (
    <Sujeto id={id}>
      <section className="sujeto" aria-label="Atleta"><div className="sujeto-nombre"><Link href="/equipo" className="icono" aria-label="Volver al equipo"><Trazo n="atras" /></Link><h1 className="crece recorta">{x.ficha.nombre}</h1><button type="button" className="enlace acceso-ficha" onClick={()=>mostrar(true)}>Apartados</button></div>
        {menu && <Dialogo titulo={x.ficha.nombre} cerrar={()=>mostrar(false)}>
          {([['Atención',['','revision','mensajes','tareas']],['Plan',['rutina','dieta']],['Evolución y datos',['seguimiento','progreso','cuerpo','ficha']]] as const).map(([titulo,claves])=><section key={titulo}>
            <h2>{titulo}</h2><div className="accesos-ficha">{PEST.filter(([k])=>claves.some(v=>v===k)).map(([k,t])=><Link className="boton" key={k} href={k?base+'/'+k:base} onClick={()=>mostrar(false)}>{t}{k==='revision'&&por>0?' · '+por:k==='mensajes'&&sin>0?' · '+sin:''}</Link>)}</div>
          </section>)}
        </Dialogo>}
        <nav className="pestanas" aria-label={`Apartados de ${x.ficha.nombre}`} ref={tira}><i className="corre" aria-hidden="true" />{PEST.map(([k, t]) => <Link key={k} href={k ? `${base}/${k}` : base} aria-current={que === k ? 'page' : undefined}>{t}{k === 'mensajes' && sin > 0 && <b className="cuenta">{sin}</b>}{k === 'revision' && por > 0 && <b className="cuenta">{por}</b>}</Link>)}</nav></section>
      {que === 'rutina' || que === 'dieta' ? <EditorPlan key={que} tipo={que} /> : que === 'seguimiento' ? <Seguimiento sub={sub} /> : que === 'progreso' ? <Progreso que={sub} /> : que === 'cuerpo' ? <Cuerpo m={sub} /> : que === 'revision' ? <Revision que={sub} /> : que === 'tareas' ? <Tareas /> : que === 'mensajes' ? <Chat atletaId={id} con={x.ficha.nombre} videoInicial={sub} dentro /> : que === 'ficha' ? <Ficha /> : <Resumen />}
    </Sujeto>
  )
}

function Resumen() {
  const { d, x, base } = useSujeto(), ref = hoy(), { avisar } = useMarco(), as = avisos(x, d.ejercicios, ref), ad = adherencia(x, ref), dt = adherenciaDieta(x, ref), rp = ritmoPeso(x, ref), u = x.sesiones.filter((s) => s.fin).at(-1)
  const [nota, ponN] = useState(''), peso = x.dias.findLast((q) => q.peso), bor = x.planes.filter((p) => p.estado === 'borrador'), objs = x.objetivos.filter((o) => o.estado === 'abierto')
  return (
    <Lamina titulo={`Resumen de ${x.ficha.nombre}`} ancho={1120} alto={34} etiqueta={`Lo que ha entrenado ${x.ficha.nombre} esta semana, resaltados`} pose={{ giro: 22, y: 1.0, alto: 1.0, oro: oroSemana(x, d.ejercicios, ref) }} portada={<header><h1 className="medio">{as.length ? 'Qué necesita' : 'Resumen del cliente'}</h1>{!as.length && <p className="suave">Sin avisos activos.</p>}</header>}>
      <div className="dos par">
        <div className="pila ancha">
          {as.length > 0 && <section className="pila">{ <ul className="lista">{as.map((a) => <li key={a.clave+a.titulo} className="pila junta" style={{ padding: '14px 0' }}><div><h2>{a.titulo}</h2><p className="suave">{a.detalle}</p></div><div className="fila"><Link href={`${base}/${RUTA[a.ir]}`} className="boton chico">{a.ir === 'rutina' || a.ir === 'dieta' ? 'Revisar el plan' : a.ir === 'revisiones' ? 'Abrir revisión' : 'Ver datos'}</Link><button type="button" className="enlace" onClick={() => { void d.guardar('aplazada', `${x.id}:apl:${a.clave}`, x.id, { clave: a.clave, hasta: sumar(ref, 7) }).then((ok) => { if (ok) avisar('Aplazado una semana.') }) }}>Aplazar una semana</button></div></li>)}</ul>}</section>}
          <SuPausa /><Laboratorio/><PerfilDeportivo/><Balance /><Historia/>
          <Respuestas />
          {bor.length > 0 && <section className="pila junta"><h2>Borradores sin aprobar</h2><p className="suave">{x.ficha.nombre.split(' ')[0]} no los ve hasta que los apruebes.</p>{bor.map((p) => <Link key={p.id} href={`${base}/${p.tipo}`} className="boton lleno">Seguir con la {p.tipo}</Link>)}</section>}
        </div>
        <div className="pila ancha">
          <dl className="datos en-cuatro">
            <Dato t="Entrenos, 4 semanas" v={ad ? ad.pct : '–'} u={ad ? '%' : ''} /><Dato t="Comidas marcadas" v={dt ? dt.pct : '–'} u={dt ? '%' : ''} /><Dato t="Peso" v={peso ? num(peso.peso!) : '–'} u={peso ? 'kg' : ''} /><Dato t="Ritmo por semana" v={rp ? signo(rp.pct, 2) : '–'} u={rp ? '%' : ''} />
          </dl>
          <section><h2>{x.ficha.objetivo || 'Sin objetivo escrito'}</h2><p className="suave">{x.ficha.fase[0]!.toUpperCase() + x.ficha.fase.slice(1)}, nivel {x.ficha.nivel}. Contigo desde el {corta(x.ficha.alta)}. {u ? `Última sesión: ${u.nombre}, ${hace(u.fecha)}.` : 'Sin sesiones todavía.'}</p>{x.ficha.limitaciones && <p>{x.ficha.limitaciones}</p>}</section>
          {objs.length > 0 && <Objetivos x={x} objs={objs} />}
          <section className="pila"><header><h2>Notas privadas</h2><p className="suave chica">No aparecen en su app. Si pide una copia de sus datos, van incluidas.</p></header>
            <form className="fila" onSubmit={(e) => { e.preventDefault(); if (nota.trim()) void d.guardar('nota', nuevoId(), x.id, { texto: nota.trim(), at: new Date().toISOString() }).then((ok) => { if (ok) ponN('') }) }}><input className="entrada crece" aria-label="Nota nueva" placeholder="Apunta algo" maxLength={3000} value={nota} onChange={(e) => ponN(e.target.value)} /><button className="boton chico" disabled={!nota.trim()}>Guardar</button></form>
            {libres(x).length > 0 && <ul className="lista">{libres(x).map((n) => <li key={n.id} className="fila" style={{ padding: '10px 0' }}><span className="crece">{n.texto}<br /><span className="suave chica">{corta(n.at.slice(0, 10))}</span></span><button type="button" className="enlace" onClick={() => void d.borrar('nota', n.id)}>Borrar</button></li>)}</ul>}
          </section>
        </div>
      </div>
    </Lamina>
  )
}
