import { useEffect, useRef, useState } from 'react'
import { Link } from 'wouter'
import { cuando, Evolucion, Tomar } from '../atleta/Medidas.tsx'
import { idMedida, vista } from '../atleta/acciones.ts'
import { signo, type Expediente } from '../dominio/analisis.ts'
import { corta, DIAS, diaSemana, hoy, num, sumar } from '../dominio/fechas.ts'
import { suyo } from '../dominio/salud.ts'
import type { Traido } from '../dominio/importar.ts'
import { cuadro, ESCALAS, proximoControl, semanas, type Semana } from '../dominio/seguimiento.ts'
import type { Atleta } from '../dominio/tipos.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Dato, Dialogo, Lamina, Segmento } from '../ui/piezas.tsx'

const n = (v: number | null | undefined, dec = 1) => v === null || v === undefined ? '' : num(v, dec)
/** Todo el seguimiento de un cliente en una pantalla: lo que antes vivía repartido en las hojas de cálculo */
export function Seguimiento({ sub }: { sub?: string }) {
  const { d, x, base } = useSujeto(), amp = d.ampliado(x.id), [v, ponV] = useState<'semanas' | 'dias' | 'medidas'>(sub === 'medidas' ? 'medidas' : 'semanas'), [sel, ponSel] = useState('cintura'), [trae, ponT] = useState(false), ref = hoy(), c = cuadro(x, ref), p = amp ? proximoControl(x, ref) : null, corto = x.ficha.nombre.split(' ')[0]!
  const nuevas = x.medidas.filter((m) => !x.aplazadas.some((q) => q.clave === 'med:' + m.fecha)).map((m) => m.fecha).join()
  useEffect(() => { if (v === 'medidas' && nuevas) void (async () => { for (const f of nuevas.split(',')) await vista(d, x, f) })() }, [v, nuevas]) // eslint-disable-line
  if (sub && sub !== 'medidas' && amp) return <Tomar key={sub} que={sub} />
  return <Lamina titulo={`Seguimiento de ${x.ficha.nombre}`} ancho={1120}><div className="pila ancha">
    <header className="pila"><div><h1 className="medio">Semana {c.semana}</h1><p className="suave">{p ? cuando(p) : amp ? 'Sin controles de medidas programados.' : `${corto} todavía no ha aceptado el permiso ampliado: solo ves peso, pasos y comidas.`}</p></div><div><button type="button" className="boton chico" onClick={() => ponT(true)}>Traer de una hoja</button></div></header>
    <dl className="datos"><Dato t="Peso medio" v={n(c.peso) || '–'} u={c.peso ? 'kg' : ''} /><Dato t="Desde el inicio" v={c.cambio === null ? '–' : signo(c.cambio)} u={c.cambio === null ? '' : 'kg'} /><Dato t="Entrenos, 4 semanas" v={c.entrenos ?? '–'} u={c.entrenos === null ? '' : '%'} /><Dato t="Dieta, 4 semanas" v={c.dieta ?? '–'} u={c.dieta === null ? '' : '%'} /><Dato t="Agua al día" v={n(c.agua) || '–'} u={c.agua === null ? '' : 'l'} /><Dato t="Sueño" v={n(c.sueno) || '–'} u={c.sueno === null ? '' : 'h'} /><Dato t="Pasos al día" v={n(c.pasos, 0) || '–'} /><Dato t="Objetivos cumplidos" v={c.objetivos ?? '–'} u={c.objetivos === null ? '' : '%'} /></dl>
    <Segmento nombre="Qué ver" v={v} op={[['semanas', 'Semanas'], ['dias', 'Días'], ['medidas', 'Medidas']]} alCambiar={ponV} />
    {v === 'semanas' ? <><PorSemanas ss={semanas(x, ref)} /><div className="dos par"><Grafico que="peso" /><Grafico que="agua" /></div></> : v === 'dias' ? <PorDias x={x} /> : amp ? <><Link href={base + '/seguimiento/nueva'} className="boton lleno">Apuntar medidas</Link><Evolucion sel={sel} ponSel={ponSel} /></> : <p className="suave">Las medidas y las fotos de control aparecerán cuando {corto} acepte el permiso ampliado. Se lo pide su pantalla de Hoy.</p>}
    {trae && <Traer cerrar={() => ponT(false)} />}
  </div></Lamina>
}
function PorSemanas({ ss }: { ss: Semana[] }) {
  if (!ss.length) return <p className="suave">Todavía no hay ningún día registrado.</p>
  const filas: [string, (s: Semana) => string][] = [['Peso medio, kg', (s) => n(s.peso)], ['Cambio, kg', (s) => s.variacion === null ? '' : signo(s.variacion)], ['Días que se pesa', (s) => String(s.pesajes || '')], ['Entrenos', (s) => s.previstos ? `${s.entrenos}/${s.previstos}` : String(s.entrenos || '')], ['Días con dieta', (s) => s.dieta ? `${s.dieta.bien}/${s.dieta.total}` : ''], ['Agua, l', (s) => n(s.agua)], ['Sueño, h', (s) => n(s.sueno)], ['Pasos', (s) => n(s.pasos, 0)], ['Cardio, kcal', (s) => n(s.cardio, 0)], ...ESCALAS.map(([k, t]): [string, (s: Semana) => string] => [`${t}, de 10`, (s) => n(s[k])]), ['Días con molestias', (s) => String(s.molestias || '')], ['Objetivos', (s) => s.objetivos === null ? '' : `${s.objetivos} %`]]
  const con = filas.filter(([, f]) => ss.some((s) => f(s)))
  return <div className="ancho-libre" tabIndex={0} role="region" aria-label="Tabla de seguimiento"><table className="tabla hoja-calculo"><thead><tr><th>Semana del</th>{ss.map((s) => <th key={s.lunes}>{corta(s.lunes)}</th>)}</tr></thead><tbody>{con.map(([t, f]) => <tr key={t}><th>{t}</th>{ss.map((s) => <td key={s.lunes} className="num">{f(s)}</td>)}</tr>)}</tbody></table></div>
}
const DIETA = { si: 'Sí', parcial: 'A medias', no: 'No' }
function PorDias({ x }: { x: Expediente }) {
  const [k, pon] = useState(28), ref = hoy(), por = new Map(x.dias.map((q) => [q.fecha, q])), fs = Array.from({ length: k }, (_, i) => sumar(ref, -i)), notas = fs.filter((f) => por.get(f)?.nota)
  return <><div className="ancho-libre" tabIndex={0} role="region" aria-label="Tabla de seguimiento"><table className="tabla hoja-calculo"><thead><tr><th>Día</th>{['Peso', 'Agua', 'Pasos', 'Cardio', 'Sueño', ...ESCALAS.map(([, t]) => t === 'Calidad del sueño' ? 'Calidad' : t), 'Dieta', 'Molestias'].map((t) => <th key={t}>{t}</th>)}</tr></thead><tbody>
    {fs.map((f) => { const q = por.get(f); return <tr key={f}><th>{DIAS[diaSemana(f) - 1]!.slice(0, 2)} {corta(f)}</th><td>{n(q?.peso, 2)}</td><td>{n(q?.agua, 2)}</td><td>{n(q?.pasos, 0)}</td><td>{n(q?.cardio, 0)}</td><td>{n(q?.sueno)}</td>{ESCALAS.map(([e]) => <td key={e}>{q?.[e] ?? ''}</td>)}<td>{q?.dieta ? DIETA[q.dieta] : ''}</td><td>{q?.molestia === undefined ? '' : q.molestia ? 'Sí' : 'No'}</td></tr> })}</tbody></table></div>
    {notas.length > 0 && <section><h2>Lo que ha escrito</h2><ul className="lista">{notas.map((f) => <li key={f} style={{ padding: '12px 0' }}><span className="suave chica">{corta(f)}</span><p>{por.get(f)!.nota}</p></li>)}</ul></section>}
    {k < 180 && x.dias[0] && x.dias[0].fecha < fs.at(-1)! && <button type="button" className="boton lleno" onClick={() => pon(k + 56)}>Ver días anteriores</button>}</>
}
/** Importa el «Registro de seguimiento» que se llevaba en Google Sheets. Primero enseña lo que ha entendido; no guarda nada hasta confirmarlo. */
function Traer({ cerrar }: { cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [t, pon] = useState<Traido | null>(null), [error, ponE] = useState(''), [van, ponVan] = useState<number | null>(null), para = useRef(false), amp = d.ampliado(x.id), corto = x.ficha.nombre.split(' ')[0]!
  useEffect(() => () => { para.current = true }, [])
  const lee = async (f: File) => {
    ponE(''); pon(null)
    try { const [{ leerHoja }, { interpretar }] = await Promise.all([import('../datos/hoja.ts'), import('../dominio/importar.ts')]), r = interpretar(await leerHoja(await f.arrayBuffer())); if (!r.dias.length && !r.medidas.length) ponE('No encuentro ni el diario ni las medidas en ese archivo. Tiene que ser el registro de seguimiento, descargado como Excel (.xlsx).'); else pon(r) } catch { ponE('No se puede leer. Ábrelo en Google Sheets y usa Archivo, Descargar, Microsoft Excel (.xlsx).') }
  }
  const nuevas = t?.medidas.filter((m) => !x.medidas.some((q) => q.fecha === m.fecha)) ?? [], kg = t?.dias.findLast((q) => q.peso)?.peso, pct = t?.ritmo !== undefined && kg ? Math.round((t.ritmo / kg) * 10000) / 100 : null
  const guarda = async () => {
    if (!t) return; let k = 0; ponVan(0)
    const previos = new Map(x.dias.map((q) => [q.fecha, suyo(q)]))
    for (const q of t.dias) { if (para.current) return; const a = previos.get(q.fecha); if (!await d.guardar('dia', `${x.id}:${q.fecha}`, x.id, a ? { ...q, comidas: a.comidas, ...(a.extras && { extras: a.extras }) } : q)) { ponVan(null); return ponE(`Se ha parado en el ${corta(q.fecha)}. Puedes volver a intentarlo: no se duplica nada.`) } ponVan(++k) }
    for (const m of nuevas) { if (!await d.guardar('medida', idMedida(x, m.fecha), x.id, m)) { ponVan(null); return ponE(`Se ha parado en las medidas del ${corta(m.fecha)}. Puedes volver a intentarlo.`) } await vista(d, x, m.fecha); ponVan(++k) }
    const f: Atleta = { ...x.ficha, metas: { ...x.ficha.metas, ...t.metas }, ...(t.pasos && { pasos: t.pasos }) }
    if (JSON.stringify(f) !== JSON.stringify(x.ficha)) await d.guardar('atleta', x.id, x.id, f)
    avisar('Seguimiento traído.'); cerrar()
  }
  return <Dialogo titulo="Traer de una hoja" cerrar={cerrar}>
    {!amp ? <p>{corto} tiene que aceptar antes el permiso ampliado, que explica que puedes pasar aquí el seguimiento que ya llevabas. Se lo pide su pantalla de Hoy.</p> : !t ? <>
      <p>Tu registro de seguimiento de Google Sheets: diario, medidas y objetivos. Descárgalo como Excel y elígelo aquí.</p>
      <label className="boton principal lleno">Elegir archivo<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="oculto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void lee(f) }} /></label></> : <>
      {t.cliente && <p>La hoja es de <b>{t.cliente}</b> y va a la ficha de <b>{x.ficha.nombre}</b>.</p>}
      <dl className="datos"><Dato t="Días" v={t.dias.length} /><Dato t="Controles de medidas" v={nuevas.length} /></dl>
      <ul className="cambios">{t.dias.length > 0 && <li>Del {corta(t.dias[0]!.fecha)} al {corta(t.dias.at(-1)!.fecha)}. Lo que {corto} ya haya anotado en la app no se toca.</li>}{t.medidas.length > nuevas.length && <li>{t.medidas.length - nuevas.length} controles ya estaban y se quedan como están.</li>}
        {[t.metas.agua && `Agua, ${num(t.metas.agua)} l al día`, t.metas.sueno && `Sueño, ${num(t.metas.sueno)} h`, t.pasos && `Pasos, ${num(t.pasos, 0)} al día`, t.metas.cardio && `Cardio, ${num(t.metas.cardio, 0)} kcal a la semana`, t.metas.peso && `Peso objetivo, ${num(t.metas.peso)} kg`, t.metas.inicio && `Primer control, ${corta(t.metas.inicio)}`].filter(Boolean).map((q) => <li key={String(q)}>{q}</li>)}
        {t.ritmo !== undefined && <li>Ritmo escrito en la hoja: {signo(t.ritmo, 2)} kg por semana{pct !== null && `, que es ${signo(pct, 2)} % de su peso`}. Ponlo tú en la ficha, porque allí se guarda como un margen.</li>}</ul>
      {t.dudas.length > 0 && <section className="pila junta"><h3>No se trae</h3><ul className="cambios">{t.dudas.slice(0, 12).map((q) => <li key={q}>{q}</li>)}{t.dudas.length > 12 && <li>Y {t.dudas.length - 12} más.</li>}</ul></section>}
      <button type="button" className="boton principal lleno" disabled={van !== null} onClick={() => void guarda()}>{van !== null ? `Guardando ${van} de ${t.dias.length + nuevas.length}` : 'Guardar en su ficha'}</button><button type="button" className="boton lleno" disabled={van !== null} onClick={() => pon(null)}>Elegir otro archivo</button></>}
    {error && <p className="error" role="alert">{error}</p>}
  </Dialogo>
}
