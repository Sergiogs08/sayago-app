import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { descarga, dietaDe, diferencias, macros, macrosDia, nivelVolumen, volumenPrevisto } from '../dominio/analisis.ts'
import { corta, DIAS, diasEntre, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Comida, type DiaRutina, type Dieta, type ItemRutina, type Plan, type Rutina, type TipoDia } from '../dominio/tipos.ts'
import { resumenItem } from '../atleta/acciones.ts'
import { fotoDe, FOTOS, rutaFoto, SIN_FOTO } from '../dominio/fotos.ts'
import { Foto } from '../ui/Foto.tsx'
import { Comido } from './Comido.tsx'
import { Pedidos } from '../ui/Pedidos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Ajuste, Confirmar, Dialogo, Fecha, Lamina, Numero, Selector } from '../ui/piezas.tsx'

type Tipo = Plan['tipo']
const VACIO = { rutina: (): Rutina => ({ nombre: 'Rutina nueva', dias: [{ id: nuevoId(), nombre: 'Día 1', dia: 1, items: [] }] }), dieta: (): Dieta => ({ nombre: 'Dieta nueva', dias: [{ id: nuevoId(), nombre: 'Todos los días', cuando: 'siempre', comidas: [] }] }) }
const cambiar = <T extends { id: string }>(xs: T[], id: string, c: Partial<T>) => xs.map((q) => q.id === id ? { ...q, ...c } : q)
const mover = <T,>(xs: T[], i: number, a: number) => { const n = [...xs]; if (a < 0 || a >= n.length) return xs; n.splice(a, 0, n.splice(i, 1)[0]!); return n }

export function EditorPlan({ tipo }: { tipo: Tipo }) {
  const { x } = useSujeto(), b = x.planes.findLast((p) => p.tipo === tipo && p.estado === 'borrador')
  return b ? <Borrador key={b.id} plan={b} /> : <Vigente tipo={tipo} />
}

/** Lo que ve ahora el atleta. Modificarlo crea un borrador: lo aprobado nunca se edita. */
function Vigente({ tipo }: { tipo: Tipo }) {
  const { d, x, base } = useSujeto(), act = tipo === 'rutina' ? x.rutina : x.dieta, [copia, ponC] = useState(false), n1 = x.ficha.nombre.split(' ')[0]
  const crear = (contenido: Rutina | Dieta, motivo = '') => d.guardar('plan', nuevoId(), x.id, { tipo, estado: 'borrador', version: 0, motivo, contenido, basadoEn: act?.id ?? null, creado: new Date().toISOString() })
  const otros = d.atletas.flatMap((q) => { const p = tipo === 'rutina' ? q.rutina : q.dieta; return p && q.id !== x.id ? [{ id: q.id, nombre: p.contenido.nombre, detalle: `${q.ficha.nombre}, ${q.ficha.fase}`, c: p.contenido }] : [] })
  return (
    <Lamina titulo={tipo === 'rutina' ? 'Rutina' : 'Dieta'}>
      <div className="pila ancha">
        <header>{act ? <><h1>{act.contenido.nombre}</h1><p className="suave">Versión {act.version}, desde el {corta(act.aprobado!.slice(0, 10))}. {act.motivo}{act.hasta && ` ${diasEntre(hoy(), act.hasta) < 0 ? 'Caducó' : 'Dura hasta'} el ${corta(act.hasta)}.`}</p></> : <><h1>Sin {tipo} activa</h1><p className="suave">{n1} no ve nada en {tipo === 'rutina' ? 'Entreno' : 'Dieta'} hasta que apruebes una.</p></>}</header>
        <div className="pila junta">
          {act && <button type="button" className="boton principal lleno" onClick={() => void crear(act.contenido)}>Modificar la {tipo}</button>}
          {act && tipo === 'rutina' && <button type="button" className="boton lleno" onClick={() => void crear(descarga(act.contenido as Rutina), 'Semana de descarga: menos series y más margen para recuperar.')}>Preparar una descarga</button>}
          <button type="button" className={'boton lleno' + (act ? '' : ' principal')} onClick={() => void crear(VACIO[tipo]())}>Crear desde cero</button>
          {otros.length > 0 && <button type="button" className="boton lleno" onClick={() => ponC(true)}>Copiar la de otro atleta</button>}
          {act && <Link href={`${base}/revision/cambios`} className="enlace">Ver todas las versiones</Link>}
        </div>
        {act && tipo === 'rutina' && (act.contenido as Rutina).dias.map((q) => <section key={q.id}><h2>{q.nombre}{q.dia && <span className="suave">, {DIAS[q.dia - 1]!.toLowerCase()}</span>}</h2><ul className="lista">{q.items.map((i) => <li key={i.id} className="fila entre" style={{ padding: '10px 0' }}><span>{d.ejercicios.get(i.ejercicioId)?.nombre}</span><span className="suave num chica fijo">{resumenItem(i)}</span></li>)}</ul></section>)}
        {tipo === 'dieta' ? <Comido /> : <Pedidos />}
        {act && tipo === 'dieta' && (act.contenido as Dieta).dias.map((q) => { const m = macrosDia(q, d.alimentos); return <section key={q.id}><h2>{q.nombre}</h2><p className="suave num">{num(m.kcal, 0)} kcal. {num(m.p, 0)} g de proteína, {num(m.h, 0)} de hidratos, {num(m.g, 0)} de grasa.</p><ul className="lista">{q.comidas.map((c) => <li key={c.id} className="pila junta" style={{ padding: '14px 0' }}><Foto c={c} clase="redonda" /><div><b>{c.nombre}</b> <span className="suave num">{c.hora}</span><p className="suave chica">{c.items.map((i) => `${d.alimentos.get(i.alimentoId)?.nombre} ${i.gramos} g`).join(', ') || 'Comida libre'}</p></div></li>)}</ul></section> })}
      </div>
      {copia && <Selector titulo={`Copiar una ${tipo}`} op={otros} elegir={(id) => void crear(otros.find((o) => o.id === id)!.c)} cerrar={() => ponC(false)} />}
    </Lamina>
  )
}

