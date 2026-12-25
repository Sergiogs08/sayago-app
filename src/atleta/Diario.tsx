import { useMemo, useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { comido, extrasDe } from '../dominio/analisis.ts'
import { num, sumar } from '../dominio/fechas.ts'
import type { Alimento, Extra } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { llano } from '../dominio/buscar.ts'
import { Dialogo, Numero, Segmento } from '../ui/piezas.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { motor } from '../escena/motor.ts'
import { guardarDia } from './acciones.ts'

type Nuevo = Omit<Extra, 'at' | 'id'>
const plural = (n: string, c: number) => c === 1 ? n : /[aeiouáéó]$/.test(n) ? n + 's' : n.endsWith('ón') ? n.slice(0, -2) + 'ones' : n + 'es'
export const medida = (a: Alimento | undefined, g: number) => a?.unidad ? `${num(g / a.unidad.gramos, 1)} ${plural(a.unidad.nombre, Math.round((g / a.unidad.gramos) * 10) / 10)}, ${num(g, 0)} g` : `${num(g, 0)} g`
const nuevoDe = (a: Alimento, g: number): Nuevo => { const k = g / 100, r = (v: number) => Math.round(v * k * 10) / 10; return { nombre: a.nombre, alimentoId: a.id, gramos: g, kcal: Math.round(a.kcal * k), p: r(a.p), h: r(a.h), g: r(a.g) } }

/** Lista de lo apuntado ese día, con su botón */
export function Diario({ f, abrir, editar }: { f: string; abrir: () => void; editar: (e: Extra) => void }) {
  const { d, x, soyPreparador } = useSujeto(), xs = extrasDe(x.dias.find((q) => q.fecha === f)), plan = comido(x, f, d.alimentos).plan
  if (soyPreparador && !xs.length) return null
  return (
    <section className="pila junta" aria-label="Fuera del plan"><div className="fila entre"><h2>Fuera del plan</h2>{xs.length > 0 && <span className="suave num">{num(xs.reduce((a, e) => a + e.kcal, 0), 0)} kcal</span>}</div>
      {xs.length ? <ul className="lista">{xs.map((e) => { const en = plan?.comidas.find((c) => c.id === e.comidaId); return <li key={e.id}><button type="button" className="fila-boton" disabled={soyPreparador} onClick={() => editar(e)}><span className="crece"><b>{e.nombre}</b>{e.libre && <span className="pastilla libre">Libre</span>}<br /><span className="suave chica num">{[e.gramos ? medida(d.alimentos.get(e.alimentoId ?? ''), e.gramos) : '', en ? `En lugar de ${en.nombre.toLowerCase()}` : ''].filter(Boolean).join('. ') || 'Apuntado a mano'}</span></span><span className="num fijo">{num(e.kcal, 0)} kcal</span></button></li> })}</ul>
        : <p className="suave">¿Has comido algo que no estaba en el plan? Apúntalo, sin drama: así las cuentas salen.</p>}
      {!soyPreparador && <button type="button" className="boton lleno" onClick={abrir}><Trazo n="mas" />Apuntar comida</button>}
    </section>
  )
}

/** Buscar, elegir cantidad y apuntar. También vale escribirlo a mano. */
export function Apuntar({ f, comidaId, libre: deLibre, edita, cerrar }: { f: string; comidaId?: string; libre?: boolean; edita?: Extra; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), al = edita?.alimentoId ? d.alimentos.get(edita.alimentoId) ?? null : null
  const [modo, ponM] = useState<'buscar' | 'mano'>(edita && !al ? 'mano' : 'buscar'), [q, ponQ] = useState(''), [a, ponA] = useState<Alimento | null>(al), [enUnidad, ponU] = useState(!!al?.unidad)
  const [n, ponN] = useState<number | null>(edita?.gramos ? (al?.unidad ? Math.round((edita.gramos / al.unidad.gramos) * 10) / 10 : edita.gramos) : null), [libre, ponL] = useState(edita?.libre ?? deLibre ?? false)
  const [mano, ponMano] = useState({ nombre: edita?.nombre ?? '', kcal: edita?.kcal ?? null, p: edita?.p || null, h: edita?.h || null, g: edita?.g || null } as { nombre: string; kcal: number | null; p: number | null; h: number | null; g: number | null })
  const todos = useMemo(() => [...d.alimentos.values()].sort((p, r) => p.nombre.localeCompare(r.nombre)), [d.alimentos])
  const ultimos = useMemo(() => { const v = new Map<string, Extra>(); for (const q of x.dias.filter((q) => q.fecha >= sumar(f, -45)).reverse()) for (const e of extrasDe(q).reverse()) if (!v.has(e.nombre)) v.set(e.nombre, e); return [...v.values()].slice(0, 8) }, [x.dias, f])
  const k = llano(q.trim()), hay = k ? todos.filter((o) => k.split(' ').every((t) => llano(o.nombre).includes(t))).sort((p, r) => Number(llano(r.nombre).startsWith(k)) - Number(llano(p.nombre).startsWith(k))).slice(0, 40) : []
  const poner = async (e: Nuevo) => {
    const id = edita?.id ?? nuevoId(), sitio = edita?.comidaId ?? comidaId
    if (await guardarDia(d, x, f, { extra: { ...e, id, ...(libre && { libre: true }), ...(sitio && { comidaId: sitio }) }, ...(comidaId && deLibre && { comida: [comidaId, true] }) })) { motor.destello(true); avisar(edita ? 'Cambiado.' : `${e.nombre}: ${num(e.kcal, 0)} kcal apuntadas.`); cerrar() }
  }
  const elegir = (o: Alimento) => { ponA(o); ponU(!!o.unidad); ponN(o.unidad ? 1 : 100) }
  const g = a && n ? Math.round(enUnidad && a.unidad ? n * a.unidad.gramos : n) : 0, va = a && g ? nuevoDe(a, g) : null
  const tick = <label className="marcar"><input type="checkbox" checked={libre} onChange={(e) => ponL(e.target.checked)} /><i /><span><b>Comida libre</b><br /><span className="suave chica">Tu trampa de la semana, una celebración…</span></span></label>
  return (
    <Dialogo titulo={edita ? 'Cambiar lo apuntado' : a ? a.nombre : 'Apuntar comida'} cerrar={cerrar}>
      {a ? <>
        {edita && <b>{a.nombre}</b>}
        {a.unidad && <Segmento nombre="Medida" v={enUnidad ? 'u' : 'g'} op={[['u', a.unidad.nombre[0]!.toUpperCase() + plural(a.unidad.nombre, 2).slice(1)], ['g', 'Gramos']]} alCambiar={(v) => { const u = a.unidad!.gramos; ponN(n === null ? null : v === 'u' ? Math.round((n / u) * 10) / 10 : Math.round(n * u)); ponU(v === 'u') }} />}
        <div className="cantidad"><button type="button" className="mando" data-son="rueda" aria-label="Menos" onClick={() => ponN(Math.max(enUnidad ? 0.5 : 10, (n ?? 0) - (enUnidad ? 0.5 : 10)))}><Trazo n="menos" /></button><Numero aria-label="Cantidad" v={n} dec={enUnidad ? 1 : 0} max={5000} alCambiar={ponN} /><button type="button" className="mando" data-son="rueda" aria-label="Más" onClick={() => ponN((n ?? 0) + (enUnidad ? 0.5 : 10))}><Trazo n="mas" /></button></div>
        <p className="cuenta-kcal" aria-live="polite"><b className="num">{num(va?.kcal ?? 0, 0)}</b> kcal<span className="suave chica num">{enUnidad && g ? `${num(g, 0)} g. ` : ''}P {num(va?.p ?? 0, 0)}, H {num(va?.h ?? 0, 0)}, G {num(va?.g ?? 0, 0)} g</span></p>
        {tick}
        <button type="button" className="boton principal lleno" disabled={!va} onClick={() => void poner(va!)}>{edita ? 'Guardar' : 'Apuntar'}</button>
        {!edita && <button type="button" className="boton lleno" onClick={() => ponA(null)}>Elegir otro alimento</button>}
      </> : <>
        {!edita && <Segmento nombre="Forma de apuntar" v={modo} op={[['buscar', 'Buscar'], ['mano', 'A mano']]} alCambiar={ponM} />}
        {modo === 'buscar' ? <>
          <input className="entrada" type="search" placeholder="Pizza, plátano, cerveza…" aria-label="Buscar alimento" value={q} onChange={(e) => ponQ(e.target.value)} />
          {k ? <ul className="lista selector">{hay.map((o) => <li key={o.id}><button type="button" className="fila-boton" onClick={() => elegir(o)}><span className="crece">{o.nombre}<br /><span className="suave chica num">{o.unidad ? `1 ${o.unidad.nombre}, ${o.unidad.gramos} g` : '100 g'}</span></span><span className="num fijo">{num((o.kcal * (o.unidad?.gramos ?? 100)) / 100, 0)} kcal</span></button></li>)}
              {!hay.length && <li className="pila junta" style={{ padding: '16px 0' }}><p className="suave">No tenemos «{q}». Apúntalo a mano con las calorías de la etiqueta o a ojo.</p><button type="button" className="boton" onClick={() => { ponMano({ ...mano, nombre: q.trim() }); ponM('mano') }}>Apuntar «{q.trim()}» a mano</button></li>}</ul>
            : ultimos.length ? <div><h3>Lo último</h3><ul className="lista">{ultimos.map((e) => <li key={e.id}><button type="button" className="fila-boton" onClick={() => { const o = e.alimentoId && d.alimentos.get(e.alimentoId); if (o) { elegir(o); if (e.gramos) ponN(o.unidad ? Math.round((e.gramos / o.unidad.gramos) * 10) / 10 : e.gramos) } else { ponMano({ nombre: e.nombre, kcal: e.kcal, p: e.p || null, h: e.h || null, g: e.g || null }); ponM('mano') } }}><span className="crece">{e.nombre}</span><span className="num fijo suave">{num(e.kcal, 0)} kcal</span></button></li>)}</ul></div>
            : <p className="suave">Escribe qué has comido. Hay {todos.length} alimentos y platos con valores medios orientativos.</p>}
        </> : <>
          <label className="campo"><span>Qué has comido</span><input value={mano.nombre} maxLength={80} onChange={(e) => ponMano({ ...mano, nombre: e.target.value })} /></label>
          <label className="campo"><span>Calorías</span><Numero v={mano.kcal} dec={0} max={10000} alCambiar={(v) => ponMano({ ...mano, kcal: v })} /></label>
          <div className="tres">{([['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const).map(([c, t]) => <label key={c} className="campo"><span>{t}, g</span><Numero v={mano[c]} dec={0} max={1000} alCambiar={(v) => ponMano({ ...mano, [c]: v })} /></label>)}</div>
          <p className="suave chica">Los gramos son opcionales. Si no sabes las calorías, pon una estimación.</p>
          {tick}
          <button type="button" className="boton principal lleno" disabled={!mano.nombre.trim() || mano.kcal === null} onClick={() => void poner({ nombre: mano.nombre.trim(), kcal: mano.kcal!, p: mano.p ?? 0, h: mano.h ?? 0, g: mano.g ?? 0 })}>{edita ? 'Guardar' : 'Apuntar'}</button>
        </>}
      </>}
      {edita && <button type="button" className="boton lleno peligro" onClick={() => { const { at: _, ...e } = edita; void guardarDia(d, x, f, { extra: { ...e, borrada: true } }).then((ok) => { if (ok) { avisar('Quitado.'); cerrar() } }) }}>Quitar</button>}
    </Dialogo>
  )
}
