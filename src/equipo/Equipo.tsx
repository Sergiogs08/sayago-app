import { Jornada } from './Jornada.tsx'
import {Agenda} from './Planificacion.tsx'
import { agrupar, normalizar, señalesUnicas } from './radar.ts'
import './radar.css'
import { SeccionAvisos } from '../ui/Avisos.tsx'
import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { explicar, llamar, servidor } from '../datos/servidor.ts'
import { avisos, enSemana, semanaDe, type Aviso, type Expediente } from '../dominio/analisis.ts'
import { hoy, hace } from '../dominio/fechas.ts'
import { Mini } from '../escena/Escena.tsx'
import { IDS_MUSCULO } from '../dominio/tipos.ts'
import { oroSemana } from '../escena/oro.ts'
import { useMarco } from '../ui/contexto.tsx'
import { FormResponsable, useResponsable } from '../ui/Privacidad.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { GraficoEquipo } from '../graficos/Graficos.tsx'
import { Dialogo, Lamina } from '../ui/piezas.tsx'

export const RUTA: Record<Aviso['ir'], string> = { revisiones: 'revision', rutina: 'rutina', dieta: 'dieta', progreso: 'progreso', historial: 'progreso/historial', ficha: 'ficha', tareas: 'tareas', seguimiento: 'seguimiento' }
interface Invitacion { id: string; nombre: string; caduca: string; usada: string | null }

