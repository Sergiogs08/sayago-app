import { Pasaporte } from './Pasaporte.tsx'
import { RetoPrivado, Temporada } from './Temporada.tsx'
import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { textoSerie } from '../dominio/analisis.ts'
import { rutinaEn, semanaBloque } from '../dominio/bloque.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra, Dialogo } from '../ui/piezas.tsx'
import { carrera, cerradas, PUNTOS, reto, UNIDAD, type Trofeo } from './calculo.ts'
import { CoachDna } from './Criterio.tsx'
import { EligeBaremo, Emblema } from './Ejercicio.tsx'
import { METAL_NIVEL } from './metal.ts'
import { PATRONES, perfil, RANGOS, type Patron } from './rangos.ts'
import { Resumido } from './Resumen.tsx'
import { useSexo } from './sexo.ts'
import './progreso.css'

export function useCarrera() { const { x } = useSujeto(), ref = hoy(), ss = useMemo(() => cerradas(x.sesiones, ref), [x.sesiones, ref]); return { ss, c: useMemo(() => carrera(ss, ref, x.pausas), [ss, ref, x.pausas]) } }
/** Cabecera: el rango global si hay para calcularlo; si no, el nivel */
export function CabeceraLogros() {
  const { d, x, soyPreparador } = useSujeto(), { c } = useCarrera(), s = useSexo(x), p = useMemo(() => perfil(x, d.ejercicios, s), [x, d.ejercicios, s]), g = p.global
  return <div className="cabecera-logros"><Emblema i={g ? g.i : 'n' + METAL_NIVEL(c.nivel)} clase="grande-e" grande /><div><h1>{g ? RANGOS[g.i] : `Nivel ${c.nivel}`}</h1><p className="suave">{g ? `${soyPreparador ? 'Su' : 'Tu'} rango con ${p.por.length} de ${Object.keys(PATRONES).length} patrones medidos` : c.dias ? `${num(c.xp, 0)} puntos` : 'Empieza a contar con el primer entreno'}</p>{g && <Barra pct={g.i === 6 ? 100 : g.k * 100} />}</div></div>
}
function Trofeos({ ts }: { ts: Trofeo[] }) {
  const [t, pon] = useState<Trofeo | null>(null), ya = ts.filter((q) => q.v >= q.meta), cerca = ts.filter((q) => q.v < q.meta && q.v > 0).sort((a, b) => b.v / b.meta - a.v / a.meta)[0]
  return <section className="pila"><header><h2>{ya.length} de {ts.length} trofeos</h2>{cerca && <p className="suave chica">El más cercano es {cerca.nombre}: {num(cerca.v, 0)} de {num(cerca.meta, 0)} {UNIDAD[cerca.familia]}.</p>}</header>
    <ul className="vitrina">{ts.map((q) => { const si = q.v >= q.meta; return <li key={q.id}><button type="button" data-son="rueda" className={si ? 'ya' : ''} onClick={() => pon(q)} aria-label={`${q.nombre}, ${si ? 'conseguido' : `${num(q.v, 0)} de ${num(q.meta, 0)} ${UNIDAD[q.familia]}`}`}><span className="medalla"><Emblema i={'t' + q.grado} /><b className="num">{num(q.meta, 0)}</b></span><span className="chica">{q.nombre}</span></button></li> })}</ul>
    {t && <Dialogo titulo={t.nombre} cerrar={() => pon(null)}><div className={'trofeo-grande' + (t.v >= t.meta ? ' ya' : '')}><span className="medalla"><Emblema i={'t' + t.grado} /><b className="num">{num(t.meta, 0)}</b></span></div><p>{num(t.meta, 0)} {UNIDAD[t.familia]}. {t.v >= t.meta ? t.fecha ? `Conseguido ${t.familia === 'racha' ? 'en la semana del' : 'el'} ${corta(t.fecha)} de ${t.fecha.slice(0, 4)}.` : 'Conseguido.' : `Llevas ${num(t.v, 0)}.`}</p><Barra pct={(t.v / t.meta) * 100} /></Dialogo>}</section>
}
export function Logros() {
  const { d, x, base, soyPreparador } = useSujeto(), { ss, c } = useCarrera(), ref = hoy(), s = useSexo(x), p = useMemo(() => perfil(x, d.ejercicios, s), [x, d.ejercicios, s]), [wrap, ponW] = useState(false), [abre, ponA] = useState<'pasaporte' | 'reto' | null>(null)
  const r = x.rutina?.contenido, blo = r && semanaBloque(r, ref), dias = r && !blo?.antes && !blo?.despues && (!x.rutina!.hasta || x.rutina!.hasta >= ref) ? rutinaEn(r, ref).dias.filter((q) => q.items.length) : [], re = reto(x, dias, ss, ref), parado = enPausa(x, ref), sin = (Object.keys(PATRONES) as Patron[]).filter((q) => !p.por.some((z) => z.patron === q))
  if (!ss.length) return <><Temporada ss={ss} /><p className="suave">{soyPreparador ? 'Todavía no ha terminado ningún entreno.' : 'Termina tu primer entreno y aquí aparecerán tu nivel, tus rangos y tus trofeos.'}</p></>
  return <>
    <Temporada ss={ss} />
    {!soyPreparador && <button type="button" className="abre-historia" data-son="abre" onClick={() => ponW(true)}><span><b>Tu resumen</b><span className="suave chica">La semana, el mes o el año, para ver y compartir</span></span><i aria-hidden /></button>}
    {soyPreparador && <CoachDna />}
    <Anuario key={x.id} ss={ss} c={c} base={base} />
    <section className="pila"><div className="fila entre"><h2>Nivel {c.nivel}</h2><span className="suave num">{num(c.en, 0)} de {num(PUNTOS.nivel, 0)} puntos</span></div><Barra pct={(c.en / PUNTOS.nivel) * 100} />
      <dl className="tres"><div><dt>Racha</dt><dd>{c.racha}<small> sem.</small></dd></div><div><dt>Mejor racha</dt><dd>{c.mejorRacha}<small> sem.</small></dd></div><div><dt>Días entrenados</dt><dd>{num(c.dias, 0)}</dd></div></dl>
      {re && <div className="pila junta"><div className="fila entre"><h3>Reto de la semana</h3><span className="num">{re.hechos} de {re.de}</span></div><span className="pasos ancho" aria-hidden>{Array.from({ length: re.de }, (_, i) => <i key={i} className={i < re.hechos ? 'si' : ''} />)}</span><p className="suave chica">{re.hechos >= re.de ? 'Rutina completa. Ahora toca descansar.' : 'Cada día de la rutina cuenta una vez, con todas sus series.'}</p></div>}
      <p className="suave chica">{parado ? 'En pausa. Las semanas enteras de pausa no rompen la racha.' : `${PUNTOS.dia} puntos por día entrenado y ${PUNTOS.semana} por semana activa. Desde el 28/12/2026, repetir un día de la rutina en la misma semana no suma puntos extra.`}</p></section>
    <section className="pila"><header><h2>Rangos</h2>{s && <p className="suave chica">{soyPreparador ? 'Su' : 'Tu'} mejor ejercicio de cada patrón. Un mismo rango cuesta lo mismo en todos.</p>}</header>
      {!s ? <EligeBaremo /> : p.por.length ? <ul className="patrones">{p.por.map(({ patron, e, r }) => <li key={patron}><Link href={`${base}/progreso/${e.id}`} className="fila-boton"><Emblema i={r.i} /><span className="crece"><span className="suave chica">{PATRONES[patron]}</span><b>{r.nombre}</b><span className="chica num">{e.nombre}, {textoSerie(r.serie, e)}</span><Barra pct={r.k * 100} /></span></Link></li>)}</ul> : <p className="suave">Todavía no hay ninguna serie en ejercicios con baremo: barra, mancuernas, dominadas o fondos.</p>}
      {s && p.por.length > 0 && sin.length > 0 && <p className="suave chica">Sin medir: {sin.map((q) => PATRONES[q].toLowerCase()).join(', ')}.</p>}
      {p.todos.length > p.por.length && <details className="pliega"><summary><h3>Los {p.todos.length} ejercicios con rango</h3></summary><ul className="lista">{p.todos.map(({ e, r }) => <li key={e.id}><Link href={`${base}/progreso/${e.id}`} className="fila-boton"><Emblema i={r.i} clase="chico" /><span className="crece">{e.nombre}<br /><span className="suave chica num">{textoSerie(r.serie, e)}, {corta(r.fecha)}</span></span><b>{r.nombre}</b></Link></li>)}</ul></details>}</section>
    <Trofeos ts={c.trofeos} />
    {!soyPreparador && <section className="pila junta"><h2>Compartir</h2><ul className="lista"><li><button type="button" className="fila-boton" onClick={() => ponA('pasaporte')}><span className="crece"><b>Tu pasaporte deportivo</b><span className="suave chica">Una imagen con tu nivel, tus días y tus trofeos</span></span></button></li><li><button type="button" className="fila-boton" onClick={() => ponA('reto')}><span className="crece"><b>Reto privado de constancia</b><span className="suave chica">Compara tu regularidad con quien elijas, sin enseñar tus datos</span></span></button></li></ul></section>}
    {abre === 'pasaporte' && <Pasaporte c={c} cerrar={() => ponA(null)} />}{abre === 'reto' && <RetoPrivado ss={ss} cerrar={() => ponA(null)} />}
    {wrap && <Resumido cerrar={() => ponW(false)} />}
  </>
}

