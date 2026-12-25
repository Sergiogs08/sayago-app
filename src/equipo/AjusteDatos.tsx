import { useMemo, useState } from 'react'
import { signo } from '../dominio/analisis.ts'
import { ajusteDieta, aplicaAjuste } from '../dominio/copiloto.ts'
import { hoy, num } from '../dominio/fechas.ts'
import type { Dieta } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Dato } from '../ui/piezas.tsx'

const TIT = { 'faltan-datos': 'Todavía no se puede calcular', 'sin-cumplir': 'Primero, cumplirla', 'en-ritmo': 'No la toques', ajustar: 'Toca ajustar', limite: 'No bajes más' }
/** La cuenta que el preparador haría con la hoja delante: lo que come, lo que le hace al peso y qué cambiar. Deja el borrador hecho; aprobar es cosa suya. */
export function AjusteDatos({ dieta, crear }: { dieta: Dieta; crear: (d: Dieta, motivo: string) => void }) {
  const { d, x } = useSujeto(), a = useMemo(() => ajusteDieta(x, d.alimentos, hoy()), [x, d.alimentos]), [como, ver] = useState(false)
  const pr = useMemo(() => a?.delta ? aplicaAjuste(dieta, a.delta, d.alimentos) : null, [a, dieta, d.alimentos])
  if (!a) return null
  return <section className="tarjeta pila ajuste-datos" data-estado={a.estado}>
    <header><h2>{TIT[a.estado]}</h2><p className="suave">{a.texto}</p></header>
    {a.mantiene && <dl className="datos menudos"><Dato t="Come de media" v={num(a.come!, 0)} u="kcal" /><Dato t="Su peso" v={signo(a.ritmo!.kg, 2)} u="kg/sem" /><Dato t="No se movería con" v={num(Math.round(a.mantiene.kcal / 10) * 10, 0)} u="kcal" /><Dato t="Plan de ahora" v={num(a.plan!, 0)} u="kcal" /></dl>}
    {pr && Math.abs(pr.delta) >= 40 && <button type="button" className="boton principal lleno" onClick={() => crear(pr.dieta, `Ajuste de ${signo(Math.round(pr.delta / 10) * 10, 0)} kcal al día en los hidratos: el peso iba a ${signo(a.ritmo!.pct, 2)} % por semana.`)}>Preparar el borrador con {signo(Math.round(pr.delta / 10) * 10, 0)} kcal</button>}
    {a.mantiene && <><button type="button" className="enlace" aria-expanded={como} onClick={() => ver(!como)}>{como ? 'Ocultar la cuenta' : 'De dónde sale'}</button>{como && <p className="suave chica">Con sus pesos y comidas apuntadas de las tres últimas semanas: lo que come menos lo que ha cambiado su peso, a 7.700 kcal por kilo. Puede bailar {num(Math.round(a.mantiene.mas / 10) * 10, 0)} kcal arriba o abajo, y más si se deja comidas sin apuntar o retiene líquidos. El cambio va solo a los hidratos; proteína y grasa se quedan igual.</p>}</>}
  </section>
}
