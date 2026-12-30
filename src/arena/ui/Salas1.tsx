import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { corta, num } from '../../dominio/fechas.ts'
import { Barra, Dialogo, Lamina, Segmento } from '../../ui/piezas.tsx'
import { VozCorta } from '../../ui/VozCorta.tsx'
import { Anuario, useCarrera } from '../../progreso/Logros.tsx'
import { Pasaporte } from '../../progreso/Pasaporte.tsx'
import { Resumido } from '../../progreso/Resumen.tsx'
import { Temporada } from '../../progreso/Temporada.tsx'
import { CADA, POR, PRESTIGIOS, type Gana, type Lucible } from '../estado.ts'
import { enPalabras, FAMILIAS, llevas, type Medalla } from '../forja.ts'
import { SALA } from '../salas.ts'
import { Tarjeta } from './Arena.tsx'
import { piezaDe, piezaFirma } from './forjado.ts'
import { Cabeza, Glifo, largaCon, leeVistos, mayus, MedallaViva, Medallon, ponVistos, useArena } from './piezas.tsx'

// ——— Legacy ———
const Elige = ({ nombre, xs, v, elegir, muestra }: { nombre: string; xs: Lucible[]; v: string; elegir: (id: string) => void; muestra?: 'marco' | 'fondo' }) => <section className="pila junta"><h2>{nombre}</h2><ul className={'elige' + (muestra ? ' con-muestra' : '')}>{[...xs].sort((p, q) => +q.ya - +p.ya).map((q) => <li key={q.id}><button type="button" aria-pressed={v === q.id} disabled={!q.ya} onClick={() => elegir(q.id)}>{muestra && <i className="muestra" aria-hidden="true" {...{ ['data-' + muestra]: q.id }} />}<b>{q.nombre}</b>{!q.ya && <span className="suave chica">{q.como}</span>}</button></li>)}</ul></section>
export function Legacy() {
  const { a, x, estilo, guarda } = useArena(), { c, ss } = useCarrera(), [wrap, ponW] = useState(false), [ins, ponI] = useState(false), [pase, ponP] = useState(false), ya = a.medallas.filter((m) => m.ya), por = Object.entries(a.gana.reduce((m, g) => ({ ...m, [g.por]: (m[g.por] ?? 0) + g.xp }), {} as Partial<Record<Gana['por'], number>>)).sort((p, q) => q[1] - p[1]) as [Gana['por'], number][], mx = por[0]?.[1] ?? 1
  const marca = (id: string) => { const v = estilo.insignias.map((m) => m.id); void guarda({ insignias: v.includes(id) ? v.filter((q) => q !== id) : [...v, id].slice(-3) }) }
  return <Lamina titulo={SALA.legacy} arriba heroe={<><Cabeza nombre={SALA.legacy} dice="Tu carrera completa. No se reinicia ni se pierde nunca." /><div className="ar-inicio"><Tarjeta /></div></>}><div className="pila ancha arena">
    <section className="pila"><dl className="tres"><div><dt>Días</dt><dd>{num(c.dias, 0)}</dd></div><div><dt>Semanas cumplidas</dt><dd>{num(a.h.semanas?.length ?? 0, 0)}</dd></div><div><dt>Récords propios</dt><dd>{num(a.h.records?.length ?? 0, 0)}</dd></div></dl>
      {ss.length > 0 && <button type="button" className="abre-historia" data-son="abre" onClick={() => ponW(true)}><span><b>Tu resumen</b><span className="suave chica">La semana, el mes o el año, en imágenes</span></span><i aria-hidden /></button>}</section>
    <section className="pila junta"><h2>Prestigio</h2><ol className="prestigios">{PRESTIGIOS.slice(1).map((n, i) => { const nv = (i + 1) * CADA, si = a.nivel >= nv; return <li key={n} data-ya={si || undefined}><Glifo n="llama" /><b>{n}</b><span className="suave chica num">{si ? corta(a.fechaNivel(nv)!) : `Nivel ${nv}`}</span></li> })}</ol><p className="suave chica">Cada {CADA} niveles se graba un prestigio. Se suma a lo que tienes: el nivel sigue donde estaba.</p></section>
    <Elige nombre="Título" xs={a.titulos} v={estilo.titulo.id} elegir={(titulo) => void guarda({ titulo })} />
    <Elige nombre="Marco" muestra="marco" xs={a.marcos} v={estilo.marco.id} elegir={(marco) => void guarda({ marco })} />
    <Elige nombre="Fondo" muestra="fondo" xs={a.fondos} v={estilo.fondo.id} elegir={(fondo) => void guarda({ fondo })} />
    {ya.length > 3 && <section className="pila junta"><div className="fila entre"><h2>Insignias</h2><button type="button" className="boton chico" onClick={() => ponI(true)}>Elegir</button></div><p className="suave">Las tres medallas que llevas en tu tarjeta.</p></section>}
    <section className="pila junta"><h2>De dónde salen tus puntos</h2><ul className="origen">{por.map(([k, v]) => <li key={k}><span>{POR[k]}</span><span className="num">{num(v, 0)}</span><Barra pct={(v / mx) * 100} /></li>)}</ul><p className="suave chica">Cumplir tu semana da lo mismo con un plan de dos días que con uno de cinco. Entrenar de más no suma, y descansar no resta.</p></section>
    <Temporada ss={ss} />{ss.length > 0 && <Anuario key={x.id} ss={ss} c={c} base="" />}<section className="pila junta"><h2>Compartir</h2><button type="button" className="fila-boton" onClick={() => ponP(true)}><span className="crece"><b>Tu pasaporte deportivo</b><br /><span className="suave chica">Una imagen con tu nivel, tus días y tus trofeos</span></span></button></section>
    {pase && <Pasaporte c={c} cerrar={() => ponP(false)} />}{wrap && <Resumido cerrar={() => ponW(false)} />}
    {ins && <Dialogo titulo="Elegir insignias" cerrar={() => ponI(false)}><ul className="forja">{ya.map((m) => <li key={m.id}><button type="button" aria-pressed={estilo.insignias.some((q) => q.id === m.id)} onClick={() => marca(m.id)}><Medallon p={piezaDe(m)} t={84} /><span className="chica">{m.nombre}</span></button></li>)}</ul></Dialogo>}
  </div></Lamina>
}