function Anuario({ss,c,base}:ReturnType<typeof useCarrera>&{base:string}){
 const anos=[...new Set(ss.map(s=>s.fecha.slice(0,4)))].sort().reverse()
 const [elegido,elegir]=useState(''),ano=anos.includes(elegido)?elegido:anos[0]!
 const [mes,abrir]=useState('')
 const meses=Array.from({length:12},(_,i)=>{
  const clave=ano+'-'+String(i+1).padStart(2,'0')
  const sesiones=ss.filter(s=>s.fecha.startsWith(clave))
  return {clave,sesiones,nombre:new Date(+ano,i,1).toLocaleString('es',{month:'long'})}
 })
 const max = Math.max(1, ...meses.map((m) => m.sesiones.length)), actual = meses.find((m) => m.clave === mes), total = meses.reduce((n, m) => n + m.sesiones.length, 0)
  return <section className="pila"><div className="fila entre"><h2>{num(total, 0)} {total === 1 ? 'sesión' : 'sesiones'} en {ano}</h2>{anos.length > 1 && <label className="elige"><span className="oculto">Año</span><select value={ano} onChange={(e) => { elegir(e.target.value); abrir('') }}>{anos.map((a) => <option key={a}>{a}</option>)}</select></label>}</div>
    <div className="meses">{meses.map(({ clave, nombre, sesiones: q }) => <button key={clave} type="button" disabled={!q.length} aria-pressed={mes === clave} aria-label={`${nombre}, ${q.length} ${q.length === 1 ? 'sesión' : 'sesiones'}`} onClick={() => abrir(mes === clave ? '' : clave)}><b className="num">{q.length || ''}</b><i style={{ height: `${Math.round((100 * q.length) / max)}%` }} /><span aria-hidden>{nombre.slice(0, 1).toUpperCase()}</span></button>)}</div>
    {actual ? <div className="pila junta"><h3>{actual.nombre.replace(/^./, (l) => l.toUpperCase())}</h3>{c.trofeos.filter((t) => t.fecha?.startsWith(mes)).map((t) => <p key={t.id} className="suave">Trofeo: {t.nombre}</p>)}
      <ul className="lista">{actual.sesiones.map((s) => <li key={s.id}><Link className="fila-boton" href={base + '/progreso/historial?sesion=' + encodeURIComponent(s.id)}><span className="crece">{s.traida ? 'Importada, semana del ' : ''}{corta(s.fecha)}</span><span className="suave num">{s.filas.length} series</span></Link></li>)}</ul></div> : <p className="suave chica">Toca un mes para ver sus sesiones.</p>}
  </section>
}
