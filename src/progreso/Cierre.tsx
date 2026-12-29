import { series, ultimaVez } from '../dominio/analisis.ts'
import type { Ejercicios, Expediente } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra } from '../ui/piezas.tsx'
import { alCerrar } from '../arena/cierre.ts'
import { enPalabras, type Medalla } from '../arena/forja.ts'
import type { Premio } from './Gloria.tsx'
import './progreso.css'

/** De cada familia, solo la más alta: subir tres escalones de golpe es una alegría, no tres */
const altas = (ms: Medalla[]) => [...new Map(ms.map((m) => [m.familia.id, m])).values()]
/** Lo que se celebra a pantalla completa al terminar: jefe vencido, medallas y nivel. Los puntos de cada día van sin ruido, y nunca salen más de tres pantallas seguidas. */
export const premiosDe = (x: Expediente, ej: Ejercicios, s: Expediente['sesiones'][number]): Premio[] => {
  const b = alCerrar(x, ej, s, hoy()); if (!b) return []
  const nivel: Premio[] = b.nivel ? [{ tipo: 'nivel', nivel: b.nivel, en: b.en, dias: b.dias }] : []
  return [...[...b.jefes.map((j): Premio => ({ tipo: 'jefe', j })), ...altas(b.medallas).filter((m) => m.familia.id !== 'jefes').map((m): Premio => ({ tipo: 'medalla', m }))].slice(0, 3 - nivel.length), ...nivel]
}
export function AlCerrar({ s }: { s: Expediente['sesiones'][number] }) {
  const { x, d } = useSujeto(), b = alCerrar(x, d.ejercicios, s, hoy()); if (!b) return null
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
    <p>{s.previstas>hechas.length?'Quedaron series pendientes. Anota el motivo para tu preparador. No necesitas compensarlas hoy.':'Sesión completada. Deja una nota si necesitas revisar alguna carga.'}</p><div className="fila entre"><h2>{b.xp > 0 ? `+${num(b.xp, 0)} puntos` : 'Semana completa'}</h2><span className="suave">Nivel {b.nivel ?? b.antes.nivel}</span></div><Barra pct={b.en / 10} />
    {b.semana && b.semana.de > 0 && <p className="chica">{b.semana.hechos >= b.semana.de ? 'Ya has cumplido tu semana. Lo que venga después no suma más: ahora toca descansar.' : `${b.semana.hechos} de ${b.semana.de} días de tu plan esta semana.`}</p>}
    {b.placa && <p className="chica">{b.placa.tipo.nombre} pierde una placa. {b.placa.rotas} de {b.placa.de}.</p>}
    <p className="suave chica">{[...b.jefes.map((j) => `Vences a ${j.tipo.nombre}.`), b.medallas.length ? `Al cerrar ganas ${altas(b.medallas).map((m) => `${m.nombre} (${enPalabras(m)})`).join(' y ')}.` : b.nivel ? 'Al cerrar subes de nivel.' : ''].join(' ').trim()}</p></section>
}
