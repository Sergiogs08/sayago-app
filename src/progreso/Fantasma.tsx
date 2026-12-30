import { useMemo, useState } from 'react'
import { cargaDe, textoSerie, type Expediente } from '../dominio/analisis.ts'
import { corta, num } from '../dominio/fechas.ts'
import type { Ejercicio, Serie } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Segmento } from '../ui/piezas.tsx'
import { cerradas, fantasma, historia, marcador, paraGanar, type Duelo, type Fila, type Modo } from './calculo.ts'
import './progreso.css'

const DICE: Record<Duelo, string> = { gana: 'Ganada', pierde: 'Por debajo', igual: 'Igual', distinto: 'Más apretada' }
const MODOS = [['ultima', 'Último día'], ['mejor', 'Mejor día']] as const
/** Contra quién se corre: el historial hasta esta sesión, sin ella */
export const useFantasma = (x: Expediente, ej: Ejercicio, s: Expediente['sesiones'][number]) => useMemo(() => historia(cerradas(x.sesiones.filter((q) => q.id !== s.id && (q.fecha < s.fecha || (q.fecha === s.fecha && q.inicio < s.inicio))), s.fecha), ej, x).filas, [x.sesiones, x.dias, ej, s.id, s.fecha, s.inicio]) // eslint-disable-line
/** Pista con las series del fantasma (contorno) y las de hoy (llenas), a la misma escala */
function Pista({ f, hoy, c, ej, va }: { f: Serie[]; hoy: Serie[]; c: ReturnType<typeof cargaDe>; ej: Ejercicio; /** serie que toca ahora */ va?: number }) {
  const fuerza = (s: Serie) => { const k = c.de(s.kg); return k > 0 ? k * (1 + s.reps / 30) : s.reps }, todas = [...f, ...hoy], alto = Math.max(...todas.map(fuerza)), bajo = Math.min(...todas.map(fuerza)), h = (s: Serie) => 52 + 48 * (alto - bajo < 1e-6 ? 1 : (fuerza(s) - bajo) / (alto - bajo)), n = Math.max(f.length, hoy.length), m = marcador({ fecha: '', series: f }, hoy, c)
  return <ol className="pista-fantasma">{Array.from({ length: n }, (_, i) => { const a = f[i], b = hoy[i], q = m.series[i]; return <li key={i} data-va={i === va || undefined} aria-label={`Serie ${i + 1}. ${a ? `Fantasma, ${textoSerie(a, ej)}. ` : ''}${b ? `Hoy, ${textoSerie(b, ej)}. ${q ? DICE[q] : ''}` : ''}`}><span className="carril">{a && <i className="el" style={{ height: h(a) + '%' }} />}{b && <i className={'yo ' + (q ?? 'extra')} style={{ height: h(b) + '%' }} />}</span><b className="num">{b ? `${num(b.kg, 1)}×${b.reps}` : '–'}</b><span className="suave num">{a ? `${num(a.kg, 1)}×${a.reps}` : ''}</span></li> })}</ol>
}
/** En el entreno: la carrera en marcha y lo que hace falta para ganarle la siguiente serie */
export function EnCarrera({ minimo,maximo,margen,sesion, ej, kg, hechas, va, descarga }: { minimo:number;maximo:number|null;margen:number; sesion: Expediente['sesiones'][number]; ej: Ejercicio; kg: number | null; hechas: Serie[]; va: number; descarga?: boolean }) {
  const { x } = useSujeto(), filas = useFantasma(x, ej, sesion), [modo, pon] = useState<Modo>('ultima'), f = fantasma(filas, modo), c = cargaDe(x, ej), mias = hechas.filter((q) => q.ejercicioId === ej.id)
  if (!f) return null
  const m = marcador(f, mias, c), a = f.series[va], falta = a && kg !== null ? paraGanar(a, kg, c) : null, sig = descarga ? 'Semana de descarga: hoy no se compite. El fantasma está solo de referencia.' : !a ? mias.length ? '' : null : falta === null ? `En esta serie hizo ${textoSerie(a, ej)}. Con el peso que tienes puesto no se puede comparar.` : maximo===null||falta>maximo||falta<minimo||a.rir===null||a.rir<margen ? 'Toma la serie anterior como referencia. Respeta las repeticiones y el RIR de tu pauta.' : `Para ganarle esta serie: ${textoSerie({ kg: kg!, reps: falta }, ej)}${a.rir !== null ? `, sin bajar de RIR ${a.rir}` : ''}.`
  const lider = !m.hechas ? '' : m.gana > m.pierde ? 'Vas por delante' : m.gana < m.pierde ? 'Va por delante de ti' : 'Vais iguales'
  return <section className="pila fantasma"><header><h2>Supera tu marca{lider && `. ${lider}`}</h2><p className="suave chica">Tú, el {corta(f.fecha)}{m.hechas > 0 && m.reps !== 0 ? `. ${m.reps > 0 ? `Le sacas ${m.reps}` : `Te saca ${-m.reps}`} ${Math.abs(m.reps) === 1 ? 'repetición' : 'repeticiones'}` : ''}.</p></header>
    <Segmento nombre="Contra quién" v={modo} op={MODOS} alCambiar={pon} />
    <Pista f={f.series} hoy={mias} c={c} ej={ej} va={descarga ? undefined : va} />{sig && <p>{sig}</p>}</section>
}
/** En el historial: el último día frente al anterior o al mejor */
export function DueloPasado({ filas, ej }: { filas: Fila[]; ej: Ejercicio }) {
  const { x, soyPreparador: suyo } = useSujeto(), [modo, pon] = useState<Modo>('ultima'), hoy = filas.at(-1), f = fantasma(filas.slice(0, -1), modo), c = cargaDe(x, ej); if (!hoy || !f) return null
  const m = marcador(f, hoy.filas, c), t = m.gana > m.pierde ? `${suyo ? 'Mejora' : 'Le ganas'} ${m.gana} de ${m.hechas}` : m.gana < m.pierde ? `${suyo ? 'Empeora' : 'Te gana'} ${m.pierde} de ${m.hechas}` : 'Empate', dis = m.series.includes('distinto')
  return <section className="pila fantasma"><header><h2>Tú contra ti. {t}</h2><p className="suave chica">El {corta(hoy.fecha)} contra el {corta(f.fecha)}{m.reps ? `. ${m.reps > 0 ? '+' : '−'}${Math.abs(m.reps)} ${Math.abs(m.reps) === 1 ? 'repetición' : 'repeticiones'}` : ''}.</p></header><Segmento nombre="Contra quién" v={modo} op={MODOS} alCambiar={pon} /><Pista f={f.series} hoy={hoy.filas} c={c} ej={ej} />{m.series.some((q, i) => q === 'gana' && f.series[i]!.kg === hoy.filas[i]!.kg && f.series[i]!.reps === hoy.filas[i]!.reps) && <p className="suave chica">Con el mismo peso y repeticiones, gana la serie que deja más en reserva.</p>}{dis && <p className="suave chica">Las series rayadas salieron con menos reserva: cuentan como más apretadas, no como ganadas.</p>}</section>
}
