import { series, ultimaVez } from '../dominio/analisis.ts'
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
  const { x, d } = useSujeto(), b = alCerrar(x, s, hoy()); if (!b) return null
  const hechas=series(s), anteriores=x.sesiones.filter(q=>q.fin&&!q.traida&&q.fecha<s.fecha&&q.inicio<s.inicio)
  const mejoras=hechas.filter((q,k)=>{
    if(s.traida||q.kg<=0||q.rir==null||q.extra||hechas.findIndex(t=>t.ejercicioId===q.ejercicioId)!==k)return false
    const a=ultimaVez(anteriores,q.ejercicioId)?.series[0]
    return a&&!a.extra&&a.kg===q.kg&&a.rir===q.rir&&q.reps>a.reps&&d.ejercicios.has(q.ejercicioId)&&d.ejercicios.get(q.ejercicioId)?.equipo!=='peso corporal'
  })
  return <section className="pila junta">
    <p><b>Live Coach · automático</b><br/>{mejoras.length>0&&<>Primera serie frente a la sesión anterior, con la misma carga y RIR.</>}</p>
    {mejoras.map(q=>{
      const previa=ultimaVez(anteriores,q.ejercicioId)!.series[0]!
      return <div key={q.id}><b>{d.ejercicios.get(q.ejercicioId)?.nombre} · +{q.reps-previa.reps} rep.</b><p className="chica suave">{q.kg} kg · RIR {q.rir} · {previa.reps} → {q.reps} rep.</p></div>
    })}
    <p>{s.previstas>hechas.length?'Quedaron series pendientes. Anota el motivo para tu preparador. No necesitas compensarlas hoy.':'Sesión completada. Deja una nota si necesitas revisar alguna carga.'}</p><div className="fila entre"><h2>+{num(b.xp, 0)} puntos</h2><span className="suave">Nivel {b.nivel ?? b.antes.nivel}</span></div><Barra pct={b.en / 10} /><p className="suave chica">{b.racha > 1 ? `${b.racha} semanas seguidas. ` : ''}{b.trofeos.length ? `Al cerrar ganas ${b.trofeos.map((t) => t.nombre).join(' y ')}.` : b.nivel ? 'Al cerrar subes de nivel.' : ''}</p></section>
}