function Borrador({ plan }: { plan: Plan & { id: string } }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [c, ponC] = useState(plan.contenido), [motivo, ponM] = useState(plan.motivo), [hasta, ponH] = useState(plan.hasta ?? ''), [guardado, ponG] = useState(true), [fuera, ponF] = useState(false), [ocupado, ponO] = useState(false)
  const base = x.planes.find((p) => p.id === plan.basadoEn)?.contenido ?? null, act = plan.tipo === 'rutina' ? x.rutina : x.dieta, n1 = x.ficha.nombre.split(' ')[0], decision = useRef<HTMLElement>(null)
  // Se guarda solo, medio segundo después del último cambio y también al salir de la pantalla
  const vivo = useRef({ c, motivo, hasta, sucio: false, cerrado: false }); vivo.current.c = c; vivo.current.motivo = motivo; vivo.current.hasta = hasta
  const guardar = useCallback((cambios?: string[]) => { vivo.current.sucio = false; const { id: _i, ...p } = plan; return d.guardar('plan', plan.id, x.id, { ...p, contenido: vivo.current.c, motivo: vivo.current.motivo, hasta: vivo.current.hasta || undefined, ...(cambios && { cambios }) }) }, [d, plan.id, x.id]) // eslint-disable-line
  const primera = useRef(true)
  useEffect(() => { if (primera.current) { primera.current = false; return } vivo.current.sucio = true; ponG(false); const h = setTimeout(() => { if (vivo.current.sucio && !vivo.current.cerrado) void guardar().then((ok) => ponG(ok)) }, 500); return () => clearTimeout(h) }, [c, motivo, hasta, guardar])
  useEffect(() => { const f = () => { if (vivo.current.sucio && !vivo.current.cerrado) void guardar() }; addEventListener('pagehide', f); return () => { removeEventListener('pagehide', f); f() } }, [guardar])
  const cs = useMemo(() => [...diferencias(base, c, plan.tipo, d.ejercicios, d.alimentos), ...(base && (act?.hasta ?? '') !== hasta ? [hasta ? `Dura hasta el ${corta(hasta)}` : 'Sin fecha de fin'] : [])], [base, c, plan.tipo, d.ejercicios, d.alimentos, act?.hasta, hasta])
  const aprobar = async () => { ponO(true); vivo.current.cerrado = true; if (await guardar(cs.slice(0, 60).map((q) => q.slice(0, 300))) && await d.aprobar(plan.id)) avisar(`${plan.tipo === 'rutina' ? 'Rutina' : 'Dieta'} aprobada. ${n1} ya la tiene.`); else { vivo.current.cerrado = false; ponO(false) } }
  const lleno = plan.tipo === 'rutina' ? (c as Rutina).dias.some((q) => q.items.length) : (c as Dieta).dias.some((q) => q.comidas.some((m) => m.items.length || m.libre)), falta = !lleno ? 'Añade contenido antes de aprobar' : motivo.trim().length < 8 ? 'Escribe el motivo para aprobar' : base && !cs.length ? 'Todavía no hay cambios' : ''
  const irADecidir = () => { decision.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); decision.current?.querySelector('textarea')?.focus({ preventScroll: true }) }
  return (
    <Lamina titulo={`Borrador de ${plan.tipo}`} ancho={1180} pie={<div className="fila"><span className="crece suave chica" role="status">{guardado ? 'Borrador guardado.' : 'Guardando.'} {cs.length ? `${cs.length} ${cs.length === 1 ? 'cambio' : 'cambios'}` : 'Sin cambios'}</span><button type="button" className="boton chico" onClick={irADecidir}>Revisar y aprobar</button></div>}>
      <div className="dos lado">
        <div className="pila ancha">
          <header className="pila"><p className="suave">Borrador. {n1} {act ? `sigue viendo la versión ${act.version}` : 'todavía no ve nada'}.</p>
            <label className="campo"><span>Nombre</span><input value={c.nombre} maxLength={80} onChange={(e) => ponC({ ...c, nombre: e.target.value })} /></label></header>
          {plan.tipo === 'rutina' ? <Rutina_ c={c as Rutina} pon={ponC} /> : <Dieta_ c={c as Dieta} pon={ponC} />}
          <label className="campo"><span>Indicaciones generales</span><textarea value={c.notas ?? ''} maxLength={2000} onChange={(e) => ponC({ ...c, notas: e.target.value || undefined })} /></label>
        </div>
        <aside className="pila ancha">
          {plan.tipo === 'rutina' && <Volumen c={c as Rutina} />}
          <section className="pila" ref={decision}><h2>{base ? 'Qué cambia' : 'Qué incluye'}</h2>{cs.length ? <ul className="cambios">{cs.map((q) => <li key={q}>{q}</li>)}</ul> : <p className="suave">Nada todavía.</p>}
            <label className="campo"><span>Motivo. Lo leerá {n1}</span><textarea value={motivo} maxLength={1000} onChange={(e) => ponM(e.target.value)} placeholder="Por qué haces este cambio" /></label>
            <Fecha etiqueta="Dura hasta, si quieres que te avise para renovarla" min={hoy()} v={hasta} alCambiar={(q) => ponH(q)} />
            <button type="button" className="boton principal lleno" disabled={!!falta || ocupado} onClick={() => void aprobar()}>{falta || `Aprobar ${plan.tipo}`}</button>
            <button type="button" className="boton lleno peligro" onClick={() => ponF(true)}>Descartar borrador</button></section>
        </aside>
      </div>
      {fuera && <Confirmar titulo="Descartar borrador" texto={act ? `${n1} se queda con la versión ${act.version}. Pierdes los cambios de este borrador.` : 'Pierdes este borrador.'} boton="Descartar" cerrar={() => ponF(false)} hacer={() => { vivo.current.cerrado = true; return d.descartar(plan.id) }} />}
    </Lamina>
  )
}