// ——— Forge ———
export function Forge() {
  const { a } = useArena(), [m, pon] = useState<Medalla | null>(null), [ver, ponV] = useState<'todas' | 'mias'>('todas'), ya = a.medallas.filter((q) => q.ya), ult = [...ya].sort((p, q) => q.ya!.f.localeCompare(p.ya!.f))[0]
  return <Lamina titulo={SALA.forge} arriba heroe={<><Cabeza nombre={SALA.forge} dice={ya.length ? `${ya.length} de ${a.medallas.length} medallas forjadas. Cada una guarda el día en que la ganaste.` : 'Tu primera medalla se forja con tu primer entreno.'} />{ult && <button type="button" className="ultima" onClick={() => pon(ult)}><Medallon p={piezaDe(ult)} t={210} /><b>{ult.nombre}</b><span className="suave">{largaCon(ult.ya!.f)}</span></button>}</>}><div className="pila ancha arena">
    <Segmento nombre="Qué medallas ver" v={ver} op={[['todas', 'Todas'], ['mias', 'Conseguidas']]} alCambiar={ponV} />
    {FAMILIAS.map((f) => { const ms = a.medallas.filter((q) => q.familia.id === f.id && (ver === 'todas' || q.ya)), sig = a.medallas.find((q) => q.familia.id === f.id && !q.ya); if (!ms.length) return null; return <section key={f.id} className="pila junta familia"><header><h2>{f.nombre}</h2><p className="suave chica">{f.dice}{sig && sig.v > 0 && ` Llevas ${llevas(sig)}.`}</p></header><ul className="forja">{ms.map((q) => <li key={q.id}><button type="button" data-ya={!!q.ya || undefined} onClick={() => pon(q)} aria-label={`${q.nombre}, ${q.ya ? 'conseguida' : 'sin conseguir'}`}><Medallon p={piezaDe(q)} ya={!!q.ya} t={92} /><span className="chica">{q.nombre}</span></button></li>)}</ul></section> })}
    {m && <Dialogo titulo={m.nombre} cerrar={() => pon(null)}>{m.ya ? <MedallaViva p={piezaDe(m)} /> : <div className="medalla-viva"><Medallon p={piezaDe(m)} ya={false} t={180} /></div>}<p className="grande">{mayus(enPalabras(m))}.</p>{m.ya ? <><p className="suave">Desde el {largaCon(m.ya.f)}{m.ya.t && !m.ya.t.startsWith('Semana del') ? `, con ${m.ya.t}` : ''}.</p>{m.ya.ir && <Link href={m.ya.ir} className="boton lleno">Ver ese día</Link>}</> : <><Barra pct={(m.v / m.meta) * 100} /><p className="suave">Llevas {llevas(m)}. {m.familia.dice}</p></>}</Dialogo>}
  </div></Lamina>
}

