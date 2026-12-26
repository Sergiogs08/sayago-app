import type { Expediente } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra } from '../ui/piezas.tsx'
import { alCerrar } from './calculo.ts'
import type { Premio } from './Gloria.tsx'
import './progreso.css'

/** Lo que se celebra a pantalla completa al terminar: los trofeos y el nivel. Los puntos de cada día van sin ruido. */
export const premiosDe = (x: Expediente, s: Expediente['sesiones'][number]): Premio[] => { const b = alCerrar(x, s, hoy()); return b ? [...b.trofeos.map((t): Premio => ({ tipo: 'trofeo', t })), ...(b.nivel ? [{ tipo: 'nivel', nivel: b.nivel, en: b.en, dias: b.dias } as Premio] : [])] : [] }
export function AlCerrar({ s }: { s: Expediente['sesiones'][number] }) {
  const { x } = useSujeto(), b = alCerrar(x, s, hoy()); if (!b) return null
  return <section className="pila junta"><div className="fila entre"><h2>+{num(b.xp, 0)} puntos</h2><span className="suave">Nivel {b.nivel ?? b.antes.nivel}</span></div><Barra pct={b.en / 10} /><p className="suave chica">{b.racha > 1 ? `${b.racha} semanas seguidas. ` : ''}{b.trofeos.length ? `Al cerrar ganas ${b.trofeos.map((t) => t.nombre).join(' y ')}.` : b.nivel ? 'Al cerrar subes de nivel.' : ''}</p></section>
}
