import { num } from '../dominio/fechas.ts'
/** Una barra por repetición: el alto es el recorrido y el color, lo que tardó en subir (más rojo, más lenta) */
export function Barras({ rs, esp, peq }: { rs: { g: number; sube: number }[]; /** recorrido de la técnica, en grados */ esp: number; peq?: boolean }) {
  const min = Math.min(...rs.map((r) => r.sube)), max = Math.max(...rs.map((r) => r.sube), min * 1.6)
  return <ol className={'ojo-barras' + (peq ? ' peq' : '')} aria-label="Repeticiones">{rs.map((r, i) => <li key={i} style={{ ['--h' as string]: Math.max(0.16, Math.min(1.15, r.g / esp) / 1.15).toFixed(3), ['--c' as string]: ((r.sube - min) / (max - min || 1)).toFixed(2) }} title={`${i + 1}: ${Math.round(r.g)}°, ${num(r.sube, 1)} s`}><i /><span className="oculto">{i + 1}: {Math.round(r.g)} grados, {num(r.sube, 1)} segundos subiendo</span></li>)}</ol>
}