function Volumen({ c }: { c: Rutina }) {
  const { d, x } = useSujeto(), v = volumenPrevisto(c, d.ejercicios), ms = IDS_MUSCULO.filter((m) => v[m] > 0 || x.ficha.volumen[m])
  if (!ms.length) return null
  return <section><h2>Series por semana</h2><ul className="lista">{ms.map((m) => { const o = x.ficha.volumen[m], n = nivelVolumen(v[m], o); return <li key={m} className="fila entre" style={{ padding: '8px 0' }}><span>{MUSCULOS[m].nombre}</span><span className="num fijo"><b className={n === 'alto' || (n === 'bajo' || n === 'nada') && o ? 'fuera' : ''}>{num(v[m])}</b>{o && <span className="suave"> / {o[0]}–{o[1]}</span>}</span></li> })}</ul></section>
}

function Dias<T extends { id: string; nombre: string }>({ dias, sel, elegir, anadir, max }: { dias: T[]; sel: string; elegir: (id: string) => void; anadir: () => void; max: number }) {
  return <div className="dias" role="group" aria-label="Días">{dias.map((q) => <button key={q.id} type="button" className="boton chico" aria-pressed={q.id === sel} onClick={() => elegir(q.id)}>{q.nombre}</button>)}{dias.length < max && <button type="button" className="boton chico" onClick={anadir}>Añadir día</button>}</div>
}

