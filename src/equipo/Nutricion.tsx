import { Pliega } from '../ui/vista.tsx'
import { useState } from 'react'
import './clientes.css'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { signo } from '../dominio/analisis.ts'
import { corta, DIAS, diaSemana, hoy, num } from '../dominio/fechas.ts'
import { comidaYCuerpo, vistazo, type Vistazo } from '../dominio/ingesta.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'

const MODO: Record<string, string> = { cerrada: 'Dieta cerrada', flexible: 'Flexible', hibrida: 'Híbrida' }
/** Los siete días, cada uno contra su objetivo (la raya). Sin apuntar, un hueco marcado: no es comer cero. */
function Siete({ v }: { v: Vistazo }) {
  const top = Math.max(1.25, ...v.dias.map((d) => d.kcal && d.meta ? d.kcal / d.meta : 0))
  return <span className="siete" role="img" aria-label={v.dias.map((d) => `${DIAS[diaSemana(d.f) - 1]}: ${d.kcal === null ? 'sin apuntar' : `${num(d.kcal, 0)}${d.meta ? ` de ${num(d.meta, 0)}` : ''} kcal`}`).join('. ')}>
    {v.dias.map((d) => <i key={d.f} data-hay={d.kcal !== null || undefined} data-lejos={(d.kcal !== null && d.meta !== null && Math.abs(d.kcal / d.meta - 1) > 0.1) || undefined} style={d.kcal !== null ? { height: `${Math.max(6, (d.meta ? d.kcal / d.meta / top : 0.5) * 100)}%` } : undefined} />)}<b style={{ bottom: `${100 / top}%` }} /></span>
}
/** La alimentación de todos los clientes de un vistazo: primero quien necesita algo */
export function Nutricion() {
  const d = useDatos(), ref = hoy(), xs = d.atletas.map((x) => ({ x, v: vistazo(x, d.alimentos, ref) })).sort((a, b) => b.v.peso - a.v.peso || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre)), bien = xs.filter((q) => q.v.peso <= 10).length
  return <Lamina titulo="Nutrición" ancho={1320}><div className="pila ancha">
    <header><h1>Nutrición</h1><p className="suave">{xs.length ? `Los últimos siete días. ${bien ? `${bien} de ${xs.length} ${bien === 1 ? 'va' : 'van'} en su objetivo.` : 'Nadie va todavía en su objetivo.'}` : 'Cuando tengas clientes, aquí verás qué comen frente a lo previsto.'}</p></header>
    <ul className="lista comensales">{xs.map(({ x, v }) => <li key={x.id}><Link href={`/equipo/${x.id}/dieta`} className="fila-boton"><span className="crece"><b>{x.ficha.nombre}</b><br /><span className={v.peso >= 70 ? 'aviso-n' : 'suave'}>{v.aviso}</span><br /><span className="suave chica num">{[x.dieta ? MODO[v.modo] : '', v.media !== null ? `${num(v.media, 0)}${v.meta ? ` de ${num(v.meta, 0)}` : ''} kcal` : '', v.ritmo !== null ? `peso ${signo(v.ritmo, 1)} % por semana` : ''].filter(Boolean).join(', ')}</span></span><Siete v={v} /></Link></li>)}</ul>
    {xs.length > 0 && <p className="suave chica">La raya es el objetivo de cada día. Las barras marcadas están a menos de un 10 %; las apagadas, más lejos; el punto es un día sin apuntar.</p>}
  </div></Lamina>
}

/** Lo que come y lo que le pasa al cuerpo, con las mismas semanas en todas las filas. Se toca una semana y todas dicen su valor. */
export function ComidaYCuerpo() {
  const { d, x } = useSujeto(), t = comidaYCuerpo(x, d.alimentos, hoy()), [k, ponK] = useState(t.semanas.length - 1); if (t.filas.length < 2) return null
  return <div className="pliegas"><Pliega t="Comida y cuerpo" enAncho q="Calorías, proteína, peso, pasos y kilos movidos, semana a semana."><p className="suave num">Semana del {corta(t.semanas[k]!)}. {t.apuntados[k] ? `${t.apuntados[k]} ${t.apuntados[k] === 1 ? 'día' : 'días'} con comida apuntada.` : 'Sin comida apuntada.'}</p>
    <div className="partitura" role="group" aria-label="Elegir semana">
      {t.filas.map((f) => { const hay = f.v.filter((q): q is number => q !== null), min = Math.min(...hay), max = Math.max(...hay), base = min - Math.max((max - min) * 0.35, max * 0.01), v = f.v[k]; return <div key={f.id}><p><span className="suave">{f.nombre}</span><br /><b className="num">{v === null || v === undefined ? 'Sin dato' : num(v, f.dec)}</b> {v !== null && <span className="suave chica">{f.u}</span>}</p><span className="barritas" aria-hidden="true">{f.v.map((q, i) => <i key={i} data-sel={i === k || undefined} data-hay={q !== null || undefined} style={q === null ? undefined : { height: `${((q - base) / (max - base)) * 100}%` }} />)}</span></div> })}
      <div className="toques">{t.semanas.map((l, i) => <button key={l} type="button" aria-pressed={i === k} aria-label={`Semana del ${corta(l)}: ${t.filas.map((f) => `${f.nombre} ${f.v[i] === null ? 'sin dato' : num(f.v[i]!, f.dec)}`).join(', ')}`} onClick={() => ponK(i)} />)}</div>
    </div>
    <p className="suave chica">Que dos cosas cambien a la vez no quiere decir que una cause la otra. La escala de cada fila empieza cerca de su mínimo, para que se vea el cambio.</p></Pliega></div>
}
