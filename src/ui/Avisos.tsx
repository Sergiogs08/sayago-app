import { useEffect, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import { activarAvisos, estadoAvisos, quitarAvisos, type EstadoAvisos } from './avisosMovil.ts'
import { useMarco } from './contexto.tsx'

function useAvisos() {
  const d = useDatos(), { avisar } = useMarco(), [e, pon] = useState<EstadoAvisos>(d.modo === 'demo' ? 'sin-servidor' : 'cargando'), [ocupado, ponO] = useState(false)
  useEffect(() => { if (d.modo === 'demo') return; let vivo = true; void estadoAvisos().catch(() => 'no-puede' as const).then((q) => { if (vivo) pon(q) }); return () => { vivo = false } }, [d.modo])
  const hacer = async (f: () => Promise<EstadoAvisos>) => { ponO(true); try { const q = await f(); pon(q); if (q === 'si') avisar('Avisos activados en este móvil.') } catch (x) { avisar(explicar(x)) } finally { ponO(false) } }
  return { e, ocupado, activar: () => hacer(activarAvisos), quitar: () => hacer(async () => { await quitarAvisos(); return 'no' }), prep: d.usuario.rol === 'preparador' }
}
const QUE = (prep: boolean) => prep ? 'Cuando un cliente te escriba, envíe su revisión o rellene el cuestionario.' : 'Cuando tu preparador te escriba, te conteste o te prepare una rutina o una dieta.'
/** Sección de Ajustes */
export function SeccionAvisos() {
  const { e, ocupado, activar, quitar, prep } = useAvisos(); if (e === 'cargando' || e === 'sin-servidor') return null
  return <section className="pila junta"><h2>Avisos en este móvil</h2><p className="suave">{e === 'instalar' ? 'En iPhone solo llegan con SAYAGO instalada. Instálala, ábrela desde su icono y vuelve aquí.' : e === 'no-puede' ? 'Este navegador no puede recibirlos. Prueba con la app instalada.' : e === 'bloqueado' ? 'Los tienes bloqueados. Actívalos en los ajustes del móvil, en las notificaciones de SAYAGO o del navegador.' : `${QUE(prep)} Nunca llevan datos de salud ni el texto del mensaje.`}</p>
    {e === 'no' && <button type="button" className="boton lleno" disabled={ocupado} onClick={() => void activar()}>Activar avisos</button>}{e === 'si' && <button type="button" className="boton lleno" disabled={ocupado} onClick={() => void quitar()}>Dejar de recibirlos</button>}</section>
}
/** Propuesta en la portada: una sola vez, y no vuelve si se descarta */
export function ProponerAvisos() {
  const { e, ocupado, activar, prep } = useAvisos(), [no, ponNo] = useState(() => localStorage.getItem('sayago-sin-avisos') === '1')
  if (no || e !== 'no') return null
  return <section className="tarjeta pila junta"><h2>¿Te avisamos?</h2><p className="suave">{QUE(prep)}</p><div className="fila"><button type="button" className="boton chico" disabled={ocupado} onClick={() => void activar()}>Activar avisos</button><button type="button" className="enlace" onClick={() => { localStorage.setItem('sayago-sin-avisos', '1'); ponNo(true) }}>Ahora no</button></div></section>
}