function Rutina_({ c, pon }: { c: Rutina; pon: (c: Rutina) => void }) {
  const { d } = useSujeto(), [sel, ponS] = useState(c.dias[0]?.id ?? ''), dia = c.dias.find((q) => q.id === sel) ?? c.dias[0], [ab, abrir] = useState<string | null>(null), [busca, ponB] = useState<string | null>(null)
  const pd = (q: Partial<DiaRutina>) => pon({ ...c, dias: cambiar(c.dias, dia!.id, q) }), pi = (id: string, q: Partial<ItemRutina>) => pd({ items: cambiar(dia!.items, id, q) })
  const nuevoDia = () => { const id = nuevoId(), usados = c.dias.map((q) => q.dia); pon({ ...c, dias: [...c.dias, { id, nombre: `Día ${c.dias.length + 1}`, dia: [1, 2, 3, 4, 5, 6, 7].find((q) => !usados.includes(q)) ?? null, items: [] }] }); ponS(id) }
  const op = [...d.ejercicios.values()].map((e) => ({ id: e.id, nombre: e.nombre, detalle: `${e.primarios.map((m) => MUSCULOS[m].nombre).join(', ')}. ${e.equipo}` })).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const elegir = (id: string) => { if (busca === 'nuevo') { const n = nuevoId(); pd({ items: [...dia!.items, { id: n, ejercicioId: id, series: 3, repMin: 8, repMax: 12, rir: 2, descanso: 120 }] }); abrir(n) } else pi(busca!, { ejercicioId: id }) }
  return (
    <section className="pila"><Dias dias={c.dias} sel={dia?.id ?? ''} elegir={(id) => { ponS(id); abrir(null) }} anadir={nuevoDia} max={7} />
      {dia && <>
        <div className="rejilla"><label className="campo"><span>Nombre del día</span><input value={dia.nombre} maxLength={60} onChange={(e) => pd({ nombre: e.target.value })} /></label><label className="campo"><span>Cuándo</span><select value={dia.dia ?? ''} onChange={(e) => pd({ dia: e.target.value ? +e.target.value : null })}><option value="">Día libre</option>{DIAS.map((q, i) => <option key={q} value={i + 1}>{q}</option>)}</select></label></div>
        {dia.items.length > 0 && <p className="suave chica">Pulsa la cámara en los ejercicios que quieras que te grabe cada semana.</p>}
        <ol className="lista">{dia.items.map((i, k) => { const ej = d.ejercicios.get(i.ejercicioId), a = ab === i.id; return (
          <li key={i.id}><div className="fila con-camara"><button type="button" className="fila-boton" aria-expanded={a} onClick={() => abrir(a ? null : i.id)}><span className="crece"><b>{ej?.nombre ?? 'Ejercicio retirado'}</b><br /><span className="suave num chica">{resumenItem(i)}, descanso {i.descanso} s</span></span><span className="oro">{a ? 'Cerrar' : 'Cambiar'}</span></button><button type="button" className="camara" aria-pressed={!!i.video} aria-label={`Pedir vídeo de ${ej?.nombre ?? 'este ejercicio'}`} onClick={() => pi(i.id, { video: i.video ? undefined : true })}><Trazo n="camara" /></button></div>
            {a && <div className="pila detalle"><div className="ajustes">
              <Ajuste nombre="Series" v={i.series} min={1} max={12} alCambiar={(series) => pi(i.id, { series })} /><Ajuste nombre="RIR" v={i.rir} max={6} alCambiar={(rir) => pi(i.id, { rir })} />
              <Ajuste nombre="Reps mínimas" v={i.repMin} min={1} max={60} alCambiar={(repMin) => pi(i.id, { repMin, repMax: Math.max(repMin, i.repMax) })} /><Ajuste nombre="Reps máximas" v={i.repMax} min={1} max={60} alCambiar={(repMax) => pi(i.id, { repMax, repMin: Math.min(repMax, i.repMin) })} />
              <Ajuste nombre="Descanso" u="s" v={i.descanso} paso={15} max={600} alCambiar={(descanso) => pi(i.id, { descanso })} /></div>
              <label className="campo"><span>Nota para el atleta</span><input value={i.nota ?? ''} maxLength={400} onChange={(e) => pi(i.id, { nota: e.target.value || undefined })} /></label>
              <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => ponB(i.id)}>Cambiar ejercicio</button><button type="button" className="boton chico" aria-label="Subir en el orden" disabled={!k} onClick={() => pd({ items: mover(dia.items, k, k - 1) })}><Trazo n="arriba" /></button><button type="button" className="boton chico" aria-label="Bajar en el orden" disabled={k + 1 === dia.items.length} onClick={() => pd({ items: mover(dia.items, k, k + 1) })}><Trazo n="abajo" /></button><button type="button" className="boton chico peligro" onClick={() => pd({ items: dia.items.filter((q) => q.id !== i.id) })}>Quitar</button></div></div>}</li>) })}</ol>
        <div className="fila envuelve"><button type="button" className="boton" disabled={dia.items.length >= 20} onClick={() => ponB('nuevo')}>Añadir ejercicio</button>{c.dias.length > 1 && <button type="button" className="enlace" onClick={() => { pon({ ...c, dias: c.dias.filter((q) => q.id !== dia.id) }); ponS('') }}>Quitar este día</button>}</div>
      </>}
      {busca && <Selector titulo={busca === 'nuevo' ? 'Añadir ejercicio' : 'Cambiar ejercicio'} op={op} elegir={elegir} cerrar={() => ponB(null)} />}
    </section>
  )
}

