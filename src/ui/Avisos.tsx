import { nativa } from '../salud/puente.ts'
import { useEffect, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar, llamar } from '../datos/servidor.ts'
import { activarAvisos, estadoAvisos, quitarAvisos, type EstadoAvisos } from './avisosMovil.ts'
import { useMarco } from './contexto.tsx'

function useAvisos() {
  const d = useDatos(), { avisar } = useMarco(), [e, pon] = useState<EstadoAvisos>(d.modo === 'demo' ? 'sin-servidor' : 'cargando'), [ocupado, ponO] = useState(false)
  useEffect(() => { if (d.modo === 'demo') return; let vivo = true; void estadoAvisos().catch(() => 'no-puede' as const).then((q) => { if (vivo) pon(q) }); return () => { vivo = false } }, [d.modo])
  const hacer = async (f: () => Promise<EstadoAvisos>) => { ponO(true); try { const q = await f(); pon(q); if (q === 'si') avisar('Avisos activados en este móvil.') } catch (x) { avisar(explicar(x)) } finally { ponO(false) } }
  return { e, ocupado, activar: () => hacer(activarAvisos), quitar: () => hacer(async () => { await quitarAvisos(); return 'no' }), prep: d.usuario.rol === 'preparador' }
}
const QUE = (prep: boolean) => prep ? 'Cuando un cliente te escriba, envíe su revisión o rellene el cuestionario.' : 'Cuando tu preparador te escriba o te prepare algo, y al final del día si te queda algo por apuntar.'
/** Sección de Ajustes */
export function SeccionAvisos() {
  const { e, ocupado, activar, quitar, prep } = useAvisos()
  const {avisar}=useMarco(),d=useDatos()
  if(e==='cargando')return <p>Consultando permisos…</p>
  if(e==='sin-servidor')return prep?<p>{d.modo==='demo'?'La demostración no envía notificaciones.':'No se pudo verificar el servicio de avisos. Revisa la conexión y vuelve a entrar.'}</p>:null
  const probar=async()=>{
    try{
      const r=await navigator.serviceWorker.getRegistration()
      if(!r?.active)throw Error()
      await r.showNotification('SAYAGO',{body:'Prueba local de notificaciones.',tag:'sayago-prueba'})
      avisar('Prueba local solicitada. Comprueba el centro de notificaciones.')
    }catch{avisar('No se pudo mostrar la prueba. Revisa los permisos del sistema.')}
  }
  return <section className="pila junta"><h2>Avisos en este móvil</h2><p className="suave">{e === 'instalar' ? 'En iPhone solo llegan con SAYAGO instalada. Instálala, ábrela desde su icono y vuelve aquí.' : e === 'no-puede' ? nativa() ? 'La app instalada desde la tienda todavía no recibe avisos. Tus mensajes te esperan aquí dentro.' : 'Este navegador no puede recibirlos. Prueba con la app instalada.' : e === 'bloqueado' ? 'Los tienes bloqueados. Actívalos en los ajustes del móvil, en las notificaciones de SAYAGO o del navegador.' : `${QUE(prep)} Nunca llevan datos de salud ni el texto del mensaje.`}</p>
    {e === 'no' && <button type="button" className="boton lleno" disabled={ocupado} onClick={() => void activar()}>Activar avisos</button>}{e === 'si' && <button type="button" className="boton lleno" disabled={ocupado} onClick={() => void quitar()}>Dejar de recibirlos</button>}{e==='si'&&prep&&<><button type="button" className="boton lleno" onClick={()=>void probar()}>Probar en este dispositivo</button><p className="suave chica">La prueba comprueba la visualización local. La entrega desde el servidor se verifica al recibir un aviso real.</p></>}{e === 'si' && !prep && <Cierre />}</section>
}
const HORAS = ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30']
/** El recordatorio de la noche: solo llega si falta algo, y a la hora que cada uno elija */
function Cierre() {
  const { avisar } = useMarco(), [v, pon] = useState<{ activo: boolean; hora: string } | null>(null)
  useEffect(() => { let vivo = true; void llamar<{ activo: boolean; hora: string }>('recordatorio').then((q) => { if (vivo) pon(q) }, () => {}); return () => { vivo = false } }, [])
  if (!v) return null
  const fija = async (hora: string) => { const antes = v, q = hora ? { activo: true, hora } : { ...v, activo: false }; pon(q); try { await llamar('fijar_recordatorio', { ...q, zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid' }); avisar(hora ? `Te avisaremos a las ${hora} si queda algo por apuntar.` : 'Sin recordatorio por la noche.') } catch (x) { pon(antes); avisar(explicar(x)) } }
  return <label className="campo"><span>Recordatorio si te queda algo por apuntar</span><select value={v.activo ? v.hora : ''} onChange={(q) => void fija(q.target.value)}><option value="">No recordar</option>{(HORAS.includes(v.hora) ? HORAS : [...HORAS, v.hora].sort()).map((h) => <option key={h} value={h}>A las {h}</option>)}</select></label>
}
/** Propuesta en la portada: una sola vez, y no vuelve si se descarta */
export function ProponerAvisos() {
  const { e, ocupado, activar, prep } = useAvisos(), [no, ponNo] = useState(() => localStorage.getItem('sayago-sin-avisos') === '1')
  if (no || e !== 'no') return null
  return <section className="tarjeta pila junta"><h2>¿Te avisamos?</h2><p className="suave">{QUE(prep)}</p><div className="fila"><button type="button" className="boton chico" disabled={ocupado} onClick={() => void activar()}>Activar avisos</button><button type="button" className="enlace" onClick={() => { localStorage.setItem('sayago-sin-avisos', '1'); ponNo(true) }}>Ahora no</button></div></section>
}
