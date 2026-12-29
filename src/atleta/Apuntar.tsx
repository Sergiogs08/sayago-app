import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { busca, prepara, type Hallado } from '../alimentos/catalogo.ts'
import { nuevoId } from '../datos/almacen.ts'
import { extrasDe } from '../dominio/analisis.ts'
import { llano } from '../dominio/buscar.ts'
import { plural } from '../dominio/compra.ts'
import { num } from '../dominio/fechas.ts'
import { aParte, apunte, corriente, deAlimento, deDespensa, deExtra, diario, enGramos, habituales, medidasDe, objetivo, porcion, type Comestible, type Medida } from '../dominio/nutricion.ts'
import type { Despensa, Extra, Parte } from '../dominio/tipos.ts'
import { motor } from '../escena/motor.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo, Numero, Segmento } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'

const Etiqueta = lazy(() => import('./Etiqueta.tsx').then((m) => ({ default: m.Etiqueta }))), Contar = lazy(() => import('./Contar.tsx').then((m) => ({ default: m.Contar })))
const Escaner = lazy(() => import('./Escaner.tsx').then((m) => ({ default: m.Escaner }))), Receta = lazy(() => import('./Receta.tsx').then((m) => ({ default: m.Receta })))
const mayus = (s: string) => s[0]!.toUpperCase() + s.slice(1), n1 = (v: number) => num(v, v % 1 && v < 10 ? 1 : 0)
export const cuanto = (n: number, m: Medida) => m.id === 'g' ? `${n1(n)} ${m.nombre}` : `${num(n, n % 1 ? 1 : 0)} ${plural(m.nombre, n)}`
/** Cantidad con la que se ofrece algo la primera vez: una unidad suya o 100 */
const primera = (c: Comestible): [number, Medida] => { const ms = medidasDe(c); return ms[0]!.id === 'u' ? [1, ms[0]!] : [100, ms[0]!] }
const MACRO = [['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const, MAS = [['fib', 'Fibra'], ['az', 'Azúcares'], ['sat', 'Saturadas'], ['sal', 'Sal']] as const
const MARCAS = ['Hacendado', 'Carrefour', 'Lidl', 'Dia', 'Eroski', 'Consum', 'Aldi', 'Danone', 'ElPozo', "McDonald's", 'Burger King', 'KFC', 'Starbucks', 'Prozis', 'Myprotein', 'HSN']
interface Fila { c: Comestible; g: number; medida: string }
type Mano = { nombre: string; marca: string; kcal: number | null; p: number | null; h: number | null; g: number | null; fib: number | null; peso: number | null; codigo?: string; id?: string; creado?: string; /** lo demás de la etiqueta */ mas?: { az?: number; sat?: number; sal?: number } }

/** Buscar, elegir cantidad y apuntar. Lo de siempre se apunta de un toque en «+». Con `elige` no apunta: devuelve el ingrediente. */
export function Apuntar({ f, comidaId, libre: deLibre, edita, elige, cerrar }: { f: string; comidaId?: string; libre?: boolean; edita?: Extra; elige?: (p: Parte) => void; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), inicial = edita ? deExtra(edita, d.alimentos) : null
  const dr = useMemo(() => diario(x, f, d.alimentos), [x, f, d.alimentos]), abierta = dr.modo !== 'cerrada' || !dr.plan, [sitio, ponS] = useState(edita?.comidaId ?? comidaId ?? '')
  const [modo, ponM] = useState<'buscar' | 'mano' | 'contar' | 'nuevo' | 'escaner' | 'receta' | 'comida'>(edita && !inicial ? 'mano' : 'buscar'), [q, ponQ] = useState(''), [c, ponC] = useState<Comestible | null>(inicial), [vista, ponV] = useState<'siempre' | 'favoritos' | 'mios'>('siempre')
  const [m, ponMed] = useState<Medida>(() => inicial ? medidasDe(inicial)[0]! : { id: 'g', nombre: 'g', gramos: 1 }), [n, ponN] = useState<number | null>(edita?.gramos && inicial ? Math.round((edita.gramos / medidasDe(inicial)[0]!.gramos) * 100) / 100 : null), [cocido, ponCo] = useState(false), [libre, ponL] = useState(edita?.libre ?? deLibre ?? false), [masDe, ponMasDe] = useState(false)
  const [mano, ponMano] = useState<Mano>({ nombre: edita?.nombre ?? '', marca: '', kcal: edita?.kcal ?? null, p: edita && !edita.sin?.includes('p') ? edita.p || null : null, h: edita && !edita.sin?.includes('h') ? edita.h || null : null, g: edita && !edita.sin?.includes('g') ? edita.g || null : null, fib: edita?.fib ?? null, peso: null })
  const [r, ponR] = useState<(Hallado & { q: string }) | 'cargando' | 'falla' | null>(null), [todo, ponTodo] = useState(false), ocupado = useRef(false), caja = useRef<HTMLInputElement>(null), hechos = useRef(0), [cuantos, ponCuantos] = useState(0)
  const [obra, ponObra] = useState<string | null>(null) // receta o comida guardada que se está cambiando
  useEffect(prepara, [])
  const k = q.trim()
  // el catálogo se busca en su hilo; una respuesta vieja no pisa la de lo último que se ha escrito
  useEffect(() => { if (k.length < 2) { ponR(null); return } let vale = true; const t = setTimeout(() => { ponR((a) => a && a !== 'falla' ? a : 'cargando'); busca(k, 0, todo).then((h) => { if (vale) ponR({ ...h, q: k }) }).catch(() => { if (vale) ponR('falla') }) }, 60); return () => { vale = false; clearTimeout(t) } }, [k, todo])
  const favs = useMemo(() => new Map(x.despensa.flatMap((q) => q.tipo === 'favorito' ? [[q.clave, q.si] as const] : [])), [x.despensa])
  const propios = useMemo(() => x.despensa.flatMap((q) => { const o = deDespensa(q.id, q); return o ? [o] : [] }), [x.despensa]), basicos = useMemo(() => [...d.alimentos.values()].map(deAlimento), [d.alimentos])
  const siempre = useMemo(() => habituales(x, f, d.alimentos, sitio || undefined, 40), [x, f, d.alimentos, sitio])
  const fila = (o: Comestible): Fila => { const h = siempre.find((s) => s.c.clave === o.clave); if (h) return { c: o, g: h.gramos, medida: h.medida ?? cuanto(h.gramos, medidasDe(o).at(-1)!) }; const [a, b] = primera(o); return { c: o, g: enGramos(a, b), medida: cuanto(a, b) } }
  const locales = useMemo(() => { if (!k) return []; const w = llano(k).split(/\s+/), t = (o: Comestible) => llano(`${o.nombre} ${o.marca ?? ''}`), ini = llano(k), de = new Map<string, Comestible>()
    for (const o of [...siempre.map((s) => s.c), ...propios, ...basicos]) if (!de.has(o.clave) && w.every((p) => (' ' + t(o)).includes(' ' + p) || (p.length > 3 && t(o).includes(p)))) de.set(o.clave, o)
    return [...de.values()].map((o, i) => ({ o, k: (siempre.some((s) => s.c.clave === o.clave) ? -300 : 0) + (t(o).startsWith(ini) ? -200 : 0) + t(o).length + i / 1e3 })).sort((a, b) => a.k - b.k).slice(0, 14).map((q) => q.o) }, [k, siempre, propios, basicos])
  const guardados = useMemo(() => [...favs].filter(([, si]) => si).flatMap(([cl]) => { const h = siempre.find((s) => s.c.clave === cl)?.c ?? propios.find((o) => o.clave === cl) ?? basicos.find((o) => o.clave === cl); if (h) return [h]; for (const q of [...x.dias].reverse()) for (const e of extrasDe(q)) { const o = deExtra(e, d.alimentos); if (o?.clave === cl) return [o] } return [] }), [favs, siempre, propios, basicos, x.dias, d.alimentos])

  const elegir = (o: Comestible) => { const w = fila(o), ms = medidasDe(o), u = ms[0]!, enU = u.id === 'u' && Math.abs((w.g / u.gramos) * 4 - Math.round((w.g / u.gramos) * 4)) < 0.05; ponC(o); ponMed(enU ? u : ms.at(-1)!); ponN(enU ? Math.round((w.g / u.gramos) * 100) / 100 : w.g); ponCo(false) }
  const guarda = async (e: Omit<Extra, 'id' | 'at'>, sigue = false) => {
    if (elige) { const p = aParte({ ...e, id: '', at: 0 }, d.alimentos); if (p) elige(p); return }
    if (ocupado.current) return; ocupado.current = true // dos toques seguidos no apuntan dos veces
    try { const id = edita?.id ?? nuevoId(), va = { ...e, id, ...(libre && { libre: true }), ...(sitio && { comidaId: sitio }), ...(edita?.previsto && { previsto: true }) }
      if (await guardarDia(d, x, f, { extra: va, ...(comidaId && deLibre && { comida: [comidaId, true] }) })) { motor.destello(true); avisar(edita ? 'Cambiado.' : `${e.nombre}: ${num(e.kcal, 0)} kcal apuntadas.`); if (sigue) { hechos.current++; ponCuantos(hechos.current) } else cerrar() } } finally { setTimeout(() => { ocupado.current = false }, 350) }
  }
  /** Una comida guardada entra desglosada: así se puede quitar o cambiar una de sus partes */
  const rapido = async (w: Fila) => { if (!w.c.partes || elige) return guarda(apunte(w.c, w.g, w.medida), true); if (ocupado.current) return; ocupado.current = true; const es = w.c.partes.map((p) => ({ ...apunte({ ...p, clave: '', origen: 'propio' }, p.gramos, p.medida), id: nuevoId(), ...(sitio && { comidaId: sitio }) })); if (await guardarDia(d, x, f, { extras: es })) { motor.destello(true); avisar(`${w.c.nombre}: ${es.length} cosas apuntadas.`); ponCuantos(++hechos.current) } setTimeout(() => { ocupado.current = false }, 350) }
  const favorito = (o: Comestible) => { const si = !favs.get(o.clave), v: Despensa = { tipo: 'favorito', clave: o.clave, si, creado: new Date().toISOString() }; void d.guardar('despensa', `${x.id}:fav:${o.clave}`.slice(0, 120), x.id, v) }

  const crudo = n === null ? 0 : enGramos(n, m), g = cocido && c?.coccion ? Math.round((crudo / c.coccion) * 10) / 10 : crudo, va = c && g ? porcion(c, g) : null, ob = objetivo(x, f, d.alimentos), quedan = ob ? ob.meta.kcal - dr.v.kcal + (edita?.kcal ?? 0) - (va?.kcal ?? 0) : null
  const paso = m.id === 'u' ? 0.5 : (n ?? 0) >= 50 ? 10 : 5, sube = (s: number) => ponN(Math.max(m.id === 'u' ? 0.25 : 1, Math.round(((n ?? 0) + s * paso) * 100) / 100))
  const ficha = (w: Fila) => { const v = porcion(w.c, w.g); return <li key={w.c.clave} className="fila-mas"><button type="button" className="fila-boton" onClick={() => w.c.partes ? vista === 'mios' && !elige && !k ? cambiar(w.c.clave.slice(2)) : void rapido(w) : elegir(w.c)}><span className="crece">{w.c.nombre}<br /><span className="suave chica num">{[w.c.marca, w.medida, `${num(v.p, 0)} g de proteína`].filter(Boolean).join(', ')}{w.c.duda && ', etiqueta dudosa'}</span></span><span className="num fijo">{num(v.kcal, 0)} kcal</span></button><button type="button" className="mando" aria-label={`Apuntar ${w.c.nombre}, ${w.medida}`} onClick={() => void rapido(w)}><Trazo n="mas" /></button></li> }
  const tick = !abierta && !elige && <label className="marcar"><input type="checkbox" checked={libre} onChange={(e) => ponL(e.target.checked)} /><i /><span><b>Comida libre</b><br /><span className="suave chica">Tu trampa de la semana, una celebración…</span></span></label>
  const lugar = abierta && !elige && dr.huecos.filter((h) => h.id && !h.puesta).length > 1 && <div className="tira-op" role="group" aria-label="En qué comida">{dr.huecos.filter((h) => h.id && !h.puesta).map((h) => <button key={h.id} type="button" aria-pressed={sitio === h.id} onClick={() => ponS(h.id)}>{h.nombre}</button>)}</div>
  const pon = (q: Partial<Mano>) => ponMano({ ...mano, ...q }), sinDe = (v: Mano) => { const s = (['p', 'h', 'g'] as const).filter((z) => v[z] === null); return s.length ? { sin: s } : {} }
  const quitar = edita && <button type="button" className="boton lleno peligro" onClick={() => { const { at: _, ...e } = edita; void guardarDia(d, x, f, { extra: { ...e, borrada: true } }).then((ok) => { if (ok) { avisar('Quitado.'); cerrar() } }) }}>Quitar</button>
  const campos = <div className="tres">{MACRO.map(([z, t]) => <label key={z} className="campo"><span>{t}, g</span><Numero v={mano[z]} dec={1} max={1000} alCambiar={(v) => pon({ [z]: v })} /></label>)}</div>
  const crear = async () => { const v: Despensa = { tipo: 'alimento', nombre: mano.nombre.trim(), ...(mano.marca.trim() && { marca: mano.marca.trim() }), kcal: mano.kcal!, p: mano.p ?? 0, h: mano.h ?? 0, g: mano.g ?? 0, ...(mano.fib !== null && { fib: mano.fib }), ...mano.mas, ...sinDe(mano), ...(mano.peso && { unidad: { nombre: 'unidad', gramos: mano.peso } }), ...(mano.codigo && { codigo: mano.codigo }), creado: mano.creado ?? new Date().toISOString() }, id = mano.id ?? nuevoId(); if (await d.guardar('despensa', id, x.id, v)) { elegir(deDespensa(id, v)!); ponM('buscar') } }

  const suya = c?.clave.startsWith('d:') ? c.clave.slice(2) : null, cambiar = (id: string) => { const v = x.despensa.find((q) => q.id === id); if (!v || v.tipo === 'favorito') return; if (v.tipo === 'alimento') { const o = (z: 'p' | 'h' | 'g') => v.sin?.includes(z) ? null : v[z]; ponMano({ nombre: v.nombre, marca: v.marca ?? '', kcal: v.kcal, p: o('p'), h: o('h'), g: o('g'), fib: v.fib ?? null, peso: v.unidad?.gramos ?? null, ...(v.codigo && { codigo: v.codigo }), id, creado: v.creado, mas: { ...(v.az !== undefined && { az: v.az }), ...(v.sat !== undefined && { sat: v.sat }), ...(v.sal !== undefined && { sal: v.sal }) } }); ponC(null); ponM('nuevo') } else { ponObra(id); ponC(null); ponM(v.tipo) } }
  if (modo === 'escaner') return <Suspense><Escaner propios={propios} hallado={(o) => { ponM('buscar'); elegir(o) }} crear={(codigo, nombre) => { ponMano({ nombre: nombre ?? '', marca: '', kcal: null, p: null, h: null, g: null, fib: null, peso: null, codigo }); ponM('nuevo') }} cerrar={() => ponM('buscar')} /></Suspense>
  if (modo === 'receta' || modo === 'comida') { const de = x.despensa.find((q) => q.id === obra), fin = () => { ponObra(null); ponV('mios'); ponM('buscar') }; return <Suspense><Receta f={f} tipo={modo} {...(de && (de.tipo === 'receta' || de.tipo === 'comida') && { id: de.id, de })} listo={fin} cerrar={fin} /></Suspense> }
  if (c) return (
    <Dialogo titulo={edita ? 'Cambiar lo apuntado' : c.nombre} cerrar={cerrar}>
      <div className="fila entre"><p className="crece">{edita && <b>{c.nombre} </b>}<span className="suave">{[c.marca, c.origen === 'sayago' ? 'Valores medios' : c.origen === 'catalogo' ? 'Según su etiqueta' : c.origen === 'receta' ? 'Tu receta' : 'Tuyo'].filter(Boolean).join('. ')}</span></p><button type="button" className="boton redondo" aria-pressed={!!favs.get(c.clave)} aria-label={favs.get(c.clave) ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => favorito(c)}><Estrella /></button></div>
      {medidasDe(c).length > 1 && <Segmento nombre="Medida" v={m.id} op={medidasDe(c).map((q) => [q.id, q.id === 'u' ? mayus(plural(q.nombre, 2)) : q.nombre === 'ml' ? 'Mililitros' : 'Gramos'] as const)} alCambiar={(v) => { const q = medidasDe(c).find((z) => z.id === v)!; ponN(n === null ? null : Math.round(((n * m.gramos) / q.gramos) * (q.id === 'u' ? 100 : 1)) / (q.id === 'u' ? 100 : 1)); ponMed(q) }} />}
      <div className="cantidad"><button type="button" className="mando" data-son="rueda" aria-label="Menos" onClick={() => sube(-1)}><Trazo n="menos" /></button><Numero aria-label="Cantidad" v={n} dec={m.id === 'u' ? 2 : 1} max={5000} alCambiar={ponN} /><button type="button" className="mando" data-son="rueda" aria-label="Más" onClick={() => sube(1)}><Trazo n="mas" /></button></div>
      {m.id === 'u' && n !== null && n >= 25 && g > 1500 && <p className="fila entre aviso-g" role="status"><span className="crece">{num(n, 0)} {plural(m.nombre, 2)} son {num(g / 1000, 1)} kg.</span><button type="button" className="boton chico" onClick={() => ponMed(medidasDe(c).at(-1)!)}>Son {c.ml ? 'mililitros' : 'gramos'}</button></p>}
      {c.coccion && m.id === 'g' && <Segmento nombre="Pesado en" v={cocido ? 'si' : 'no'} op={[['no', 'En crudo'], ['si', 'Ya cocinado']]} alCambiar={(v) => ponCo(v === 'si')} />}
      <p className="cuenta-kcal" aria-live="polite"><b className="num">{num(va?.kcal ?? 0, 0)}</b> kcal<span className="suave chica num">{[m.id === 'u' && g ? `${n1(g)} ${c.ml ? 'ml' : 'g'}` : '', cocido && g ? `Unos ${num(g, 0)} g en crudo` : '', quedan === null ? '' : quedan >= 0 ? `Te quedarán ${num(quedan, 0)}` : `Te pasas ${num(-quedan, 0)}`].filter(Boolean).join('. ')}</span></p>
      <dl className="nutri">{MACRO.map(([z, t]) => <div key={z}><dt>{t}</dt><dd className="num">{c.sin?.includes(z) ? 'Sin dato' : `${n1(va?.[z] ?? 0)} g`}</dd></div>)}{masDe && MAS.map(([z, t]) => <div key={z}><dt>{t}</dt><dd className="num">{c[z] === undefined ? 'Sin dato' : `${num(va?.[z] ?? 0, 1)} g`}</dd></div>)}</dl>
      {!masDe && <button type="button" className="enlace" onClick={() => ponMasDe(true)}>Fibra, azúcares, saturadas y sal</button>}
      {c.duda && <p className="suave chica">Las calorías de esta etiqueta no cuadran con sus macros. Compruébala con el envase.</p>}
      {lugar}{tick}
      <button type="button" className="boton principal lleno" disabled={!va || g > 5000} onClick={() => void guarda({ ...apunte(c, g, cocido ? `${n1(n!)} g ya cocinado` : cuanto(n!, m)) })}>{edita ? 'Guardar' : elige ? 'Añadir' : 'Apuntar'}</button>
      {suya && !edita && !elige && <button type="button" className="boton lleno" onClick={() => cambiar(suya)}>Cambiar {c.origen === 'receta' ? 'la receta' : 'el alimento'}</button>}
      {!edita && <button type="button" className="boton lleno" onClick={() => ponC(null)}>Elegir otro alimento</button>}{quitar}
    </Dialogo>
  )
  if (modo === 'nuevo') return (
    <Dialogo titulo={mano.id ? 'Cambiar alimento' : 'Alimento nuevo'} cerrar={cerrar}>
      {mano.codigo && <p className="suave num">Código {mano.codigo}. La próxima vez que lo escanees saldrá solo.</p>}
      <label className="campo"><span>Nombre</span><input value={mano.nombre} maxLength={80} onChange={(e) => pon({ nombre: e.target.value })} /></label><label className="campo"><span>Marca, si tiene</span><input value={mano.marca} maxLength={40} onChange={(e) => pon({ marca: e.target.value })} /></label>
      <h3>Por cada 100 g o ml, como en la etiqueta</h3>
      <Suspense><Etiqueta leida={({ v }) => pon({ ...(v.kcal !== undefined && { kcal: v.kcal }), ...(v.p !== undefined && { p: v.p }), ...(v.h !== undefined && { h: v.h }), ...(v.g !== undefined && { g: v.g }), ...(v.fib !== undefined && { fib: v.fib }), mas: { ...(v.az !== undefined && { az: v.az }), ...(v.sat !== undefined && { sat: v.sat }), ...(v.sal !== undefined && { sal: v.sal }) } })} /></Suspense>
      <div className="a-dos"><label className="campo"><span>Calorías</span><Numero v={mano.kcal} dec={1} max={950} alCambiar={(v) => pon({ kcal: v })} /></label><label className="campo"><span>Fibra, g</span><Numero v={mano.fib} dec={1} max={100} alCambiar={(v) => pon({ fib: v })} /></label></div>{campos}
      <label className="campo"><span>Peso de una unidad, g</span><Numero v={mano.peso} dec={1} max={2000} alCambiar={(v) => pon({ peso: v })} /></label>
      <p className="suave chica">Lo que dejes vacío quedará como «sin dato»: no cuenta como cero.</p>
      <button type="button" className="boton principal lleno" disabled={!mano.nombre.trim() || mano.kcal === null || (mano.p ?? 0) + (mano.h ?? 0) + (mano.g ?? 0) > 105} onClick={() => void crear()}>Guardar alimento</button><button type="button" className="boton lleno" onClick={() => ponM('buscar')}>Volver a buscar</button>
    </Dialogo>
  )
  const listas = { siempre: siempre.map((s) => ({ c: s.c, g: s.gramos, medida: s.medida ?? cuanto(s.gramos, medidasDe(s.c).at(-1)!) })), favoritos: guardados.map(fila), mios: propios.map(fila) }, ya = new Set(locales.map((o) => o.clave)), h = r && typeof r === 'object' ? r : null, delCat = h?.hay.filter((o) => !ya.has(o.clave)) ?? []
  return (
    <Dialogo titulo={edita ? 'Cambiar lo apuntado' : elige ? 'Añadir ingrediente' : 'Apuntar comida'} cerrar={cerrar}>
      {!edita && !elige && <Segmento nombre="Forma de apuntar" v={modo} op={[['buscar', 'Buscar'], ['contar', 'Contarlo'], ['mano', 'A mano']]} alCambiar={ponM} />}
      {modo === 'buscar' ? <>
        {lugar}
        <div className="fila buscador"><input ref={caja} className="entrada" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" placeholder="Tortilla, Hacendado…" aria-label="Buscar alimento" value={q} onChange={(e) => { ponQ(e.target.value); ponTodo(false) }} /><button type="button" className="mando" aria-label="Escanear código de barras" onClick={() => ponM('escaner')}><Barras /></button></div>
        {k ? <div className="selector" aria-busy={r === 'cargando'}>
          {locales.length > 0 && <ul className="lista">{locales.map((o) => ficha(fila(o)))}</ul>}
          {delCat.length > 0 && <><h3 className="corte">{h!.corregido ? `Productos parecidos a «${h!.corregido}»` : 'Productos y marcas'}</h3><ul className="lista">{delCat.map((o) => ficha(fila(o)))}</ul></>}
          {h && h.total > h.hay.length && <button type="button" className="boton lleno" onClick={() => { const y = h; void busca(k, y.hay.length, todo).then((z) => ponR({ ...z, hay: [...y.hay, ...z.hay], q: k })) }}>Ver más, hay {num(h.total, 0)}</button>}
          {h && !h.entero && h.total < 12 && <button type="button" className="boton lleno" disabled={todo} onClick={() => ponTodo(true)}>{todo ? 'Buscando en todo el catálogo…' : 'Buscar en todo el catálogo'}</button>}
          {r === 'falla' && <p className="suave">El catálogo de productos no se ha podido cargar. Con conexión, vuelve a intentarlo; lo de la app y lo tuyo sigue aquí.</p>}
          {r === 'cargando' && !locales.length && <p className="suave">Buscando…</p>}
          {h && !locales.length && !delCat.length && <p className="suave">No encontramos «{k}».</p>}
          {(h || r === 'falla') && <div className="a-dos aire"><button type="button" className="boton" onClick={() => { pon({ nombre: k }); ponM('mano') }}>Apuntar a mano</button><button type="button" className="boton" onClick={() => { pon({ nombre: k }); ponM('nuevo') }}>Crear alimento</button></div>}
          {delCat.length > 0 && <p className="suave chica">Productos: Open Food Facts, licencia ODbL. Los sube la gente: si algo no cuadra, manda el envase.</p>}
        </div> : <>
          <Segmento nombre="Lista" v={vista} op={[['siempre', 'Lo de siempre'], ['favoritos', 'Favoritos'], ['mios', 'Míos']]} alCambiar={ponV} />
          {listas[vista].length ? <ul className="lista selector">{listas[vista].map(ficha)}</ul> : vista === 'siempre' ? null : <p className="suave">{vista === 'favoritos' ? 'Marca la estrella de un alimento y lo tendrás aquí.' : 'Tus alimentos, comidas y recetas aparecerán aquí.'}</p>}
          {vista === 'siempre' && siempre.length < 6 && <><h3 className="corte">Lo más corriente a esta hora</h3><ul className="lista selector">{corriente(dr.huecos.find((c) => c.id === sitio)?.hora ?? '', d.alimentos).filter((o) => !siempre.some((s) => s.c.clave === o.clave)).map((o) => ficha(fila(o)))}</ul></>}
          {vista === 'siempre' && <><h3 className="corte">Buscar por marca</h3><div className="marcas">{MARCAS.map((t) => <button key={t} type="button" className="boton chico" onClick={() => { ponQ(t + ' '); caja.current?.focus() }}>{t}</button>)}</div></>}
          {vista === 'mios' && <button type="button" className="boton lleno" onClick={() => { ponMano({ nombre: '', marca: '', kcal: null, p: null, h: null, g: null, fib: null, peso: null }); ponM('nuevo') }}><Trazo n="mas" />Crear alimento</button>}
          {vista === 'mios' && !elige && <button type="button" className="boton lleno" onClick={() => { ponObra(null); ponM('receta') }}><Trazo n="mas" />Crear receta</button>}
        </>}
        {cuantos > 0 && <button type="button" className="boton principal lleno" onClick={cerrar}>Listo, {cuantos} {cuantos === 1 ? 'apuntado' : 'apuntados'}</button>}
      </> : modo === 'contar' ? <>{lugar}<Suspense><Contar siempre={siempre} propios={propios} basicos={basicos} apuntar={async (es) => { if (await guardarDia(d, x, f, { extras: es.map((e) => ({ ...e, id: nuevoId(), ...(sitio && { comidaId: sitio }), ...(libre && { libre: true }) })) })) { motor.destello(true); avisar(`${es.length} ${es.length === 1 ? 'cosa apuntada' : 'cosas apuntadas'}.`); cerrar() } }} /></Suspense>{tick}</> : <>
        {lugar}
        <label className="campo"><span>Qué has comido</span><input value={mano.nombre} maxLength={80} onChange={(e) => pon({ nombre: e.target.value })} /></label>
        <label className="campo"><span>Calorías</span><Numero v={mano.kcal} dec={0} max={10000} alCambiar={(v) => pon({ kcal: v })} /></label>{campos}
        <p className="suave chica">Los gramos son opcionales: lo que dejes vacío queda como «sin dato». Si no sabes las calorías, pon una estimación.</p>
        {tick}
        <button type="button" className="boton principal lleno" disabled={!mano.nombre.trim() || mano.kcal === null} onClick={() => void guarda({ nombre: mano.nombre.trim(), kcal: mano.kcal!, p: mano.p ?? 0, h: mano.h ?? 0, g: mano.g ?? 0, ...sinDe(mano) })}>{edita ? 'Guardar' : 'Apuntar'}</button>{quitar}
      </>}
    </Dialogo>
  )
}
const Estrella = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="estrella"><path d="M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8Z" /></svg>
const Barras = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.500 9v6M16 9v6" /></svg>
