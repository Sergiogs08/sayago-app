import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'

const enCampo = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || !!(e.target as HTMLElement).closest?.('input,textarea,select,dialog,[contenteditable]') || !!document.querySelector('dialog[open]')
/** Pasar de una persona a otra sin salir de donde se está: de la dieta de una a la dieta de la siguiente. También con J y K, como en el Radar */
export function OtraPersona({ id, que }: { id: string; /** apartado abierto, que se conserva */ que: string }) {
  const d = useDatos(), [, ir] = useLocation(), xs = useMemo(() => [...d.atletas].sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es')), [d.atletas]), i = xs.findIndex((x) => x.id === id), otra = (k: number) => xs.length > 1 && i >= 0 ? xs[(i + k + xs.length) % xs.length]! : null
  const va = (k: number) => { const x = otra(k); if (x) { sonar('ir'); ir(`/equipo/${x.id}${que ? '/' + que : ''}`) } }, ref = useRef(va); ref.current = va
  useEffect(() => { const f = (e: KeyboardEvent) => { if (enCampo(e)) return; const k = { j: 1, k: -1 }[e.key]; if (k) { e.preventDefault(); ref.current(k) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  if (xs.length < 2) return null
  return <div className="otra-persona"><button type="button" className="icono" aria-label={`Persona anterior, ${otra(-1)?.ficha.nombre}`} title="Anterior (K)" onClick={() => va(-1)}><Trazo n="arriba" /></button><span className="suave chica num solo-ancho">{i + 1} de {xs.length}</span><button type="button" className="icono" aria-label={`Persona siguiente, ${otra(1)?.ficha.nombre}`} title="Siguiente (J)" onClick={() => va(1)}><Trazo n="abajo" /></button></div>
}
const TECLAS: [string, [string, string][]][] = [
  ['En toda la app', [['Ctrl K', 'Ir a una persona, un apartado o un ejercicio'], ['Alt 1 … 6', 'Radar, Clientes, Planificar, Estudio, Mensajes, Negocio'], ['?', 'Esta lista']]],
  ['Radar', [['J  K', 'Siguiente y anterior'], ['E', 'Atender'], ['P', 'Posponer'], ['F', 'Concentrarse en una persona'], ['/', 'Preguntar por tu equipo']]],
  ['Ficha de una persona', [['J  K', 'La siguiente y la anterior, en el mismo apartado'], ['1 … 7', 'Resumen, Entreno, Nutrición, Progreso, Revisiones, Mensajes, Ficha']]],
  ['Revisar seguidas', [['Ctrl Enter', 'Enviar y pasar a la siguiente'], ['R', 'Escribir'], ['J', 'Dejar para luego']]],
  ['Editor de planes', [['Ctrl Z', 'Deshacer']]],
]
const SECCIONES = ['/equipo', '/clientes', '/planificar', '/estudio', '/mensajes', '/negocio']
export function Atajos() {
  const [ab, abrir] = useState(false), [, ir] = useLocation(), va = useRef(ir); va.current = ir
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-6]$/.test(e.code) && !document.querySelector('dialog[open]')) { e.preventDefault(); va.current(SECCIONES[+e.code.slice(5) - 1]!) } else if (e.key === '?' && !enCampo(e)) { e.preventDefault(); abrir(true) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return ab ? <Dialogo titulo="Atajos de teclado" cerrar={() => abrir(false)}>{TECLAS.map(([t, xs]) => <section key={t} className="pila junta"><h3>{t}</h3><dl className="atajos">{xs.map(([k, q]) => <div key={k}><dt>{k.split('  ').map((z) => <kbd key={z}>{z}</kbd>)}</dt><dd>{q}</dd></div>)}</dl></section>)}</Dialogo> : null
}
