import { useState } from 'react'
import { comido, macrosDia } from '../dominio/analisis.ts'
import { DIAS, diaSemana, corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { medida } from '../atleta/Diario.tsx'
import { Grafico } from '../graficos/Graficos.tsx'
import { useSujeto } from '../ui/contexto.tsx'

/** Lo que el atleta ha comido de verdad en los últimos 14 días, frente a lo previsto */
export function Comido() {
  const { d, x } = useSujeto(), h = hoy(), [abierto, abrir] = useState<string | null>(null), [todos, ponT] = useState(false)
  const ds = Array.from({ length: 14 }, (_, i) => sumar(h, -i)).map((f) => ({ f, ...comido(x, f, d.alimentos) })).filter((q) => q.hay)
  if (!ds.length) return <section><h2>Lo que ha comido</h2><p className="suave">Nada registrado en los últimos 14 días.</p></section>
  const cerr = ds.filter((q) => q.f < h), libres = ds.flatMap((q) => q.extras).filter((e) => e.libre).length, media = cerr.length ? cerr.reduce((a, q) => a + q.total.kcal, 0) / cerr.length : 0
  return (
    <section className="pila junta"><header><h2>Lo que ha comido</h2><p className="suave num">{cerr.length ? `Media de ${num(media, 0)} kcal en ${cerr.length} ${cerr.length === 1 ? 'día' : 'días'} con registro. ` : ''}{libres ? `${libres} ${libres === 1 ? 'comida libre' : 'comidas libres'} en 14 días.` : ''}</p></header>
      <Grafico que="calorias" />
      <ul className="lista">{(todos ? ds : ds.slice(0, 5)).map(({ f, plan, extras, hechas, total }) => { const prev = plan ? macrosDia(plan, d.alimentos).kcal : 0, ab = abierto === f; return (
        <li key={f}><button type="button" className="fila-boton" aria-expanded={ab} onClick={() => abrir(ab ? null : f)}><span className="crece"><b>{f === h ? 'Hoy' : `${DIAS[diaSemana(f) - 1]} ${corta(f)}`}</b>{extras.some((e) => e.libre) && <span className="pastilla libre">Libre</span>}<br /><span className="suave chica">{[plan ? `${hechas.length} de ${plan.comidas.length} comidas` : '', extras.length ? `${extras.length} fuera del plan` : ''].filter(Boolean).join(', ')}</span></span><span className="num fijo" style={{ textAlign: 'right' }}><b>{num(total.kcal, 0)}</b>{prev ? <span className="suave chica"><br />de {num(prev, 0)} kcal</span> : ' kcal'}</span></button>
          {ab && <div className="pila junta detalle"><p className="suave num">{num(total.p, 0)} g de proteína, {num(total.h, 0)} de hidratos, {num(total.g, 0)} de grasa.</p>
            {plan && <p>{plan.comidas.map((c) => `${c.nombre}: ${hechas.includes(c) ? 'hecha' : extras.some((e) => e.comidaId === c.id) ? 'comió otra cosa' : 'sin marcar'}`).join('. ')}.</p>}
            {extras.length > 0 && <ul className="ingredientes">{extras.map((e) => <li key={e.id} className="fila entre"><span>{e.nombre}{e.gramos ? <span className="suave chica num"> {medida(d.alimentos.get(e.alimentoId ?? ''), e.gramos)}</span> : ''}{e.libre ? <span className="suave chica"> libre</span> : ''}</span><span className="num fijo">{num(e.kcal, 0)} kcal</span></li>)}</ul>}</div>}</li>) })}</ul>
      {ds.length > 5 && !todos && <button type="button" className="enlace" onClick={() => ponT(true)}>Ver los {ds.length} días</button>}
    </section>
  )
}
