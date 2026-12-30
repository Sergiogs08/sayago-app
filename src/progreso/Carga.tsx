import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { diceKm } from '../atleta/deporte/comun.tsx'
import { cumple, refsDe } from '../dominio/deporte/agenda.ts'
import { avisosCarga } from '../dominio/deporte/avisos.ts'
import { intensidades, partes, porModalidad, semanasCarga, total, volumen } from '../dominio/deporte/carga.ts'
import { mod } from '../dominio/deporte/modalidades.ts'
import { escribeTiempo } from '../dominio/deporte/tiempo.ts'
import { corta, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'

/** La carga de todo junto. Solo suma lo apuntado: si a una sesión le falta un dato, se dice y no se rellena. */
export function Carga() {
  const { x, base, soyPreparador } = useSujeto(), [n, ponN] = useState(8), sem = useMemo(() => semanasCarga(x.sesiones, x.actividades, hoy(), n), [x.sesiones, x.actividades, n]), [l, ver] = useState(lunes(hoy())), ps = useMemo(() => partes(x.sesiones, x.actividades, l, sumar(l, 6)), [x.sesiones, x.actividades, l]), t = total(ps), mods = porModalidad(ps), it = intensidades(ps), vol = volumen(x.actividades, l, sumar(l, 6)), tope = Math.max(1, ...sem.map((s) => s.u)), c = cumple(x, l, sumar(l, 6)), refs = [...refsDe(x).values()], av = soyPreparador ? avisosCarga(x, hoy()) : [], sumaI = it.suave + it.media + it.fuerte
  const de = x.referencias
  return <Lamina titulo="Carga" ancho={920}><div className="pila ancha"><header><h1>Carga de entrenamiento</h1><p className="suave">Minutos por esfuerzo, de 0 a 10. Sirve para comparar tus semanas entre sí, no con las de nadie.</p></header>
    <div className="carga-sem" role="group" aria-label="Semanas" ref={(e) => { if (e && e.dataset.n !== String(n)) { e.dataset.n = String(n); e.scrollLeft = n > 8 ? 0 : e.scrollWidth } }}>{sem.map((s) => <button key={s.lunes} type="button" aria-pressed={s.lunes === l} data-parcial={s.parcial || undefined} data-curso={s.curso || undefined} onClick={() => ver(s.lunes)} aria-label={`Semana del ${corta(s.lunes)}: ${num(s.u, 0)} unidades en ${s.sesiones} sesiones${s.parcial ? ', faltan datos' : ''}`}><i style={{ ['--h' as string]: s.u / tope }} /><small className="num">{corta(s.lunes).split(' ')[0]}</small></button>)}</div>
    {n < 48 && <button type="button" className="enlace" onClick={() => ponN(n + 8)}>Ver más semanas</button>}
    <section className="pila junta" aria-live="polite"><h2>Semana del {corta(l)}</h2><p className="linea-datos num"><span><b>{num(t.u, 0)}</b> unidades{t.parcial ? ' o más' : ''}</span><span><b>{num(t.minutos, 0)}</b> minutos</span><span><b>{t.sesiones}</b> {t.sesiones === 1 ? 'sesión' : 'sesiones'}</span></p>
      {t.parcial && <p className="tarjeta" role="status"><b>Faltan datos</b><br />{t.faltan === 1 ? 'A una sesión le falta' : `A ${t.faltan} sesiones les falta`} la duración o el esfuerzo, así que el total se queda corto. {ps.filter((p) => p.falta.length).map((p) => `${corta(p.fecha)}, ${p.nombre}: ${p.falta.join(' y ')}`).join('. ')}.</p>}
      {c.previstas > 0 && <p className="suave num">{c.hechas} de {c.previstas} sesiones previstas{c.extra > 0 ? ` y ${c.extra} por tu cuenta` : ''}. {t.duras === 0 ? 'Ninguna' : t.duras} de esfuerzo 7 o más.</p>}</section>
    {mods.length > 0 && <section className="pila junta"><h2>Por actividad</h2><ul className="carga-mod">{mods.map((m) => <li key={m.m}><span className="crece"><b>{mod(m.m).t}</b><small className="suave num">{m.sesiones} {m.sesiones === 1 ? 'sesión' : 'sesiones'}, {num(m.minutos, 0)} min</small></span><i aria-hidden="true"><b data-familia={mod(m.m).familia} style={{ width: `${(m.u / Math.max(1, mods[0]!.u)) * 100}%` }} /></i><span className="num fijo">{num(m.u, 0)}</span></li>)}</ul></section>}
    {sumaI > 0 && <section className="pila junta"><h2>Suave, medio y fuerte</h2><div className="carga-int" role="img" aria-label={`Suave ${num(it.suave, 0)} minutos, medio ${num(it.media, 0)}, fuerte ${num(it.fuerte, 0)}`}>{([['suave', 'Suave'], ['media', 'Medio'], ['fuerte', 'Fuerte']] as const).map(([k]) => it[k] > 0 && <i key={k} data-k={k} style={{ flexGrow: it[k] }} />)}</div><p className="linea-datos num"><span><b>{num(it.suave, 0)}</b> min suaves</span><span><b>{num(it.media, 0)}</b> medios</span><span><b>{num(it.fuerte, 0)}</b> fuertes</span></p></section>}
    {vol.carrera + vol.agua + vol.rueda > 0 && <section className="pila junta"><h2>Distancia</h2><p className="linea-datos num">{vol.carrera > 0 && <span><b>{diceKm(vol.carrera)}</b> corriendo</span>}{vol.agua > 0 && <span><b>{diceKm(vol.agua)}</b> nadando</span>}{vol.rueda > 0 && <span><b>{diceKm(vol.rueda)}</b> en bici o remo</span>}</p></section>}
    {ps.length > 0 && <section className="pila junta"><h2>Sesiones</h2><ul className="lista">{ps.map((p) => <li key={p.id}><Link className="fila-boton" href={p.modalidad === 'musculacion' ? `${soyPreparador ? base : ''}/progreso/historial?sesion=${encodeURIComponent(p.id)}` : `${soyPreparador ? base : ''}/sesion/${p.fecha}/${encodeURIComponent(x.actividades.find((a) => a.id === p.id)?.sesionId ?? p.id)}`}><span className="crece"><b>{p.nombre}</b><br /><span className="suave chica num">{corta(p.fecha)}. {p.minutos === null ? 'Sin duración' : `${num(p.minutos, 0)} min`}{p.rpe === null ? ', sin esfuerzo' : ` a ${num(p.rpe)}`}</span></span><span className="num fijo">{p.u === null ? '–' : num(p.u, 0)}</span></Link></li>)}</ul></section>}
    {refs.length > 0 && <section className="pila junta"><h2>Tus referencias</h2><p className="suave">De aquí salen los ritmos que ves en las sesiones.</p><dl className="datos-act">{refs.map((r) => { const q = de.find((z) => z.clave === r.clave); return <div key={r.clave}><dt><b>{r.clave}</b> {q?.nombre}<br /><small className="suave">{r.de}</small></dt><dd className="num">{r.valor === null ? 'Sin datos' : q?.unidad === 's' ? escribeTiempo(r.valor) : `${num(r.valor, 1)} ${q?.unidad ?? ''}`}</dd></div> })}</dl></section>}
    {av.length > 0 && <section className="pila junta"><h2>Qué mirar</h2><Avisos av={av} base={base} /></section>}
  </div></Lamina>
}
/** Cada aviso enseña de qué registros sale */
export function Avisos({ av, base }: { av: ReturnType<typeof avisosCarga>; base: string }) {
  return <ul className="lista avisos-carga">{av.map((a) => <li key={a.id} data-tipo={a.tipo}><div className="fila entre"><b className="crece">{a.t}</b><Link className="enlace" href={`${base}/${a.ir}`}>Ver</Link></div><p className="suave chica">{a.q}</p><details><summary>De qué sale ({a.de.length})</summary><ul className="limpia chica num">{a.de.map((q, i) => <li key={i}>{q}</li>)}</ul></details></li>)}</ul>
}
