import { useMemo } from 'react'
import { hoy } from '../dominio/fechas.ts'
import { useDatos } from '../datos/almacen.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { agua, calorias, constancia, equipo, fuerza, medidas, pesoSemanal, volumen } from './datos.ts'
import { Relieve } from './Relieve.tsx'

const HACER = { constancia, fuerza, calorias, peso: pesoSemanal, volumen, agua, medidas } as const
const GIRO = { constancia: -0.55, fuerza: 0.62, calorias: -0.42, peso: -0.42, volumen: 0.6, agua: -0.42, medidas: 0.6 }, ALTO = { constancia: 340, fuerza: 350, calorias: 280, peso: 280, volumen: 350, agua: 280, medidas: 350 }
/** Gráfico 3D del atleta abierto. Sin datos suficientes no aparece. */
export function Grafico({ que }: { que: keyof typeof HACER }) {
  const { d, x, soyPreparador } = useSujeto(), f = hoy(), q = useMemo(() => {
    const r = que === 'constancia' ? constancia(x, d.ejercicios, f) : que === 'peso' ? pesoSemanal(x, f) : que === 'agua' ? agua(x, f) : que === 'medidas' ? medidas(x) : que === 'calorias' ? calorias(x, d.alimentos, f) : HACER[que](x, d.ejercicios, f)
    return r && soyPreparador ? { ...r, titulo: { constancia: 'Constancia', fuerza: 'Evolución de la fuerza', calorias: 'Calorías de cada día', peso: 'Peso, semana a semana', volumen: 'Volumen por grupo', agua: 'Agua de cada día', medidas: 'Cambio de cada medida' }[que], leyenda: r.leyenda?.map(([m, t]): [0 | 1 | 2, string] => [m, t.replace(/^Tus? (.)/, (_, c: string) => c.toUpperCase())]) } : r
  }, [que, x, d.ejercicios, d.alimentos, f, soyPreparador])
  return q && <Relieve datos={q} giro={GIRO[que]} alto={ALTO[que]} />
}
export function GraficoEquipo() { const d = useDatos(), f = hoy(), xs = d.atletas, q = useMemo(() => equipo(xs, f), [xs, f]); return q && <Relieve datos={q} giro={0.6} alto={380} /> }
