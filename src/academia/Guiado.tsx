import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'wouter'
import { entra, type Entrada } from './puerta.ts'
import type { Almacen } from '../datos/almacen.ts'
import { apunta, dePropia } from './aprende.ts'
import { pausa, sola } from './progreso.ts'
import { cursoDe, leccion, siguienteDe } from './cursos/indice.ts'
import { recorridoDe } from './pantallas.ts'
import { espera } from './localiza.ts'
import { Recorrido } from './Recorrido.tsx'
import type { Leccion } from './tipos.ts'

/** Une la práctica con el recorrido: qué lección es, qué se guarda del avance y qué viene después */
export function Guiado({ e, real, practica, repone, cerrar }: { e: Entrada; /** la base de verdad: aquí solo se apunta que la lección está hecha */ real: Almacen; practica: boolean; repone: () => Promise<void>; cerrar: () => void }) {
  const [, ir] = useLocation(), yo = real.usuario.id, [libre, ponLibre] = useState(!e.leccion && !e.propia && practica)
  const l = useMemo<Leccion | undefined>(() => e.propia ? dePropia(e.propia) : e.leccion ? leccion(e.leccion) : e.pantalla !== undefined ? recorridoDe(e.pantalla, e.rol) : undefined, [e])
  const inicio = l?.desde ?? (e.rol === 'preparador' ? '/equipo' : '/hoy')
  const [listo, ponListo] = useState(!practica)
  useEffect(() => { if (practica) { ir(inicio); const t = setTimeout(() => ponListo(true), 80); return () => clearTimeout(t) } }, []) // eslint-disable-line
  const reponer = useCallback(async () => { await repone(); ir(inicio); await espera(120) }, [repone, inicio]) // eslint-disable-line
  const avanza = useCallback((k: number) => { if (e.leccion && l) pausa(yo, l.id, k) }, [yo, l]) // eslint-disable-line
  const acaba = useCallback((limpia?: boolean) => { if (!l || e.pantalla !== undefined) return; apunta(real, l, e.tarea); if (limpia && e.leccion) sola(yo, l.id) }, [real, l]) // eslint-disable-line
  if (!listo) return null
  if (libre || !l) return practica ? createPortal(<div className="academia-libre" role="region" aria-label={e.presenta ? 'Presentación' : 'Modo práctica'}><span>{e.presenta ? 'Datos inventados' : 'Práctica'}</span><button type="button" onClick={() => void reponer()}>Empezar de nuevo</button><button type="button" onClick={cerrar}>Salir</button></div>, document.body) : null
  const s = e.leccion ? siguienteDe(l.id) : undefined
  return <Recorrido leccion={l} modo={e.modo ?? 'guia'} paso={e.paso} repone={practica ? reponer : undefined} ir={(r) => ir(r)} alAvanzar={avanza} alAcabar={acaba} cerrar={cerrar}
    siguiente={s && { t: s.t, hacer: () => entra({ leccion: s.id, rol: cursoDe(s.id)!.rol, modo: 'guia' }) }} explorar={practica ? () => ponLibre(true) : undefined} />
}
