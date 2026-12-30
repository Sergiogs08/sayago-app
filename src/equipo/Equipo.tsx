import { normalizar, señalesUnicas } from './radar.ts'
import './radar.css'
import './clientes.css'
import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { explicar, llamar, servidor } from '../datos/servidor.ts'
import { adherencia, avisos, enSemana, ritmoPeso, semanaDe, signo, type Expediente } from '../dominio/analisis.ts'
import { finBloque } from '../dominio/bloque.ts'
import { corta, hoy, hace, sumar } from '../dominio/fechas.ts'
import { useMarco } from '../ui/contexto.tsx'
import { FormResponsable, useResponsable } from '../ui/Privacidad.tsx'
import { Dialogo, Lamina } from '../ui/piezas.tsx'

export { RUTA } from './Analisis.tsx'
interface Invitacion { id: string; nombre: string; caduca: string; usada: string | null }

export function Equipo() {
  const [buscar,filtrar]=useState('')
  const d = useDatos(), ref = hoy(), { avisar } = useMarco(), real = d.modo === 'servidor', [invita, ponI] = useState(false), [invs, ponInvs] = useState<Invitacion[]>([]), [n, otra] = useState(0)
  useEffect(() => { if (!real) return; let v = true; void servidor().then((c) => c.from('invitaciones').select('id,nombre,caduca,usada').is('usada', null).order('creada', { ascending: false })).then(({ data }) => { if (v && data) ponInvs(data as Invitacion[]) }, () => {}); return () => { v = false } }, [real, n, d.clientes.length])
  const ps = d.pendientesMios
  const suyos = (id: string) => ps.filter(p => p.atletaId === id)
  const [orden, ordenar] = useState<Orden>('nombre')
  const xs = d.atletas.map((x) => { const p = suyos(x.id)[0], a = señalesUnicas(avisos(x, d.ejercicios, ref), suyos(x.id))[0]; return fila(x, p?.que ?? a?.titulo ?? '', p ? 1000 + p.urgencia : a ? 1 : 0, d.noLeidos(x.id), ref) })
  const lista = xs.filter(({x})=>normalizar(x.ficha.nombre).includes(normalizar(buscar))).sort((a, b) => COMPARA[orden](a, b) || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre, 'es'))
  const [resp, ponResp] = useResponsable(d.modo)
  const espera = d.clientes.filter((c) => !c.consiente), entrenan = xs.filter((q) => enSemana(q.x.sesiones, semanaDe(ref)).some((s) => s.fin)).length
  const anular = async (i: Invitacion) => { try { await llamar('anular_invitacion', { invitacion: i.id }); otra(n + 1); avisar('Invitación anulada.') } catch (e) { avisar(explicar(e)) } }
  const cab = <header className="cab-pagina"><div><h1>{xs.length ? 'Clientes' : espera.length || invs.length ? 'Esperando a tus clientes' : 'Tu equipo empieza aquí'}</h1><p className="suave">{xs.length ? `${xs.length} ${xs.length === 1 ? 'atleta' : 'atletas'}. ${!entrenan ? 'Nadie ha entrenado todavía' : `${entrenan} ya ${entrenan === 1 ? 'ha entrenado' : 'han entrenado'}`} esta semana.` : espera.length || invs.length ? 'En cuanto entren y den su permiso, podrás prepararles la rutina y la dieta.' : 'Invita a tu primer cliente: recibirá un enlace para crear su cuenta.'}</p></div><div className="acciones-pagina"><button type="button" className={xs.length ? 'boton' : 'boton principal'} onClick={() => ponI(true)}>Invitar cliente</button></div></header>
  const vacio = !xs.length, dentro = <div className="pila ancha">
      {!vacio && cab}
      {!vacio && <section className="pila" aria-label="Clientes"><label className="campo busca-cliente"><span className="oculto">Buscar cliente</span><input type="search" value={buscar} onChange={e=>filtrar(e.target.value)} placeholder="Buscar por nombre"/></label>
          {!lista.length ? <p role="status">Ningún cliente coincide.</p> : <div className="clientes"><div className="cli-fila cli-cab" role="group" aria-label="Ordenar">{COLS.map(([k, tx]) => <button key={k} type="button" data-k={k} aria-pressed={orden === k} onClick={() => ordenar(k)}>{tx}</button>)}</div>
            <ul>{lista.map((q) => <Uno key={q.x.id} f={q} />)}</ul></div>}</section>}
          {(espera.length > 0 || invs.length > 0) && <section><h2>Por entrar</h2><ul className="lista">
            {espera.map((c) => <li key={c.id} className="fila-boton"><span className="crece"><b>{c.nombre}</b><br /><span className="suave chica">Tiene cuenta, pero no ha dado su permiso o lo ha retirado. No puedes ver sus datos.</span></span></li>)}
            {invs.map((i) => { const cad = i.caduca < new Date().toISOString(); return <li key={i.id} className="fila-boton"><span className="crece"><b>{i.nombre}</b><br /><span className="suave chica">{cad ? 'Invitación caducada' : `Invitación válida hasta el ${new Date(i.caduca).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}</span></span><button type="button" className="boton chico" onClick={() => void anular(i)}>{cad ? 'Quitar' : 'Anular'}</button></li> })}
          </ul></section>}
      </div>, dialogos = <>{invita && resp === null && d.modo === 'servidor' ? <Dialogo titulo="Antes de invitar" cerrar={() => ponI(false)}><p>Tus clientes tienen que saber quién responde de sus datos. Rellénalo una vez; lo puedes cambiar en Ajustes.</p><FormResponsable r={null} listo={ponResp} /></Dialogo> : invita && <Invitar cerrar={() => { ponI(false); otra(n + 1) }} />}</>
  return <Lamina titulo="Clientes" ancho={1760}>{vacio ? <div className="pila ancha">{cab}{!espera.length && !invs.length && <ol className="primeros arranque">{([['Invita a tu primer cliente', 'Le das un enlace y crea su cuenta. Hasta que dé su permiso, no ves sus datos.', <button key="a" type="button" className="enlace" onClick={() => ponI(true)}>Invitar</button>], ['Ten a punto tu biblioteca', `Ya trae ${d.ejercicios.size} ejercicios. Añade los que uses y no estén.`, <Link key="b" href="/biblioteca" className="enlace">Abrir</Link>], ['Trae su plan o créalo', 'Desde tu Excel o a mano. No ve nada hasta que lo apruebes.', null]] as const).map(([t, q, a], i) => <li key={t} className={i ? '' : 'sigue'}><i>{i + 1}</i><span className="crece"><b>{t}</b><span className="suave chica">{q}</span></span>{a}</li>)}</ol>}{dentro}</div> : dentro}{dialogos}</Lamina>
}
type Orden = 'atender' | 'nombre' | 'entreno' | 'cumple' | 'peso' | 'plan'
const COLS: readonly [Orden, string][] = [['nombre', 'Nombre'], ['atender', 'Qué le pasa'], ['entreno', 'Último entreno'], ['cumple', 'Cumple'], ['peso', 'Peso por semana'], ['plan', 'Fin de rutina']]
interface FilaCliente { x: Expediente; sin: number; que: string; peso: number; ult: string; pct: number | null; ritmo: number | null; fin: string | null; urge: boolean }
const fila = (x: Expediente, que: string, peso: number, sin: number, ref: string): FilaCliente => { const r = x.rutina, fin = r?.hasta ?? (r && finBloque(r.contenido)) ?? null
  return { x, sin, que, peso, ult: x.sesiones.filter((s) => s.fin).at(-1)?.fecha ?? '', pct: adherencia(x, ref)?.pct ?? null, ritmo: ritmoPeso(x, ref)?.pct ?? null, fin, urge: !r || (!!fin && fin <= sumar(ref, 7) && !x.siguiente) } }
/** De menos a más lo que pide atención; sin dato, al final */
const COMPARA: Record<Orden, (a: FilaCliente, b: FilaCliente) => number> = { nombre: () => 0, atender: (a, b) => b.peso - a.peso, entreno: (a, b) => a.ult.localeCompare(b.ult), cumple: (a, b) => (a.pct ?? 999) - (b.pct ?? 999), peso: (a, b) => (a.ritmo ?? 999) - (b.ritmo ?? 999), plan: (a, b) => (a.x.rutina ? a.fin ?? '9' : '0').localeCompare(b.x.rutina ? b.fin ?? '9' : '0') }
function Uno({ f: { x, sin, que, ult, pct, ritmo, fin, urge } }: { f: FilaCliente }) {
  const ref = hoy()
  return <li><Link href={`/equipo/${x.id}`} className="cli-fila"><span className="cli-quien"><span><b>{x.ficha.nombre}</b><span className="suave chica">{mayus(x.ficha.fase)}</span></span>{sin > 0 && <b className="cuenta" aria-label={`${sin} sin leer`}>{sin}</b>}</span>
    <span className="cli-que">{que || <span className="suave">Al día</span>}</span><span className="num" data-t="Entrenó">{ult ? hace(ult, ref) : <span className="suave">Todavía no</span>}</span><span className="num" data-t="Cumple">{pct === null ? <span className="suave">–</span> : `${pct} %`}</span><span className="num" data-t="Peso">{ritmo === null ? <span className="suave">–</span> : `${signo(ritmo, 1)} %`}</span><span className="num" data-t="Rutina">{!x.rutina ? <span className="oro">Sin rutina</span> : fin ? <span className={urge ? 'oro' : undefined}>{corta(fin)}</span> : <span className="suave">Sin fecha</span>}</span></Link></li>
}

export const FASES = ['volumen', 'definición', 'mantenimiento', 'preparación', 'aprendizaje'] as const, NIVELES_ = ['principiante', 'intermedio', 'avanzado', 'competición'] as const
export const mayus = (s: string) => s[0]!.toUpperCase() + s.slice(1)
/** El código viaja detrás de la almohadilla del enlace, así no queda en ningún servidor */
function Invitar({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), [nombre, ponN] = useState(''), [fase, ponF] = useState<string>('volumen'), [nivel, ponL] = useState<string>('intermedio'), [codigo, ponC] = useState(''), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  if (d.modo === 'demo') return <Dialogo titulo="Invitar cliente" cerrar={cerrar}><p>En la demostración no se crean cuentas. Con tu cuenta, aquí obtienes un enlace para cada cliente: vale una vez y caduca a los 7 días.</p></Dialogo>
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
