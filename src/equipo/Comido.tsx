import { useState } from 'react'
import { cambiosDe, comido, dietaEn } from '../dominio/analisis.ts'
import { balance, modoDe, modoDia, objetivo } from '../dominio/nutricion.ts'
import { DIAS, diaSemana, corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { cuantoDe } from '../atleta/Diario.tsx'
import { Grafico } from '../graficos/Graficos.tsx'
import { useSujeto } from '../ui/contexto.tsx'
import { Pliega } from '../ui/vista.tsx'

/** Lo que el atleta ha comido de verdad en los últimos 14 días, frente a lo previsto */
export function Comido() {
  const { d, x } = useSujeto(), h = hoy(), [abierto, abrir] = useState<string | null>(null), [todos, ponT] = useState(false)
  const ds = Array.from({ length: 14 }, (_, i) => sumar(h, -i)).map((f) => ({ f, ...comido(x, f, d.alimentos) })).filter((q) => q.hay)
  if (!ds.length) return <div className="pliegas"><Pliega t="Lo que ha comido" q="Nada registrado en los últimos 14 días."><p className="suave">En cuanto marque una comida o apunte algo, sale aquí.</p></Pliega></div>
  const cerr = ds.filter((q) => q.f < h), suelto = (p: (typeof ds)[number]['plan'], f: string) => modoDia(dietaEn(x, f)?.contenido, p) !== 'cerrada' || !p, libre = !x.dieta || modoDe(x.dieta.contenido) !== 'cerrada' || cerr.every((q) => suelto(q.plan, q.f)), sem = balance(x, h, d.alimentos), libres = ds.flatMap((q) => q.extras).filter((e) => e.libre).length, media = cerr.length ? cerr.reduce((a, q) => a + q.total.kcal, 0) / cerr.length : 0
  return (
    <div className="pliegas"><Pliega t="Lo que ha comido" enAncho q={<>{cerr.length ? `Media de ${num(media, 0)} kcal en ${cerr.length} ${cerr.length === 1 ? 'día' : 'días'} con registro. ` : ''}{libres ? `${libres} ${libres === 1 ? 'comida libre' : 'comidas libres'} en 14 días.` : ''}</>}>
      {libre && sem.media && <><dl className="datos menudos cuatro">{([['Calorías', 'kcal', 'kcal'], ['Proteína', 'p', 'g'], ['Hidratos', 'h', 'g'], ['Grasa', 'g', 'g']] as const).map(([t, k, u]) => <div key={t} className="dato"><dt>{t}</dt><dd>{num(sem.media![k], 0)}<small> {u}</small></dd>{sem.meta && <dd className="suave chica num por-kilo">de {num(sem.meta[k], 0)}</dd>}</div>)}</dl><p className="suave num">Media de la semana. Ha apuntado {sem.con} de {sem.de} días{sem.meta ? `: ${sem.kcalBien} en sus calorías y ${sem.protBien} en su proteína` : ''}. Los días sin apuntar no cuentan como cero.</p></>}
      <Grafico que="calorias" />
      <ul className="lista">{(todos ? ds : ds.slice(0, 5)).map(({ f, plan, extras, hechas, total }) => { const prev = objetivo(x, f, d.alimentos)?.meta.kcal ?? 0, ab = abierto === f, libre = suelto(plan, f); return (
        <li key={f}><button type="button" className="fila-boton" aria-expanded={ab} onClick={() => abrir(ab ? null : f)}><span className="crece"><b>{f === h ? 'Hoy' : `${DIAS[diaSemana(f) - 1]} ${corta(f)}`}</b>{extras.some((e) => e.libre) && <span className="pastilla libre">Libre</span>}<br /><span className="suave chica">{[plan && !libre ? `${hechas.length} de ${plan.comidas.length} comidas` : hechas.length ? `${hechas.length} del plan` : '', extras.length ? libre ? `${extras.length} ${extras.length === 1 ? 'cosa apuntada' : 'cosas apuntadas'}` : `${extras.length} fuera del plan` : ''].filter(Boolean).join(', ')}</span></span><span className="num fijo" style={{ textAlign: 'right' }}><b>{num(total.kcal, 0)}</b>{prev ? <span className="suave chica"><br />de {num(prev, 0)} kcal</span> : ' kcal'}</span></button>
          {ab && <div className="pila junta detalle"><p className="suave num">{num(total.p, 0)} g de proteína, {num(total.h, 0)} de hidratos, {num(total.g, 0)} de grasa.</p>
            {plan && !libre && <p>{plan.comidas.map((c) => `${c.nombre}: ${hechas.includes(c) ? 'hecha' : extras.some((e) => e.comidaId === c.id) ? 'comió otra cosa' : 'sin marcar'}`).join('. ')}.</p>}
            {(() => { const q = plan ? cambiosDe(plan, x.dias.find((o) => o.fecha === f), d.alimentos) : []; return q.length > 0 && <p className="chica"><b>Alternativas usadas.</b> {q.join('. ')}.</p> })()}
            {extras.length > 0 && <ul className="ingredientes">{extras.map((e) => <li key={e.id} className="fila entre"><span>{e.nombre}<span className="suave chica num"> {cuantoDe(e, d.alimentos)}</span>{e.libre ? <span className="suave chica"> libre</span> : ''}</span><span className="num fijo">{num(e.kcal, 0)} kcal</span></li>)}</ul>}</div>}</li>) })}</ul>
      {ds.length > 5 && !todos && <button type="button" className="enlace" onClick={() => ponT(true)}>Ver los {ds.length} días</button>}
    </Pliega></div>
  )
}
