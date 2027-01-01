import { useEffect, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { enlaceDe } from '../datos/invitacion.ts'
import { explicar, llamar, servidor } from '../datos/servidor.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Confirmar, Dialogo } from '../ui/piezas.tsx'
import { Qr } from '../ui/Qr.tsx'
import { FASES, mayus, NIVELES_ } from './Equipo.tsx'

interface Invitacion { id: string; nombre: string; caduca: string; creada: string; abierta?: string | null; enviada?: string | null; renovada?: string | null }
interface Hecha { id: string; codigo: string; caduca: string; nombre: string }
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }), pila = (n: string) => n.trim().split(' ')[0]!
const mensaje = (h: Hecha) => `Hola, ${pila(h.nombre)}. Ya tienes tu sitio en SAYAGO, la app con la que vamos a trabajar. Ábrelo desde el móvil y te guía paso a paso:\n${enlaceDe(h.codigo)}\n\nEs solo para ti, vale una vez y caduca el ${fecha(h.caduca)}. Si te atascas, escríbeme.`

/** Nuevo cliente: lo básico, y sale su enlace con el mensaje escrito, el QR y todo para mandarlo. El enlace no lleva su nombre ni ninguna contraseña. */
export function NuevoCliente({ cerrar, de }: { cerrar: () => void; /** una invitación renovada: directa a compartir */ de?: Hecha }) {
  const d = useDatos(), [nombre, ponN] = useState(''), [fase, ponF] = useState<string>('volumen'), [nivel, ponL] = useState(''), [sexo, ponS] = useState(''), [meta, ponM] = useState(''), [h, ponH] = useState<Hecha | null>(de ?? null), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  if (d.modo === 'demo') return <Dialogo titulo="Nuevo cliente" cerrar={cerrar}><p>En la demostración no se crean cuentas. Con la tuya, aquí sale un enlace para cada cliente, con el mensaje de WhatsApp ya escrito y un código QR. Vale una vez y caduca a los 7 días.</p></Dialogo>
  if (h) return <Compartir h={h} cerrar={cerrar} />
  const crea = async () => {
    if (ocupado) return; ponO(true); ponE(''); const n = nombre.trim(), ficha = { fase, ...(nivel && { nivel }), ...(sexo && { sexo }), ...(meta.trim() && { objetivo: meta.trim() }) }
    try { ponH({ ...await llamar<{ id: string; codigo: string; caduca: string }>('nueva_invitacion', { nombre: n, ficha }), nombre: n }) }
    catch (x) { if ((x as { code?: string }).code !== 'PGRST202') { ponE(explicar(x)); ponO(false); return } try { ponH({ id: '', codigo: await llamar<string>('crear_invitacion', { nombre: n, ficha }), caduca: new Date(Date.now() + 7 * 864e5).toISOString(), nombre: n }) } catch (y) { ponE(explicar(y)); ponO(false) } }
  }
  return <Dialogo titulo="Nuevo cliente" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void crea() }}>
    <label className="campo"><span>Nombre</span><input value={nombre} onChange={(e) => ponN(e.target.value)} maxLength={80} required autoFocus autoComplete="off" /></label>
    <label className="campo"><span>Qué busca, si ya lo sabes</span><input value={meta} onChange={(e) => ponM(e.target.value)} maxLength={200} autoComplete="off" placeholder="También lo cuenta en el cuestionario" /></label>
    <div className="rejilla"><label className="campo"><span>Fase</span><select value={fase} onChange={(e) => ponF(e.target.value)}>{FASES.map((f) => <option key={f} value={f}>{mayus(f)}</option>)}</select></label><label className="campo"><span>Nivel</span><select value={nivel} onChange={(e) => ponL(e.target.value)}><option value="">Sin decidir</option>{NIVELES_.map((f) => <option key={f} value={f}>{mayus(f)}</option>)}</select></label><label className="campo"><span>Sexo</span><select value={sexo} onChange={(e) => ponS(e.target.value)}><option value="">Sin elegir</option><option value="hombre">Chico</option><option value="mujer">Chica</option></select></label></div>
    {error && <p className="error" role="alert">{error}</p>}<button className="boton principal lleno" disabled={!nombre.trim() || ocupado}>Crear su enlace</button></form></Dialogo>
}
function Compartir({ h, cerrar }: { h: Hecha; cerrar: () => void }) {
  const { avisar } = useMarco(), [qr, ponQr] = useState(false), [dicha, ponD] = useState(false), t = mensaje(h)
  const marca = async (si: boolean) => { ponD(si); if (h.id) await llamar('marcar_invitacion', { invitacion: h.id, si }).catch((e) => { ponD(!si); avisar(explicar(e)) }) }
  const copia = async () => { try { await navigator.clipboard.writeText(enlaceDe(h.codigo)); avisar('Enlace copiado.') } catch { avisar('No se ha podido copiar. Mantén pulsado el enlace.') } }
  return <Dialogo titulo={`Enlace para ${pila(h.nombre)}`} cerrar={cerrar}><div className="pila">
    <a className="boton principal lleno" href={`https://wa.me/?text=${encodeURIComponent(t)}`} target="_blank" rel="noreferrer">Mandar por WhatsApp</a>
    <div className="fila"><button type="button" className="boton crece" onClick={() => void copia()}>Copiar enlace</button><button type="button" className="boton crece" aria-expanded={qr} onClick={() => ponQr(!qr)}>{qr ? 'Ocultar QR' : 'Ver QR'}</button></div>
    {qr && <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}><Qr de={enlaceDe(h.codigo)} t={`Código QR de ${h.nombre}`} /><p className="suave chica">Que lo escanee con la cámara de su móvil.</p></div>}
    <p className="codigo pozo chica">{enlaceDe(h.codigo).replace(/^https?:\/\//, '')}</p>
    <label className="marcar"><input type="checkbox" checked={dicha} onChange={(e) => void marca(e.target.checked)} /><i /><span>Ya se lo he mandado</span></label>
    <p className="suave chica">Vale una sola vez y caduca el {fecha(h.caduca)}. Por seguridad, al cerrar esto no se puede volver a ver: si se pierde, crea uno nuevo desde «Por entrar».</p></div></Dialogo>
}
/** Las que siguen abiertas, con lo que se sabe de cada una */
export function PorEntrar({ n, otra }: { n: number; otra: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [xs, pon] = useState<Invitacion[]>([]), [nueva, ponNueva] = useState<Hecha | null>(null), [quita, ponQ] = useState<Invitacion | null>(null)
  useEffect(() => {
    if (d.modo !== 'servidor') return; let v = true
    const lee = async () => { const c = await servidor(), q = (que: string) => c.from('invitaciones').select(que).is('usada', null).order('creada', { ascending: false }); let r = await q('id,nombre,caduca,creada,abierta,enviada,renovada'); if (r.error) r = await q('id,nombre,caduca,creada'); if (v && r.data) pon(r.data as unknown as Invitacion[]) }
    void lee().catch(() => {}); return () => { v = false }
  }, [d.modo, n, d.clientes.length])
  const renueva = async (i: Invitacion) => { try { ponNueva({ ...await llamar<{ id: string; codigo: string; caduca: string }>('renovar_invitacion', { invitacion: i.id }), nombre: i.nombre }) } catch (e) { avisar(explicar(e)) } }
  const espera = d.clientes.filter((c) => !c.consiente); if (!xs.length && !espera.length) return null
  return <section><h2>Por entrar</h2><ul className="lista">
    {espera.map((c) => <li key={c.id} className="fila-boton"><span className="crece"><b>{c.nombre}</b><br /><span className="suave chica">Tiene cuenta, pero no ha dado su permiso o lo ha retirado. No puedes ver sus datos.</span></span></li>)}
    {xs.map((i) => { const cad = i.caduca < new Date().toISOString(), que = cad ? `Caducó el ${fecha(i.caduca)}${i.abierta ? '. Llegó a abrirla' : ''}` : i.abierta ? `Abrió el enlace el ${fecha(i.abierta)}, sin activar la cuenta` : i.enviada ? `Se la mandaste el ${fecha(i.enviada)}. Sin abrir` : 'Sin abrir. No consta que se la hayas mandado'
      return <li key={i.id} className="neg-fila"><span className="crece"><b>{i.nombre}</b><br /><span className="suave chica">{que}{!cad && `. Vale hasta el ${fecha(i.caduca)}`}.</span></span><button type="button" className="boton chico" onClick={() => void renueva(i)}>Enlace nuevo</button><button type="button" className="boton chico" aria-label={`Revocar la invitación de ${i.nombre}`} onClick={() => ponQ(i)}>Revocar</button></li> })}
  </ul>
    {nueva && <NuevoCliente de={nueva} cerrar={() => { ponNueva(null); otra() }} />}
    {quita && <Confirmar titulo="Revocar la invitación" texto={`El enlace de ${quita.nombre} deja de valer en este momento. Puedes crear otro cuando quieras.`} boton="Revocar" cerrar={() => ponQ(null)} hacer={async () => { try { await llamar('anular_invitacion', { invitacion: quita.id }); ponQ(null); otra(); avisar('Invitación revocada.') } catch (e) { avisar(explicar(e)) } }} />}
  </section>
}
