import { useState, useSyncExternalStore } from 'react'
import { alCambiar, hayPropuesta, instalada, proponer, sistema, type Sistema } from './instalar.ts'
import { Dialogo, Segmento } from './piezas.tsx'

const PASOS: Record<Sistema, string[]> = {
  ios: ['Abre SAYAGO en Safari.', 'Toca Compartir, el cuadrado con una flecha hacia arriba. Si no lo ves, está dentro del botón de los tres puntos.', 'Baja y elige «Añadir a pantalla de inicio». Si aparece «Abrir como app web», déjalo activado.', 'Toca «Añadir» y abre SAYAGO desde su icono.', 'Entra con tu correo y tu contraseña: en iPhone la app instalada no comparte la sesión con Safari.'],
  android: ['Abre SAYAGO en Chrome.', 'Toca el menú de los tres puntos, arriba a la derecha.', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio» y confirma.', 'Abre SAYAGO desde su icono.'],
  ordenador: ['Abre SAYAGO en Chrome o Edge.', 'Pulsa el icono de instalar, a la derecha de la barra de direcciones.', 'En Mac con Safari: menú Archivo, «Añadir al Dock».'],
}
const NOMBRES = [['ios', 'iPhone'], ['android', 'Android'], ['ordenador', 'Ordenador']] as const
export function Pasos({ cerrar }: { cerrar: () => void }) {
  const [s, pon] = useState<Sistema>(sistema)
  return <Dialogo titulo="Instalar SAYAGO" cerrar={cerrar}><Segmento nombre="Sistema" v={s} op={NOMBRES} alCambiar={pon} />{s!=='ordenador'&&<div className="tarjeta fila entre" aria-hidden="true"><strong>{s==='ios'?'↑ Compartir':'⋮ Menú'}</strong><span>→</span><strong>{s==='ios'?'⊞ Añadir':'↓ Instalar'}</strong></div>}<ol className="guia">{PASOS[s].map((p) => <li key={p}>{p}</li>)}</ol></Dialogo>
}
const useInstalar = () => { const hay = useSyncExternalStore(alCambiar, hayPropuesta), [ve, pon] = useState(false); return { hay, ve, pon, pulsar: async () => { if (!hay || !(await proponer())) pon(!hay) } } }
/** Sección de Ajustes */
export function SeccionInstalar() {
  const { hay, ve, pon, pulsar } = useInstalar()
  return <section className="pila junta"><h2>App en tu móvil</h2>{instalada() ? <p className="suave">Ya la estás usando instalada.</p> : <><p className="suave">Se abre a pantalla completa desde su icono y guarda tus series aunque no haya cobertura.</p><button type="button" className="boton lleno" onClick={() => void pulsar()}>{hay ? 'Instalar SAYAGO' : 'Cómo instalarla'}</button></>}{ve && <Pasos cerrar={() => pon(false)} />}</section>
}
/** Recordatorio en Hoy: solo en móvil sin instalar, y no vuelve si se descarta */
export function AvisoInstalar() {
  const { hay, ve, pon, pulsar } = useInstalar(), [no, ponNo] = useState(() => localStorage.getItem('sayago-sin-instalar') === '1')
  if (no || instalada() || sistema() === 'ordenador') return null
  return <section className="tarjeta pila junta"><h2>Instala SAYAGO en tu móvil</h2><p className="suave">Se abre desde su icono, a pantalla completa y también sin cobertura.</p><div className="fila"><button type="button" className="boton chico" onClick={() => void pulsar()}>{hay ? 'Instalar' : 'Cómo hacerlo'}</button><button type="button" className="enlace" onClick={() => { localStorage.setItem('sayago-sin-instalar', '1'); ponNo(true) }}>Ahora no</button></div>{ve && <Pasos cerrar={() => pon(false)} />}</section>
}