const CUANDO = [['siempre', 'Todos los días'], ['entreno', 'Días de entreno'], ['descanso', 'Días sin entreno'], ['dias', 'Días concretos']] as const
function Dieta_({ c, pon }: { c: Dieta; pon: (c: Dieta) => void }) {
  const { d, x } = useSujeto(), [sel, ponS] = useState(c.dias[0]?.id ?? ''), dia = c.dias.find((q) => q.id === sel) ?? c.dias[0], [busca, ponB] = useState<string | null>(null), [ab, abrir] = useState<string | null>(null), [fotoPara, ponFoto] = useState<string | null>(null)
  const pd = (q: Partial<TipoDia>) => pon({ ...c, dias: cambiar(c.dias, dia!.id, q) }), pc = (id: string, q: Partial<Comida>) => pd({ comidas: cambiar(dia!.comidas, id, q) })
  const m = dia && macrosDia(dia, d.alimentos), kg = x.dias.findLast((q) => q.peso)?.peso
  const nuevoDia = () => { const id = nuevoId(); pon({ ...c, dias: [...c.dias, { ...(dia ? structuredClone(dia) : { comidas: [] }), id, nombre: 'Día sin entreno', cuando: 'descanso' }] }); ponS(id) }
  const suyos = dia?.dias ?? [], quitarA = (n: number, de: TipoDia[]) => de.map((q) => q.dias?.includes(n) ? { ...q, dias: q.dias.filter((v) => v !== n) } : q)
  const alternar = (n: number) => pon({ ...c, dias: suyos.includes(n) ? cambiar(c.dias, dia!.id, { dias: suyos.filter((v) => v !== n) }) : cambiar(quitarA(n, c.dias), dia!.id, { dias: [...suyos, n].sort() }) })
  const libre1 = () => { const v = new Set(c.dias.flatMap((q) => q.dias ?? [])); return DIAS.map((_, i) => i + 1).find((n) => !v.has(n)) }
  const semana = () => { const l = lunes(hoy()), dias = DIAS.map((t, i) => { const de = dietaDe(c, x.rutina?.contenido ?? null, sumar(l, i))!; return { ...structuredClone(de), id: nuevoId(), nombre: t, cuando: 'siempre' as const, dias: [i + 1], comidas: de.comidas.map((q) => ({ ...structuredClone(q), id: nuevoId() })) } }); pon({ ...c, dias }); ponS(dias[0]!.id); abrir(null) }
  const op = [...d.alimentos.values()].map((a) => ({ id: a.id, nombre: a.nombre, detalle: `${num(a.kcal, 0)} kcal. P ${num(a.p)}, H ${num(a.h)}, G ${num(a.g)} por 100 g` })).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const elegir = (id: string) => { const [cid, iid] = busca!.split('|') as [string, string], co = dia!.comidas.find((q) => q.id === cid)!; if (iid === 'nuevo') pc(cid, { items: [...co.items, { id: nuevoId(), alimentoId: id, gramos: d.alimentos.get(id)?.unidad?.gramos ?? 100 }] }); else pc(cid, { items: cambiar(co.items, iid, { alimentoId: id }) }) }
  return (
    <section className="pila"><Dias dias={c.dias} sel={dia?.id ?? ''} elegir={(id) => { ponS(id); abrir(null) }} anadir={nuevoDia} max={7} />
      {dia && m && <>
        <div className="rejilla"><label className="campo"><span>Nombre del día</span><input value={dia.nombre} maxLength={60} onChange={(e) => pd({ nombre: e.target.value })} /></label><label className="campo"><span>Cuándo</span><select value={dia.dias ? 'dias' : dia.cuando} onChange={(e) => { const v = e.target.value; if (v === 'dias') { const n = libre1(); pd({ cuando: 'siempre', dias: n ? [n] : [] }) } else pd({ cuando: v as TipoDia['cuando'], dias: undefined }) }}>{CUANDO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label></div>
        {dia.dias && <div className="dias-suyos" role="group" aria-label="Días de la semana">{DIAS.map((t, i) => <button key={t} type="button" aria-label={t} aria-pressed={suyos.includes(i + 1)} onClick={() => alternar(i + 1)}>{i === 2 ? 'X' : t[0]}</button>)}</div>}
        {c.dias.length < 7 && dia.comidas.length > 0 && <button type="button" className="boton lleno" onClick={semana}>Separar de lunes a domingo</button>}
        <dl className="datos tarjeta">{([['Energía', m.kcal, 'kcal'], ['Proteína', m.p, 'g'], ['Hidratos', m.h, 'g'], ['Grasa', m.g, 'g']] as const).map(([t, v, u]) => <div key={t} className="dato"><dt>{t}</dt><dd>{num(v, 0)}<small> {u}</small></dd>{kg && u === 'g' && <p className="suave chica num">{num(v / kg, 1)} g/kg</p>}</div>)}</dl>
        <ol className="lista">{dia.comidas.map((co, k) => { const a = ab === co.id, t = macros(co.items, d.alimentos); return (
          <li key={co.id}><button type="button" className="fila-boton" aria-expanded={a} onClick={() => abrir(a ? null : co.id)}><span className="crece"><b>{co.nombre}</b> <span className="suave num">{co.hora}</span><br /><span className="suave num chica">{num(t.kcal, 0)} kcal, {num(t.p, 0)} g de proteína</span></span><span className="oro">{a ? 'Cerrar' : 'Cambiar'}</span></button>
            {a && <div className="pila detalle"><Foto c={co} clase="redonda" /><button type="button" className="boton chico" style={{ justifySelf: 'start' }} onClick={() => ponFoto(co.id)}>{fotoDe(co) ? 'Cambiar foto' : 'Poner foto'}</button><div className="rejilla"><label className="campo"><span>Nombre</span><input value={co.nombre} maxLength={60} onChange={(e) => pc(co.id, { nombre: e.target.value })} /></label><label className="campo"><span>Hora</span><input type="time" value={co.hora} onChange={(e) => e.target.value && pc(co.id, { hora: e.target.value })} /></label></div>
              <ul className="pila">{co.items.map((i) => { const al = d.alimentos.get(i.alimentoId); return <li key={i.id} className="fila"><button type="button" className="crece" style={{ minHeight: 48 }} onClick={() => ponB(`${co.id}|${i.id}`)}><b>{al?.nombre ?? 'Alimento retirado'}</b><br /><span className="suave chica num">{num(macros([i], d.alimentos).kcal, 0)} kcal{al?.unidad && `, ${num(i.gramos / al.unidad.gramos, 1)} ${al.unidad.nombre}`}</span></button><Numero className="entrada" style={{ width: 82, textAlign: 'center' }} aria-label={`Gramos de ${al?.nombre}`} dec={0} max={3000} v={i.gramos} alCambiar={(n) => pc(co.id, { items: cambiar(co.items, i.id, { gramos: n ?? 0 }) })} /><span className="suave">g</span><button type="button" className="enlace" aria-label={`Quitar ${al?.nombre}`} onClick={() => pc(co.id, { items: co.items.filter((q) => q.id !== i.id) })}>Quitar</button></li> })}</ul>
              <label className="marcar"><input type="checkbox" checked={!!co.libre} onChange={(e) => pc(co.id, { libre: e.target.checked || undefined })} /><i /><span><b>Comida libre</b><br /><span className="suave chica">Come lo que quiera y lo apunta. Tú lo ves aquí.</span></span></label>
              <label className="campo"><span>Nota</span><input value={co.nota ?? ''} maxLength={400} onChange={(e) => pc(co.id, { nota: e.target.value || undefined })} /></label>
              <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => ponB(`${co.id}|nuevo`)}>Añadir alimento</button><button type="button" className="boton chico" aria-label="Subir en el orden" disabled={!k} onClick={() => pd({ comidas: mover(dia.comidas, k, k - 1) })}><Trazo n="arriba" /></button><button type="button" className="boton chico peligro" onClick={() => pd({ comidas: dia.comidas.filter((q) => q.id !== co.id) })}>Quitar comida</button></div></div>}</li>) })}</ol>
        <div className="fila envuelve"><button type="button" className="boton" disabled={dia.comidas.length >= 10} onClick={() => { const id = nuevoId(); pd({ comidas: [...dia.comidas, { id, nombre: `Comida ${dia.comidas.length + 1}`, hora: ['08:00', '11:00', '14:00', '18:00', '21:30'][dia.comidas.length] ?? '22:30', items: [] }] }); abrir(id) }}>Añadir comida</button>{c.dias.length > 1 && <button type="button" className="enlace" onClick={() => { pon({ ...c, dias: c.dias.filter((q) => q.id !== dia.id) }); ponS('') }}>Quitar este día</button>}</div>
      </>}
      {fotoPara && dia && (() => { const co = dia.comidas.find((q) => q.id === fotoPara)!, act = fotoDe(co)?.id, elige = (foto?: string) => { pc(co.id, { foto }); ponFoto(null) }; return <Dialogo titulo="Foto del plato" cerrar={() => ponFoto(null)}><div className="fila envuelve"><button type="button" className="boton chico" onClick={() => elige()}>La que mejor encaje</button><button type="button" className="boton chico" onClick={() => elige(SIN_FOTO)}>Sin foto</button></div><div className="elige-foto">{FOTOS.map((f) => <button key={f.id} type="button" aria-pressed={act === f.id} onClick={() => elige(f.id)}><img className="foto" src={rutaFoto(f)} alt="" loading="lazy" width={1080} height={450} />{f.nombre}</button>)}</div></Dialogo> })()}
      {busca && <Selector titulo="Elegir alimento" op={op} elegir={elegir} cerrar={() => ponB(null)} />}
    </section>
  )
}
