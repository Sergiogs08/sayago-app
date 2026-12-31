import { Pliega } from '../ui/vista.tsx'
import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { propuesta, textoSerie } from '../dominio/analisis.ts'
import { rutinaEn, semanaBloque } from '../dominio/bloque.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra, Dialogo, Segmento } from '../ui/piezas.tsx'
import { aIgualCarga, cerradas, comparar, ESCALA, historia, PASOS, type Historia } from './calculo.ts'
import { CriterioEjercicio } from './Criterio.tsx'
import { DueloPasado } from './Fantasma.tsx'
import { baremo, escalon, normaDe, pesoEn, rangoDe, RANGOS } from './rangos.ts'
import { Postal } from './Resumen.tsx'
import { useSexo } from './sexo.ts'
import './progreso.css'

export const Emblema = ({ i, clase = '', grande }: { i: number | string; clase?: string; grande?: boolean }) => <img className={'emblema ' + clase} src={`/rango/${i}${grande ? 'g' : ''}.webp`} alt="" width="260" height="260" decoding="async" onError={(e) => { const m = e.currentTarget; if (grande && m.src.endsWith('g.webp')) m.src = `/rango/${i}.webp` }} />
/** El baremo es una referencia de trabajo del preparador. Al atleta no se le enseña: su medida es su propio primer día. */
export function EligeBaremo() { const { base } = useSujeto(); return <p className="suave">Falta saber con qué baremo comparar. <Link href={base + '/ficha'} className="en-linea">Ponlo en su ficha</Link>.</p> }
function Tabla({ ej, cerrar }: { ej: Ejercicio; cerrar: () => void }) {
  const { x } = useSujeto(), s = useSexo(x)!, r = rangoDe(x, ej, s), peso = pesoEn(x.dias, hoy()), t = baremo(ej, s, peso)!, q = normaDe(ej)!, cuerpo = ej.equipo === 'peso corporal'
  return <Dialogo titulo={`Baremo en ${ej.nombre.toLowerCase()}`} cerrar={cerrar}>
    <ol className="tabla-rangos">{RANGOS.map((n, i) => <li key={n} className={r && i <= r.i ? 'ya' : ''} aria-current={r?.i === i || undefined}><Emblema i={i} /><b>{n}</b><span className="num">{i ? escalon(ej, t[i]!, peso) : 'Desde el primer día'}</span></li>)}</ol>
    <p className="suave chica">{peso ? `Para tu peso de ahora, ${num(peso)} kg.` : 'Con el peso de referencia: apunta el tuyo y se ajusta a ti.'} Cuentan los kilos levantados de verdad{q.min > 1 ? `, en series de ${q.min} repeticiones o más` : ''}{ej.equipo === 'mancuernas' ? ', por mancuerna' : ''}{cuerpo ? ', sumando tu cuerpo' : ''}. {q.fuente ? 'Los escalones siguen la proporción de 809.986 marcas de competición sin equipar y con control antidopaje (van den Hoek y otros, 2024).' : 'No hay datos de competición para este ejercicio: la equivalencia es criterio propio de SAYAGO.'} Solo lo ves tú: el atleta se mide contra su primer día.</p>
  </Dialogo>
}
/** Lo que ha avanzado sobre su primer día. No interviene nadie más. */
function Propio({ ej, h }: { ej: Ejercicio; h: Historia }) {
  const { soyPreparador } = useSujeto(); if (h.pct === null || h.filas.length < 2) return null
  const n = PASOS[h.paso - 1]!, su = soyPreparador ? 'su' : 'tu'
  return <section className="rango-ej"><Emblema i={'n' + (h.paso - 1)} /><div className="pila junta"><h2>{n}</h2><Barra pct={h.sigue ? ((h.pct - ESCALA[h.paso - 1]!) / (h.sigue - ESCALA[h.paso - 1]!)) * 100 : 100} /><p className="chica">{h.pct >= 0.05 ? <><b className="num">+{num(h.pct, h.pct < 10 ? 1 : 0)} %</b> sobre {su} primer día. </> : <>Aquí empieza {su} cuenta. </>}{h.sigue ? <>El siguiente escalón es {PASOS[h.paso]}, con +{h.sigue} %.</> : 'Es el escalón más alto.'}</p>{(ej.equipo === 'máquina' || ej.equipo === 'polea' || ej.equipo === 'multipower') && <p className="suave chica">Cada máquina pesa distinto. Si cambias de máquina, la comparación deja de ser justa.</p>}</div></section>
}
/** Referencia de fuerza para quien programa. El atleta no la ve. */
function Referencia({ ej }: { ej: Ejercicio }) {
  const { x, soyPreparador } = useSujeto(), [tabla, ver] = useState(false), s = useSexo(x), norma = normaDe(ej), r = useMemo(() => rangoDe(x, ej, s), [x.sesiones, x.dias, ej, s]) // eslint-disable-line
  if (!soyPreparador || !norma) return null
  return <details className="pliega"><summary><h2>Referencia técnica</h2></summary><div className="pila junta" style={{ paddingTop: 12 }}><p className="suave chica">Baremo de fuerza para orientar tu programación. Solo lo ves tú.</p>
    {!s ? <EligeBaremo /> : !r ? <p className="suave">{ej.equipo === 'peso corporal' ? 'Falta su peso corporal para saber cuánto levanta de verdad.' : `Cuenta desde la primera serie de ${norma.min} repeticiones o más.`}</p>
      : <><button type="button" className="fila-boton" onClick={() => ver(true)} aria-label={`Baremo: ${r.nombre}. Ver la tabla`}><Emblema i={r.i} clase="chico" /><span className="crece"><b>{r.nombre}</b><br /><span className="suave chica num">{textoSerie(r.serie, ej)}{r.falta !== null && `. A ${num(r.falta)} kg del siguiente, ${escalon(ej, r.tabla[r.i + 1]!, r.peso)}`}</span></span></button>{tabla && <Tabla ej={ej} cerrar={() => ver(false)} />}</>}</div></details>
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
    <Propio ej={ej} h={h} />
    <Referencia ej={ej} />
    {soyPreparador && <CriterioEjercicio ej={ej} filas={h.filas} />}
    <DueloPasado filas={h.filas} ej={ej} />
    {(curva.length > 1 || sig) && <section className="pila"><h2>{sig ? soyPreparador ? 'Lo que le dirá la app la próxima vez' : 'La próxima vez' : 'Con el mismo peso'}</h2>{sig && <p>{soyPreparador ? `«${sig}»` : sig}</p>}{curva.length > 1 && <div className="pila junta"><ol className="columnas" aria-label={`Repeticiones con ${num(u.mejor.kg, 2)} kg`}>{curva.map((q, i) => <li key={q.fecha + i} className={i === curva.length - 1 ? 'hoy' : ''}><b className="num">{q.s.reps}</b><i style={{ height: `${12 + 60 * (q.s.reps / alto)}px` }} /><span className="suave num">{corta(q.fecha)}</span></li>)}</ol><p className="suave chica">Repeticiones con {textoSerie({ kg: u.mejor.kg, reps: 0 }, ej).replace(/\s×\s0$|^0\sreps$/, '') || 'tu cuerpo'}, sesión a sesión.</p></div>}</section>}
    {h.filas.length > 1 && <section className="pila"><div className="fila entre"><h2>{soyPreparador ? 'Sus' : 'Tus'} mejores marcas</h2>{ult && !soyPreparador && <button type="button" className="boton chico" onClick={() => ponP(true)} aria-label="Compartir el récord">Compartir</button>}</div>
      <ol className="podio">{mejores.map(({ f, n }, i) => <li key={f.id}><span className="orden">{i + 1}</span><b className="num">{textoSerie(f.mejor, ej)}</b><span className="suave num">{n > 1 && `${n} días, desde el `}{corta(f.fecha)}{f.fecha.slice(0, 4) !== ref.slice(0, 4) && ` ${f.fecha.slice(0, 4)}`}</span></li>)}</ol></section>}
    {h.filas.length > 1 && <Pliega t="Comparar bloques" q="Este tramo de entrenos frente al anterior, en este ejercicio."><Lab ej={ej} h={h} /></Pliega>}
    {rec.length > 0 && <Pliega t={`${rec.length} ${rec.length === 1 ? 'récord' : 'récords'}`} q={`El último, el ${corta(ult!.fecha)}: ${textoSerie(ult!.mejor, ej)}.`}><ul className="lista">{[...rec].reverse().slice(0, 20).map((f) => <li key={f.id} className="fila entre"><span>{tipo[f.marca as 'serie']}<br /><span className="suave chica num">{corta(f.fecha)} {f.fecha.slice(0, 4)}</span></span><b className="num">{textoSerie(f.premiada, ej)}</b></li>)}</ul></Pliega>}
    {postal && ult && <Postal que={{ tipo: 'marca', m: { e: ej, s: ult.premiada, fecha: ult.fecha, tipo: tipo[ult.marca as 'serie'], antes: (() => { const a = h.filas[h.filas.indexOf(ult) - 1]; return a ? `La vez anterior, ${textoSerie(a.mejor, ej)}` : null })() } }} cerrar={() => ponP(false)} />}
  </>
}
