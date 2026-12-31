import { useMemo, useState } from 'react'
import { useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { macrosDia } from '../dominio/analisis.ts'
import { resumenItem, rutinaSemana, semanasDe } from '../dominio/bloque.ts'
import { borradorDieta, borradorRutina, fichaDe, hecho, type Hecho, type NoHay } from '../dominio/borrador.ts'
import { BUSCA, buscaDe, type Busca } from '../dominio/busca.ts'
import { resumenPauta } from '../dominio/deporte/tramos.ts'
import { corta, DIAS, hoy, num } from '../dominio/fechas.ts'
import type { Dieta, Inicial, Rutina } from '../dominio/tipos.ts'
import { fichaCon } from './ficha-con.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Lamina, Numero } from '../ui/piezas.tsx'
import { useUna } from '../ui/una.ts'
import './alta.css'

/** El primer plan, hecho con el cuestionario. Se calcula al abrir y no se guarda nada hasta que el preparador lo pide: como borrador, para retocarlo, o aprobado tal cual. */
export function Alta() {
  const { d, x, base } = useSujeto(), { avisar, avisarEnvio } = useMarco(), una = useUna(), [, ir] = useLocation(), n1 = x.ficha.nombre.split(' ')[0]!, ref = hoy(), i = x.inicial, lleva = x.ficha.servicio ?? 'completo', pesado = x.dias.findLast((q) => q.peso)?.peso
  // lo que falte lo puede poner él aquí mismo: sirve para esta cuenta y no cambia lo que respondió el atleta
  const [mas, ponMas] = useState<Partial<Inicial>>({}), y = useMemo(() => ({ ...x, inicial: i && { ...i, ...mas } }), [x, i, mas]), b = i && buscaDe({ ...i, ...mas })
  const r = useMemo(() => lleva === 'dieta' ? null : borradorRutina(y, d.ejercicios, ref, nuevoId, d.reglas), [y, d.ejercicios, ref, d.reglas, lleva]), q = useMemo(() => lleva === 'entreno' ? null : borradorDieta(y, d.alimentos, ref, nuevoId, d.reglas), [y, d.alimentos, ref, d.reglas, lleva])
  const [ficha, ponF] = useState(true), nueva = useMemo(() => i ? { ...fichaCon(x.ficha, i), ...fichaDe(x.ficha, { ...i, ...mas }) } : x.ficha, [x.ficha, i, mas]), cambiaF = JSON.stringify(nueva) !== JSON.stringify(x.ficha), [ocupado, ocupa] = useState(false)
  if (!i?.enviada) return <Lamina titulo="Primer plan"><h1>Falta su cuestionario</h1><p className="suave">Cuando {n1} lo responda, aquí tendrás una rutina y una dieta preparadas para revisar.</p></Lamina>
  const ya = (t: 'rutina' | 'dieta') => x.planes.find((p) => p.tipo === t && p.estado === 'borrador') ? 'borrador' : (t === 'rutina' ? x.rutina : x.dieta) ? 'activo' : null
  const guarda = async (t: 'rutina' | 'dieta', h: Hecho<Rutina | Dieta>) => { const id = nuevoId(); return await d.guardar('plan', id, x.id, { tipo: t, estado: 'borrador', version: 0, motivo: h.porque.join(' ').slice(0, 900), contenido: h.contenido, basadoEn: null, creado: new Date().toISOString(), ...(h.hasta && { hasta: h.hasta }) }) ? id : null }
  const cierra = async () => { const clave = 'inicial:' + i.enviada; if (ficha && cambiaF) await d.guardar('atleta', x.id, x.id, nueva); if (!x.aplazadas.some((z) => z.clave === clave)) await d.guardar('aplazada', `${x.id}:apl:${clave}`, x.id, { clave, hasta: '9999-12-31' }) }
  const hace = (cual: ('rutina' | 'dieta')[], aprueba: boolean) => una(async () => {
    ocupa(true); try { let bien = 0; for (const t of cual) { const h: Hecho<Rutina | Dieta> | NoHay | null = t === 'rutina' ? r : q; if (!h || !hecho(h) || ya(t)) continue; const id = await guarda(t, h); if (id && (!aprueba || await d.aprobar(id))) bien++ } if (!bien) return
      await cierra(); if (aprueba) avisarEnvio(`${cual.length > 1 ? 'Su primer plan ya está publicado' : cual[0] === 'rutina' ? 'Rutina publicada' : 'Dieta publicada'} para ${n1}.`); else avisar('Guardado como borrador. No lo ve hasta que lo apruebes.'); if (!aprueba) ir(`${base}/${cual[0]}`) } finally { ocupa(false) } })
  const salen = (['rutina', 'dieta'] as const).filter((t) => { const h: Hecho<Rutina | Dieta> | NoHay | null = t === 'rutina' ? r : q; return h && hecho(h) && !ya(t) }), ojos = ([r, q] as (Hecho<Rutina | Dieta> | NoHay | null)[]).flatMap((h) => h && hecho(h) ? h.ojo : [])
  return <Lamina titulo="Primer plan" ancho={1320}><div className="pila ancha alta">
    <header className="cab-pagina"><div><h1>Su primer plan</h1><p className="suave">Hecho con las respuestas de {n1}, del {corta(i.enviada.slice(0, 10))}. No ve nada hasta que lo apruebes.</p></div></header>
    <section className="alta-datos" aria-label="Con qué se ha hecho"><label className="campo"><span>Qué busca</span><select value={b ?? ''} onChange={(e) => ponMas({ ...mas, busca: e.target.value as Busca })}>{!b && <option value="">No queda claro: elígelo</option>}{(Object.keys(BUSCA) as Busca[]).map((k) => <option key={k} value={k}>{BUSCA[k]}</option>)}</select></label>
      {lleva !== 'entreno' && <label className="campo"><span>Peso (kg){pesado ? ', de su registro' : i.peso ? ', del cuestionario' : ''}</span><Numero v={pesado ?? mas.peso ?? i.peso ?? null} dec={1} max={350} disabled={!!pesado} alCambiar={(n) => ponMas({ ...mas, peso: n && n >= 25 ? n : undefined })} /></label>}
      {i.meta && <p className="alta-meta">«{i.meta}»</p>}</section>
    {ojos.length > 0 && <section className="decide-freno"><h3><Trazo n="atencion" />Míralo antes de aprobar</h3><ul>{[...new Set(ojos)].map((t) => <li key={t}>{t}</li>)}</ul></section>}
    <div className="alta-dos">
      {r && <Parte t="Rutina" n1={n1} h={r} ya={ya('rutina')} ver={`${base}/rutina`} ir={ir}>{hecho(r) && <VeRutina r={r.contenido} />}{!ya('rutina') && <button type="button" className="fila-boton" onClick={() => ir(`${base}/proponer`)}><span className="crece"><b>Proponer rutina de tu biblioteca</b><br /><span className="suave chica">En vez de esta, un bloque de tus rutas adaptado a sus respuestas.</span></span><Trazo n="delante" /></button>}</Parte>}
      {q && <Parte t="Dieta" n1={n1} h={q} ya={ya('dieta')} ver={`${base}/dieta`} ir={ir}>{hecho(q) && <VeDieta q={q.contenido} />}</Parte>}
    </div>
    {salen.length > 0 && <footer className="alta-pie">{cambiaF && <label className="marcar"><input type="checkbox" checked={ficha} onChange={(e) => ponF(e.target.checked)} /><i /><span>Pasar también a su ficha: {[nueva.fase !== x.ficha.fase && `fase de ${nueva.fase}`, nueva.nivel !== x.ficha.nivel && `nivel ${nueva.nivel}`, String(nueva.ritmo) !== String(x.ficha.ritmo) && `ritmo de ${num(nueva.ritmo[0], 1)} a ${num(nueva.ritmo[1], 1)} % por semana`, nueva.pasos !== x.ficha.pasos && `${num(nueva.pasos ?? 0, 0)} pasos al día`, nueva.limitaciones !== x.ficha.limitaciones && 'sus limitaciones', (nueva.alturaCm !== x.ficha.alturaCm || nueva.nacimiento !== x.ficha.nacimiento || nueva.sexo !== x.ficha.sexo) && 'sus datos'].filter(Boolean).join(', ') || 'su objetivo'}.</span></label>}
      <div className="fila envuelve"><button type="button" className="boton principal" disabled={ocupado} onClick={() => void hace(salen, true)}>{salen.length > 1 ? 'Aprobar rutina y dieta' : `Aprobar la ${salen[0]}`}</button><button type="button" className="boton" disabled={ocupado} onClick={() => void hace(salen, false)}>{salen.length > 1 ? 'Guardar en borrador y retocar' : 'Guardar y retocar'}</button></div></footer>}
  </div></Lamina>
}
function Parte({ t, n1, h, ya, ver, ir, children }: { t: string; n1: string; h: Hecho<unknown> | { falta: string[] }; ya: 'borrador' | 'activo' | null; ver: string; ir: (u: string) => void; children: React.ReactNode }) {
  const nombre = hecho(h) ? (h.contenido as Rutina | Dieta).nombre : ''
  if (ya) return <section className="pila"><h2>{t}</h2><p className="suave">{ya === 'borrador' ? 'Ya hay un borrador empezado. No se toca.' : 'Ya tiene una aprobada. No se toca.'}</p><button type="button" className="boton" onClick={() => ir(ver)}>{ya === 'borrador' ? 'Abrir el borrador' : `Ver su ${t.toLowerCase()}`}</button></section>
  if (!hecho(h)) return <section className="pila"><h2>{t}</h2><p>Para prepararla hace falta {h.falta.join('; ')}.</p><div className="fila envuelve"><button type="button" className="boton" onClick={() => ir(ver.replace(/[^/]+$/, 'mensajes'))}>Escribir a {n1}</button><button type="button" className="boton" onClick={() => ir(ver)}>Hacerla yo</button></div></section>
  return <section className="pila"><header><h2>{t}</h2><p className="alta-nombre">{nombre}</p></header><ul className="alta-porque">{h.porque.map((q) => <li key={q}>{q}</li>)}</ul>{children}</section>
}
function VeRutina({ r }: { r: Rutina }) {
  const { d } = useSujeto(), n = semanasDe(r), [k, pon] = useState(0), s = rutinaSemana(r, k)
  return <><div className="alta-semanas" role="group" aria-label="Semana">{Array.from({ length: n }, (_, w) => <button key={w} type="button" aria-pressed={k === w} aria-label={`Semana ${w + 1}${r.bloque?.semanas[w]?.descarga ? ', descarga' : ''}`} onClick={() => pon(w)}>{r.bloque?.semanas[w]?.descarga ? 'Desc.' : w + 1}</button>)}</div>
    <div className="alta-dias">{s.dias.map((q) => <details key={q.id} open><summary><span><b>{q.nombre}</b><span className="suave chica">{q.dia && DIAS[q.dia - 1]}. {q.items.reduce((a, z) => a + z.series, 0)} series</span></span></summary><ul>{q.items.map((z) => <li key={z.id}><span>{d.ejercicios.get(z.ejercicioId)?.nombre}</span><span className="suave num">{resumenItem(z)}</span></li>)}</ul></details>)}
      {!!r.otras?.length && <details open><summary><span><b>Fuera del gimnasio</b><span className="suave chica">{r.otras.length} sesiones por semana</span></span></summary><ul>{r.otras.map((o) => { let p = o.pauta; for (let w = 0; w <= k; w++) p = o.semanas?.[w] ?? p; return <li key={o.id}><span>{o.nombre}, {o.dia && DIAS[o.dia - 1]!.toLowerCase()}</span><span className="suave num">{resumenPauta(p, o.modalidad)}</span></li> })}</ul></details>}</div></>
}
function VeDieta({ q }: { q: Dieta }) {
  const { d } = useSujeto()
  return <div className="alta-dias">{q.dias.map((z, k) => { const m = macrosDia(z, d.alimentos); return <details key={z.id} open={!k}><summary><span><b>{z.nombre}</b><span className="suave chica num">{num(m.kcal, 0)} kcal. {num(m.p, 0)} g de proteína, {num(m.h, 0)} de hidratos, {num(m.g, 0)} de grasa</span></span></summary>{z.comidas.map((c) => <div key={c.id} className="alta-comida"><h4>{c.nombre} <span className="suave num">{c.hora}</span></h4><ul>{c.items.map((i) => <li key={i.id}><span>{d.alimentos.get(i.alimentoId)?.nombre}{i.cambios?.length ? <span className="suave chica"> o {i.cambios.map((w) => `${d.alimentos.get(w.alimentoId)?.nombre.toLowerCase()} (${num(w.gramos, 0)} g)`).join(', ')}</span> : null}</span><span className="suave num">{num(i.gramos, 0)} g</span></li>)}</ul></div>)}</details> })}</div>
}
