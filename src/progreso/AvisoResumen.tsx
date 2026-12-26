import { lazy, Suspense, useMemo, useState } from 'react'
import { hoy } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { cerradas } from './calculo.ts'
import { tramoDe } from './periodos.ts'
import './progreso.css'
const Resumido = lazy(() => import('./Resumen.tsx').then((m) => ({ default: m.Resumido }))), CLAVE = 'sayago-resumen-visto:'
/** Los cinco primeros días del mes, el resumen del anterior espera en Hoy hasta que se abre. Con menos de cuatro días entrenados no hay nada que contar. */
export function AvisoResumen() {
  const { x } = useSujeto(), ref = hoy(), tr = tramoDe('mes', 1, ref), [abre, pon] = useState(false), [visto, ponV] = useState(() => { try { return localStorage.getItem(CLAVE + x.id) === tr.desde } catch { return false } })
  const n = useMemo(() => new Set(cerradas(x.sesiones, tr.hasta).filter((s) => s.fecha >= tr.desde).map((s) => s.fecha)).size, [x.sesiones, tr.desde, tr.hasta]), toca = +ref.slice(8) <= 5 && n >= 4 && !visto
  if (!toca && !abre) return null
  return <>{toca && <button type="button" className="abre-historia" data-son="abre" onClick={() => { pon(true); ponV(true); try { localStorage.setItem(CLAVE + x.id, tr.desde) } catch { /* volverá a salir */ } }}><span><b>Tu {tr.nombre.toLowerCase()}</b><span className="suave chica">{n} días entrenados, en un resumen para ver y compartir</span></span><i aria-hidden /></button>}{abre && <Suspense fallback={null}><Resumido de="mes" atras={1} cerrar={() => pon(false)} /></Suspense>}</>
}