export function Equipo({clientes=false}:{clientes?:boolean}) {
  const [buscar,filtrar]=useState('')
  const [vista,cambiar]=useState('todos')
  const d = useDatos(), ref = hoy(), { avisar } = useMarco(), real = d.modo === 'servidor', [invita, ponI] = useState(false), [invs, ponInvs] = useState<Invitacion[]>([]), [n, otra] = useState(0)
  useEffect(() => { if (!real) return; let v = true; void servidor().then((c) => c.from('invitaciones').select('id,nombre,caduca,usada').is('usada', null).order('creada', { ascending: false })).then(({ data }) => { if (v && data) ponInvs(data as Invitacion[]) }, () => {}); return () => { v = false } }, [real, n, d.clientes.length])
  const ps = d.pendientesMios
  const suyos = (id: string) => ps.filter(p => p.atletaId === id)
  const xs = d.atletas.map(x => ({x,a:señalesUnicas(avisos(x,d.ejercicios,ref),suyos(x.id))}))
  const mal = xs.filter(q => q.a.length).sort((p,q)=>q.a[0]!.peso-p.a[0]!.peso)
  const lista = xs.filter(({x})=>normalizar(x.ficha.nombre).includes(normalizar(buscar))).sort((a,b)=>a.x.ficha.nombre.localeCompare(b.x.ficha.nombre,'es'))
  const revisiones=ps.filter(p=>p.clase==='revision')
  const grupos=agrupar(vista==='revision'?revisiones:ps)
  const filtros=[['todos','Pendientes',ps.length],['revision','Revisiones',revisiones.length],['avisos','Señales',mal.length]] as const
  const [resp, ponResp] = useResponsable(d.modo)
  const espera = d.clientes.filter((c) => !c.consiente), entrenan = xs.filter((q) => enSemana(q.x.sesiones, semanaDe(ref)).some((s) => s.fin)).length
  const anular = async (i: Invitacion) => { try { await llamar('anular_invitacion', { invitacion: i.id }); otra(n + 1); avisar('Invitación anulada.') } catch (e) { avisar(explicar(e)) } }
  const cab = <header className="fila entre envuelve"><div><h1>{xs.length ? 'Clientes' : espera.length || invs.length ? 'Esperando a tus clientes' : 'Tu equipo empieza aquí'}</h1><p className="suave">{xs.length ? `${xs.length} ${xs.length === 1 ? 'atleta' : 'atletas'}. ${!entrenan ? 'Nadie ha entrenado todavía' : `${entrenan} ya ${entrenan === 1 ? 'ha entrenado' : 'han entrenado'}`} esta semana.` : espera.length || invs.length ? 'En cuanto entren y den su permiso, podrás prepararles la rutina y la dieta.' : 'Invita a tu primer cliente: recibirá un enlace para crear su cuenta.'}</p></div><button type="button" className="boton" onClick={() => ponI(true)}>Invitar cliente</button></header>
  // La estatua del equipo: la media de lo que cada atleta lleva entrenado esta semana. Sin atletas todavía, entera de oro.
  const oros = xs.map(({ x }) => oroSemana(x, d.ejercicios, ref)), oro = Object.fromEntries(IDS_MUSCULO.map((m) => [m, Math.round(oros.reduce((s, o) => s + (o[m] ?? 0), 0) / (oros.length || 1) * 100) / 100]))
  return (
    <Lamina titulo={clientes?"Clientes":"Radar"} ancho={1180} alto={xs.length ? 32 : 66} pose={xs.length ? { giro: 22, y: 1.04, alto: 1.24, oro } : { giro: 22, y: 0.9, alto: 1.56, lleno: 1 }} etiqueta={xs.length ? 'Lo que ha entrenado tu equipo esta semana, resaltado' : 'Figura'} portada={xs.length && !clientes ? <header><h1>Radar</h1><p>{entrenan} de {xs.length} han entrenado esta semana</p></header> : cab}>
      <div className="pila ancha">
        {!!xs.length && !clientes && <>
          <Jornada/>
          {ps[0]&&ps[0].clase!=='revision'&&<Link className="boton principal lleno" href={ps[0].ir}>Otro pendiente · {ps[0].quien}</Link>}
          <details className="tarjeta sg-estudio"><summary>Mesa de revisión · {xs.length} clientes</summary>
            <table><caption>Semana en curso · prioridad por pendientes</caption>
            <thead><tr><th>Atleta</th><th>Sesiones cerradas</th><th>Siguiente acción</th><th>Accesos</th></tr></thead>
            <tbody>{[...xs].sort((a,b)=>{const orden=(id:string)=>{const i=ps.findIndex(p=>p.atletaId===id);return i<0?Infinity:i};return orden(a.x.id)-orden(b.x.id)}).map(({x})=>{
              const p=ps.find(t=>t.atletaId===x.id),url='/equipo/'+x.id
              return <tr key={x.id}><th scope="row"><Link href={url}>{x.ficha.nombre}</Link></th>
              <td>{enSemana(x.sesiones,semanaDe(ref)).filter(s=>s.fin&&s.fecha<=ref).length}</td>
              <td>{p?<Link href={p.ir}>{p.que}</Link>:'Sin pendientes'}</td>
              <td><Link href={url+'/seguimiento'}>Progreso</Link> · <Link href={url+'/mensajes'}>Chat</Link></td></tr>
            })}</tbody></table>
          </details>
          <Agenda/>
          <details className="radar-mas tarjeta"><summary>Mis notificaciones</summary><SeccionAvisos /></details>
          <div className="radar-filtros" role="group" aria-label="Filtrar radar">
            {filtros.map(([k,t,n])=><button type="button" key={k} aria-pressed={vista===k} onClick={()=>cambiar(k)}><strong>{n}</strong>{t}</button>)}
          </div>
          {vista!=='avisos' && <section key={vista} aria-label="Pendiente de mí">
            {grupos.length ? <ul className="lista pendientes">{grupos.map(([p,...resto])=>p && <li key={p.atletaId} data-clase={p.clase}>
              <Link href={p.ir} className="fila-boton"><span className="crece"><b>{p.quien}</b><br/>{p.que}<br/><span className="suave chica">{p.detalle}</span></span><Trazo n="delante"/></Link>
              {!!resto.length && <details className="radar-mas"><summary>{resto.length} más de {p.quien}</summary>{resto.map(t=><Link className="fila-boton" key={t.id} href={t.ir}><span>{t.que}<br/><span className="suave chica">{t.detalle}</span></span><Trazo n="delante"/></Link>)}</details>}
            </li>)}</ul> : <p role="status">{vista==='revision'?'No quedan revisiones por responder.':'Sin tareas pendientes.'}</p>}
          </section>}
          {vista==='avisos' && !mal.length && <p role="status">Sin señales adicionales.</p>}
        {vista==="avisos" && mal.length > 0 && <section className="pila"><header><h2>{mal.length===1?"1 cliente con señales":mal.length+" clientes con señales"}</h2><p className="suave">Estancamientos, fatiga, adherencia y peso fuera de lo previsto.</p></header><ul className="equipo">{mal.map(({ x, a }) => <li key={x.id} className="tarjeta pila junta"><Link href={`/equipo/${x.id}`} className="fila" style={{ textDecoration: 'none' }}><Mini oro={oroSemana(x, d.ejercicios, ref)} /><span className="crece"><h2>{x.ficha.nombre}</h2><span className="suave chica">{mayus(x.ficha.fase)}, nivel {x.ficha.nivel}</span></span>{d.noLeidos(x.id) > 0 && <b className="cuenta" aria-label={`${d.noLeidos(x.id)} mensajes sin leer`}>{d.noLeidos(x.id)}</b>}</Link>
          <ul className="cambios">{a.slice(0, 2).map((v) => <li key={v.clave+v.titulo}><Link href={`/equipo/${x.id}/${RUTA[v.ir]}`} style={{ textDecoration: 'none' }}><b>{v.titulo}.</b> <span className="suave">{v.detalle}</span></Link></li>)}</ul>{a.length > 2 && <Link href={`/equipo/${x.id}`} className="enlace" style={{ minHeight: 36 }}>{a.length - 2 === 1 ? 'Un aviso más' : `${a.length - 2} avisos más`}</Link>}</li>)}</ul></section>}
          <Link className="boton lleno" href="/equipo/nutricion">Nutrición del equipo</Link>
          <details className="radar-mas"><summary>Actividad semanal del equipo</summary><GraficoEquipo /></details>

        </>}
        {(clientes || !xs.length) && <>
          {!!xs.length && <><label className="campo"><span>Buscar cliente</span><input type="search" value={buscar} onChange={e=>filtrar(e.target.value)} placeholder="Nombre o apellido"/></label>
          {!lista.length && <p role="status">Ningún cliente coincide.</p>}
          <ul className="lista">{lista.map(({x,a})=><Uno key={x.id} x={x} sin={d.noLeidos(x.id)} falta={[suyos(x.id)[0]?.que || a[0]?.titulo || 'Al día']}/>)}</ul></>}
          {(espera.length > 0 || invs.length > 0) && <section><h2>Por entrar</h2><ul className="lista">
            {espera.map((c) => <li key={c.id} className="fila-boton"><span className="crece"><b>{c.nombre}</b><br /><span className="suave chica">Tiene cuenta, pero no ha dado su permiso o lo ha retirado. No puedes ver sus datos.</span></span></li>)}
            {invs.map((i) => { const cad = i.caduca < new Date().toISOString(); return <li key={i.id} className="fila-boton"><span className="crece"><b>{i.nombre}</b><br /><span className="suave chica">{cad ? 'Invitación caducada' : `Invitación válida hasta el ${new Date(i.caduca).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}</span></span><button type="button" className="boton chico" onClick={() => void anular(i)}>{cad ? 'Quitar' : 'Anular'}</button></li> })}
          </ul></section>}
        </>}
      </div>
      {invita && resp === null && d.modo === 'servidor' ? <Dialogo titulo="Antes de invitar" cerrar={() => ponI(false)}><p>Tus clientes tienen que saber quién responde de sus datos. Rellénalo una vez; lo puedes cambiar en Ajustes.</p><FormResponsable r={null} listo={ponResp} /></Dialogo> : invita && <Invitar cerrar={() => { ponI(false); otra(n + 1) }} />}
    </Lamina>
  )
}
const Uno = ({ x, sin, falta }: { x: Expediente; sin: number; falta?: string[] }) => { const d = useDatos(), u = x.sesiones.filter((s) => s.fin).at(-1); return <li><Link href={`/equipo/${x.id}`} className="fila-boton"><Mini oro={oroSemana(x, d.ejercicios, hoy())} /><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{mayus(x.ficha.fase)}. {u ? `Entrenó ${hace(u.fecha)}` : 'Aún no ha entrenado'}</span>{falta && <><br /><span className="chica">{falta.join('. ')}.</span></>}</span>{sin > 0 && <b className="cuenta">{sin}</b>}</Link></li> }

export const FASES = ['volumen', 'definición', 'mantenimiento', 'preparación', 'aprendizaje'] as const, NIVELES_ = ['principiante', 'intermedio', 'avanzado', 'competición'] as const
export const mayus = (s: string) => s[0]!.toUpperCase() + s.slice(1)
/** El código viaja detrás de la almohadilla del enlace, así no queda en ningún servidor */
function Invitar({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), [nombre, ponN] = useState(''), [fase, ponF] = useState<string>('volumen'), [nivel, ponL] = useState<string>('intermedio'), [codigo, ponC] = useState(''), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  if (d.modo === 'demo') return <Dialogo titulo="Invitar cliente" cerrar={cerrar}><p>En la demostración no se crean cuentas. Con la app conectada a Supabase, aquí obtienes un enlace para cada cliente: vale una vez y caduca a los 7 días.</p></Dialogo>
  if (codigo) return <Dialogo titulo={`Enlace para ${nombre.trim().split(' ')[0]}`} cerrar={cerrar}><Codigo tipo="invitacion" codigo={codigo} texto={`Hola, ${nombre.trim().split(' ')[0]}. Crea tu cuenta en SAYAGO con este enlace. Vale una vez y caduca en 7 días.`} /><p className="suave chica">Vale una sola vez y caduca en 7 días. Cuando cierres esta ventana no se podrá volver a ver: si se pierde, anúlalo y crea otro.</p></Dialogo>
  return <Dialogo titulo="Invitar cliente" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (ocupado) return; ponO(true); ponE(''); llamar<string>('crear_invitacion', { nombre: nombre.trim(), ficha: { fase, nivel } }).then(ponC).catch((x) => { ponE(explicar(x)); ponO(false) }) }}>
    <label className="campo"><span>Nombre</span><input value={nombre} onChange={(e) => ponN(e.target.value)} maxLength={80} required autoFocus autoComplete="off" /></label>
    <div className="rejilla"><label className="campo"><span>Fase</span><select value={fase} onChange={(e) => ponF(e.target.value)}>{FASES.map((f) => <option key={f} value={f}>{mayus(f)}</option>)}</select></label><label className="campo"><span>Nivel</span><select value={nivel} onChange={(e) => ponL(e.target.value)}>{NIVELES_.map((f) => <option key={f} value={f}>{mayus(f)}</option>)}</select></label></div>
    {error && <p className="error" role="alert">{error}</p>}<button className="boton principal lleno" disabled={!nombre.trim() || ocupado}>Crear enlace</button></form></Dialogo>
}
export function Codigo({ tipo, codigo, texto }: { tipo: 'invitacion' | 'acceso'; codigo: string; texto: string }) {
  const { avisar } = useMarco(), url = `${location.origin}/#${tipo}=${codigo}`
  const copiar = async () => { try { await navigator.clipboard.writeText(`${texto}\n${url}`); avisar('Copiado. Pégalo en vuestro chat.') } catch { avisar('No se ha podido copiar. Mantén pulsado el código para copiarlo.') } }
  return <><p className="codigo pozo">{codigo}</p>{'share' in navigator && <button type="button" className="boton principal lleno" onClick={() => void navigator.share({ text: texto, url }).catch(() => {})}>Compartir enlace</button>}<button type="button" className="boton lleno" onClick={() => void copiar()}>Copiar enlace</button></>
}
