import { delDia } from '../dominio/deporte/agenda.ts'
import { useState } from 'react'
import { dietaDe, macros, pesos, previsto } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
import { modoDia } from '../dominio/nutricion.ts'
import type { Dieta } from '../dominio/tipos.ts'
import { Foto } from '../ui/Foto.tsx'
import { useSujeto } from '../ui/contexto.tsx'

/** El plan vigente, un día cada vez: se comparan los siete por sus calorías y se lee el elegido sin desplazarse */
export function MenuActivo({ dieta }: { dieta: Dieta }) {
  const { d, x } = useSujeto(), [id, elegir] = useState(() => dietaDe(dieta, x.rutina?.contenido ?? null, hoy(), delDia(x, hoy()))?.id), q = dieta.dias.find((t) => t.id === id) ?? dieta.dias[0]
  if (!q) return null
  const m = previsto(dieta, q, d.alimentos), modo = modoDia(dieta, q), kg = pesos(x.dias).at(-1)?.v
  return (
    <section className="pila">
      <h2>{q.libre ? 'Su día libre' : modo === 'cerrada' ? 'Lo que tiene puesto' : modo === 'flexible' ? 'Su objetivo, dieta flexible' : 'Su objetivo, dieta híbrida'}</h2>
      {dieta.dias.length > 1 && <div className="zonas menu-dias" role="group" aria-label="Día del menú">{dieta.dias.map((t) => <button key={t.id} type="button" aria-pressed={t === q} onClick={() => elegir(t.id)}>{t.nombre}<span className="num">{t.libre && !t.meta ? 'Libre' : num(previsto(dieta, t, d.alimentos).kcal, 0)}</span></button>)}</div>}
      {q.libre && <p className="suave">Come lo que elija y lo apunta.{q.meta ? '' : ' Sin objetivo de calorías.'}</p>}
      {(!q.libre || q.meta) && <dl className="datos menudos cuatro">{([['Calorías', m.kcal, 'kcal'], ['Proteína', m.p, 'g'], ['Hidratos', m.h, 'g'], ['Grasa', m.g, 'g']] as const).map(([t, v, u], i) => <div key={t} className="dato"><dt>{t}</dt><dd>{num(v, 0)}<small> {u}</small></dd>{kg ? <dd className="suave chica num por-kilo">{num(v / kg, i ? 1 : 0)} {u} por kilo</dd> : null}</div>)}</dl>}
      <ul className="comidas">{(modo === 'flexible' ? [] : q.comidas).map((c) => <li key={c.id}><Foto c={c} /><div><p className="fila entre"><b>{c.nombre}</b><span className="suave chica num fijo">{c.hora}</span></p>
        {c.items.length ? <ul>{c.items.map((i, k) => { const a = d.alimentos.get(i.alimentoId); return <li key={k} className="fila entre"><span>{a?.nombre}</span><span className="num fijo">{num(i.gramos, 0)} g</span></li> })}</ul> : <p className="suave chica">{modo === 'cerrada' ? 'Comida libre.' : 'A su elección, dentro del objetivo.'}</p>}
        {c.items.length > 0 && <p className="suave chica num">{num(macros(c.items, d.alimentos).kcal, 0)} kcal, {num(macros(c.items, d.alimentos).p, 0)} g de proteína</p>}</div></li>)}</ul>
    </section>
  )
}
