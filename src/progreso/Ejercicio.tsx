import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { propuesta, textoSerie } from '../dominio/analisis.ts'
import { rutinaEn, semanaBloque } from '../dominio/bloque.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra, Dialogo, Segmento } from '../ui/piezas.tsx'
import { aIgualCarga, cerradas, comparar, ESCALA, historia, type Historia } from './calculo.ts'
import { CriterioEjercicio } from './Criterio.tsx'
import { DueloPasado } from './Fantasma.tsx'
import { baremo, escalon, normaDe, pesoEn, rangoDe, RANGOS } from './rangos.ts'
import { Postal } from './Resumen.tsx'
import { eligeSexo, useSexo } from './sexo.ts'
import './progreso.css'

export const Emblema = ({ i, clase = '', grande }: { i: number | string; clase?: string; grande?: boolean }) => <img className={'emblema ' + clase} src={`/rango/${i}${grande ? 'g' : ''}.webp`} alt="" width="260" height="260" decoding="async" onError={(e) => { const m = e.currentTarget; if (grande && m.src.endsWith('g.webp')) m.src = `/rango/${i}.webp` }} />
/** Sin saber con qué baremo comparar no se inventa un rango: se pregunta */
export function EligeBaremo() {
  const { x, base, soyPreparador } = useSujeto(); if (soyPreparador) return <p className="suave">Para darle un rango falta saber con qué baremo comparar. <Link href={base + '/ficha'} className="en-linea">Ponlo en su ficha</Link>.</p>
  return <div className="pila junta"><p>Elige con qué baremo comparar tu fuerza y verás tus rangos.</p><div className="fila"><button type="button" className="boton crece" onClick={() => { eligeSexo(x.id, 'hombre') }}>Hombre</button><button type="button" className="boton crece" onClick={() => { eligeSexo(x.id, 'mujer') }}>Mujer</button></div></div>
}
function Tabla({ ej, cerrar }: { ej: Ejercicio; cerrar: () => void }) {
  const { x } = useSujeto(), s = useSexo(x)!, r = rangoDe(x, ej, s), peso = pesoEn(x.dias, hoy()), t = baremo(ej, s, peso)!, q = normaDe(ej)!, cuerpo = ej.equipo === 'peso corporal'
  return <Dialogo titulo={`Rangos en ${ej.nombre.toLowerCase()}`} cerrar={cerrar}>
    <ol className="tabla-rangos">{RANGOS.map((n, i) => <li key={n} className={r && i <= r.i ? 'ya' : ''} aria-current={r?.i === i || undefined}><Emblema i={i} /><b>{n}</b><span className="num">{i ? escalon(ej, t[i]!, peso) : 'Desde el primer día'}</span></li>)}</ol>
    <p className="suave chica">{peso ? `Para tu peso de ahora, ${num(peso)} kg.` : 'Con el peso de referencia: apunta el tuyo y se ajusta a ti.'} Cuentan los kilos levantados de verdad{q.min > 1 ? `, en series de ${q.min} repeticiones o más` : ''}{ej.equipo === 'mancuernas' ? ', por mancuerna' : ''}{cuerpo ? ', sumando tu cuerpo' : ''}. {q.fuente ? 'Los escalones siguen la proporción de 809.986 marcas de competición sin equipar y con control antidopaje (van den Hoek y otros, 2024).' : 'No hay datos de competición para este ejercicio: la equivalencia es criterio propio de SAYAGO.'} Un rango ganado no se pierde.</p>
  </Dialogo>
}
/** Rango del ejercicio: el absoluto si tiene baremo; si no, lo que has avanzado sobre ti mismo */
function Rango({ ej, h }: { ej: Ejercicio; h: Historia }) {
  const { x, soyPreparador } = useSujeto(), [tabla, ver] = useState(false), s = useSexo(x), norma = normaDe(ej), r = useMemo(() => rangoDe(x, ej, s), [x.sesiones, x.dias, ej, s]) // eslint-disable-line
  const propio = h.pct !== null && h.filas.length > 1 ? <p className="suave chica">{h.pct >= 0.05 ? `+${num(h.pct, h.pct < 10 ? 1 : 0)} % sobre ${soyPreparador ? 'su' : 'tu'} primer día. ` : ''}Avance personal, {h.paso} de {ESCALA.length}{h.sigue ? `; el siguiente, con +${h.sigue} %` : ''}.</p> : null
  if (!norma) return propio && h.pct !== null ? <section className="rango-ej"><Emblema i={h.paso} /><div className="pila junta"><h2>Avance {h.paso} de {ESCALA.length}</h2><Barra pct={h.sigue ? ((h.pct - ESCALA[h.paso - 1]!) / (h.sigue - ESCALA[h.paso - 1]!)) * 100 : 100} /><p className="suave chica">+{num(h.pct, h.pct < 10 ? 1 : 0)} % sobre {soyPreparador ? 'su' : 'tu'} primer día{h.sigue ? `. El siguiente, con +${h.sigue} %` : ''}. {ej.equipo === 'máquina' || ej.equipo === 'polea' || ej.equipo === 'multipower' ? 'Cada máquina pesa distinto: aquí solo compites contigo.' : 'Aquí solo compites contigo.'}</p></div></section> : null
  if (!s) return <section className="pila junta"><h2>Rango</h2><EligeBaremo /></section>
  if (!r) return <section className="pila junta"><h2>Rango</h2><p className="suave">{ej.equipo === 'peso corporal' ? 'Apunta tu peso y sabremos cuánto levantas de verdad.' : `Cuenta desde la primera serie de ${norma.min} repeticiones o más.`}</p>{propio}</section>
  return <section className="rango-ej"><button type="button" className="toca" onClick={() => ver(true)} aria-label={`Rango ${r.nombre}. Ver todos los rangos`}><Emblema i={r.i} /></button><div className="pila junta"><button type="button" className="fila-boton nombre-rango" onClick={() => ver(true)}><h2>{r.nombre}</h2></button><Barra pct={r.k * 100} /><p className="chica">{r.falta !== null ? <>Te {r.falta === 1 ? 'falta' : 'faltan'} <b className="num">{num(r.falta)} kg</b> para {RANGOS[r.i + 1]}, <span className="num">{escalon(ej, r.tabla[r.i + 1]!, r.peso)}</span>.</> : 'Lo más alto.'}</p>{propio}</div>{tabla && <Tabla ej={ej} cerrar={() => ver(false)} />}</section>
}
const PERIODOS = [['0', 'Planes'], ['4', '4 sem.'], ['6', '6 sem.'], ['8', '8 sem.']] as const
function Lab({ ej, h }: { ej: Ejercicio; h: Historia }) {
  const [p, pon] = useState<'0' | '4' | '6' | '8'>('4'), [a, b] = comparar(h.filas, +p, hoy()), f: [string, (t: NonNullable<typeof a>) => string][] = [['Mejor serie', (t) => textoSerie(t.mejor, ej)], ['Sesiones', (t) => num(t.sesiones, 0)], ['Series', (t) => num(t.series, 0)], ['Series por día', (t) => num(t.porDia)], ['RIR medio', (t) => t.rir === null ? 'Sin apuntar' : num(t.rir) + (t.conRir < t.series ? ` (${t.conRir} de ${t.series})` : '')]]
  const pct = a && b && a.valor > 0.5 ? (b.valor / a.valor - 1) * 100 : null
  return <div className="pila"><Segmento nombre="Qué comparar" v={p} op={PERIODOS} alCambiar={pon} /><table className="tabla"><thead><tr><th>{pct !== null && Math.abs(pct) >= 0.5 ? <span className={pct > 0 ? 'oro' : ''}>{pct > 0 ? '+' : '−'}{num(Math.abs(pct))} %</span> : ''}</th>{[a, b].map((t, i) => <th key={i}>{i ? 'Ahora' : 'Antes'}<br /><span className="suave chica">{t ? t.desde === t.hasta ? corta(t.desde) : `${corta(t.desde)} – ${corta(t.hasta)}` : 'sin datos'}</span></th>)}</tr></thead><tbody>{f.map(([n, v]) => <tr key={n}><th>{n}</th><td className="num">{a ? v(a) : '–'}</td><td className="num"><b>{b ? v(b) : '–'}</b></td></tr>)}</tbody></table></div>
}
/** Todo lo de un ejercicio, debajo de su curva */
export function FichaEjercicio({ ej }: { ej: Ejercicio }) {
  const { x, soyPreparador } = useSujeto(), ref = hoy(), ss = useMemo(() => cerradas(x.sesiones, ref), [x.sesiones, ref]), h = useMemo(() => historia(ss, ej, x), [ss, ej, x.dias]) // eslint-disable-line
  const [postal, ponP] = useState(false), u = h.filas.at(-1); if (!u) return null
  const curva = aIgualCarga(h.filas), alto = Math.max(...curva.map((q) => q.s.reps)), rec = h.filas.filter((f) => f.marca), ult = rec.at(-1)
  const r = x.rutina?.contenido, blo = r && semanaBloque(r, ref), item = r && rutinaEn(r, ref).dias.flatMap((q) => q.items).find((i) => i.ejercicioId === ej.id && u.filas.some((z) => z.itemId === i.id)), vale = item && x.rutina!.id === u.plan && !enPausa(x, ref) && !blo?.antes && !blo?.despues && (!x.rutina!.hasta || x.rutina!.hasta >= ref)
  const sig = vale ? propuesta(item, ej, { fecha: u.fecha, series: u.filas.filter((z) => z.itemId === item.id) }, 0, { descarga: blo?.descarga }).texto : null, tipo = { serie: 'Mejor serie', carga: 'Más peso que nunca', repeticiones: 'Más repeticiones' }
  // la misma marca repetida es una sola, con la fecha en que se hizo por primera vez
  const mejores = [...h.filas.reduce((m, f) => { const k = f.mejor.kg + '×' + f.mejor.reps, q = m.get(k); if (q) q.n++; else m.set(k, { f, n: 1 }); return m }, new Map<string, { f: (typeof h.filas)[number]; n: number }>()).values()].sort((a, b) => b.f.valor - a.f.valor).slice(0, 5)
  return <>
    <Rango ej={ej} h={h} />
    {soyPreparador && <CriterioEjercicio ej={ej} filas={h.filas} />}
    <DueloPasado filas={h.filas} ej={ej} />
    {(curva.length > 1 || sig) && <section className="pila"><h2>{sig ? 'La próxima vez' : 'Con el mismo peso'}</h2>{sig && <p>{sig}</p>}{curva.length > 1 && <div className="pila junta"><ol className="columnas" aria-label={`Repeticiones con ${num(u.mejor.kg, 2)} kg`}>{curva.map((q, i) => <li key={q.fecha + i} className={i === curva.length - 1 ? 'hoy' : ''}><b className="num">{q.s.reps}</b><i style={{ height: `${12 + 60 * (q.s.reps / alto)}px` }} /><span className="suave num">{corta(q.fecha)}</span></li>)}</ol><p className="suave chica">Repeticiones con {textoSerie({ kg: u.mejor.kg, reps: 0 }, ej).replace(/\s×\s0$|^0\sreps$/, '') || 'tu cuerpo'}, sesión a sesión.</p></div>}</section>}
    {h.filas.length > 1 && <section className="pila"><div className="fila entre"><h2>{soyPreparador ? 'Sus' : 'Tus'} mejores marcas</h2>{ult && !soyPreparador && <button type="button" className="boton chico" onClick={() => ponP(true)} aria-label="Compartir el récord">Compartir</button>}</div>
      <ol className="podio">{mejores.map(({ f, n }, i) => <li key={f.id}><span className="orden">{i + 1}</span><b className="num">{textoSerie(f.mejor, ej)}</b><span className="suave num">{n > 1 && `${n} días, desde el `}{corta(f.fecha)}{f.fecha.slice(0, 4) !== ref.slice(0, 4) && ` ${f.fecha.slice(0, 4)}`}</span></li>)}</ol></section>}
    {h.filas.length > 1 && <details className="pliega"><summary><h2>Comparar bloques</h2></summary><Lab ej={ej} h={h} /></details>}
    {rec.length > 0 && <details className="pliega"><summary><h2>{rec.length} {rec.length === 1 ? 'récord' : 'récords'}</h2></summary><ul className="lista">{[...rec].reverse().slice(0, 20).map((f) => <li key={f.id} className="fila entre"><span>{tipo[f.marca as 'serie']}<br /><span className="suave chica num">{corta(f.fecha)} {f.fecha.slice(0, 4)}</span></span><b className="num">{textoSerie(f.premiada, ej)}</b></li>)}</ul></details>}
    {postal && ult && <Postal que={{ tipo: 'marca', m: { e: ej, s: ult.premiada, fecha: ult.fecha, tipo: tipo[ult.marca as 'serie'], antes: (() => { const a = h.filas[h.filas.indexOf(ult) - 1]; return a ? `La vez anterior, ${textoSerie(a.mejor, ej)}` : null })() } }} cerrar={() => ponP(false)} />}
  </>
}