// ——— Signature ———
export function Signature({ sub }: { sub?: string }) {
  const { x } = useArena(), [, ir] = useLocation(), ms = useMemo(() => x.reconocimientos.flatMap((r) => r.tipo === 'medalla' ? [r] : []).reverse(), [x.reconocimientos]), m = ms.find((q) => q.id === (sub && decodeURIComponent(sub)))
  useEffect(() => { if (m) { const v = leeVistos(x.id, 'vistos') ?? []; if (!v.includes('firma:' + m.id)) ponVistos(x.id, 'vistos', [...v, 'firma:' + m.id]) } }, [m, x.id])
  return <Lamina titulo={SALA.signature} arriba heroe={<><Cabeza nombre={SALA.signature} dice={ms.length ? 'Medallas que no salen de ninguna cuenta: te las ha dado tu preparador.' : 'Aquí llegarán las medallas que te dedique tu preparador, con su firma y su voz.'} />{ms[0] && <button type="button" className="ultima" onClick={() => ir('/arena/signature/' + encodeURIComponent(ms[0]!.id))}><Medallon p={piezaFirma(ms[0])} t={210} /><b>{ms[0].titulo}</b><span className="suave">{largaCon(ms[0].fecha)}</span></button>}</>}><div className="pila ancha arena">
    {!ms.length && <p>No se pueden pedir ni ganar por puntos. Cuando algo de lo que haces lo merezca, lo sabrás.</p>}
    <ul className="lista">{ms.map((q) => <li key={q.id}><button type="button" className="fila-boton" onClick={() => ir('/arena/signature/' + encodeURIComponent(q.id))}><Medallon p={piezaFirma(q)} t={76} /><span className="crece"><b>{q.titulo}</b><br /><span className="suave chica">{q.motivo}</span></span><span className="suave num chica">{corta(q.fecha)}</span></button></li>)}</ul>
    {m && <Dialogo titulo={m.titulo} cerrar={() => ir('/arena/signature', { replace: true })}><Dedicada m={m} /></Dialogo>}
  </div></Lamina>
}
export function Dedicada({ m }: { m: { id: string; titulo: string; motivo: string; dedicatoria?: string; fecha: string; de: string; forma: 'escudo' | 'disco' | 'hexagono' | 'estrella'; metal: 'bronce' | 'plata' | 'oro'; firma?: string; audio?: string } }) {
  return <div className="pila dedicada"><MedallaViva p={piezaFirma(m)} /><p className="grande">{m.motivo}</p>{m.dedicatoria && <blockquote>{m.dedicatoria}</blockquote>}{m.audio && <VozCorta audio={m.audio} nombre={`Nota de voz de ${m.de}`} />}<footer>{m.firma && <svg viewBox="0 0 300 120" role="img" aria-label={`Firma de ${m.de}`}><path d={m.firma} /></svg>}<p className="suave">{m.de}, {largaCon(m.fecha)}</p></footer></div>
}

// ——— Secret Collections ———
export function Collections() {
  const { a } = useArena(), n = a.colecciones.reduce((q, c) => q + c.hechas, 0)
  return <Lamina titulo={SALA.collections} arriba heroe={<Cabeza nombre={SALA.collections} dice={n ? 'Se encuentran solas, entrenando como siempre. No hace falta buscarlas.' : 'Hay cosas escondidas en tu propia trayectoria. Aparecerán solas.'} />}><div className="pila ancha arena">
    {a.colecciones.map(({ c, piezas, hechas, f }) => <section key={c.id} className="coleccion" data-e={f ? 'toda' : hechas ? 'parte' : 'nada'}><header><h2>{hechas ? c.nombre : 'Sin descubrir'}</h2><p className="suave">{f ? `${c.dice} Completa desde el ${largaCon(f)}.` : hechas ? `${hechas} de ${piezas.length}.` : c.pista}</p></header>
      <ul>{piezas.map(({ p, ya }) => <li key={p.nombre} data-ya={!!ya || undefined}><span className="ficha"><Glifo n={ya ? p.glifo : 'interroga'} t={30} /></span><b>{ya ? p.nombre : 'Oculta'}</b>{ya && <span className="suave chica">{p.dice}<br /><span className="num">{corta(ya.f)} {ya.f.slice(0, 4)}</span></span>}</li>)}</ul></section>)}
    <p className="suave chica">Completar una colección deja un adorno en tu gimnasio.</p>
  </div></Lamina>
}
