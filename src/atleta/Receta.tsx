import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { num } from '../dominio/fechas.ts'
import { deParts, deReceta } from '../dominio/nutricion.ts'
import type { Despensa, Parte } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Numero } from '../ui/piezas.tsx'
import { Apuntar } from './Apuntar.tsx'

type Guardada = Extract<Despensa, { tipo: 'receta' | 'comida' }>
/** Receta (se reparte por raciones o por peso ya hecha) o comida guardada (se apunta entera). Cambiarla no toca lo que ya se apuntó. */
export function Receta({ id, de, tipo, f, listo, cerrar }: { id?: string; de?: Guardada; tipo: Guardada['tipo']; f: string; listo: () => void; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), rec = de?.tipo === 'receta' ? de : null, esR = tipo === 'receta'
  const [nombre, ponN] = useState(de?.nombre ?? ''), [ps, ponPs] = useState<Parte[]>(de?.partes ?? []), [raciones, ponR] = useState<number | null>(rec?.raciones ?? 1), [peso, ponP] = useState<number | null>(rec?.peso ?? null), [nota, ponNota] = useState(rec?.nota ?? ''), [busca, ponB] = useState(false), [borra, ponBorra] = useState(false)
  if (busca) return <Apuntar f={f} elige={(p) => { ponPs((q) => [...q, p]); ponB(false) }} cerrar={() => ponB(false)} />
  const t = deParts(ps), r = esR && ps.length && raciones ? deReceta({ tipo: 'receta', nombre, partes: ps, raciones, ...(peso && { peso }), version: 1, creado: '' }) : null, hecha = new Date().toISOString()
  const guarda = async (copia = false) => {
    const base = { nombre: (copia ? `${nombre.trim()} (copia)` : nombre.trim()).slice(0, 80), partes: ps, creado: copia ? hecha : de?.creado ?? hecha }, v: Despensa = esR ? { tipo: 'receta', ...base, raciones: raciones!, ...(peso && { peso }), ...(nota.trim() && { nota: nota.trim() }), version: copia ? 1 : (rec?.version ?? 0) + 1 } : { tipo: 'comida', ...base }
    if (await d.guardar('despensa', copia || !id ? nuevoId() : id, x.id, v)) { avisar(copia ? 'Copia creada.' : esR ? 'Receta guardada.' : 'Comida guardada.'); listo() }
  }
  const fila = (t: string, v: { kcal: number; p: number; h: number; g: number }) => <div><dt>{t}</dt><dd className="num">{num(v.kcal, 0)} kcal<br /><span className="suave chica">P {num(v.p, 0)}, H {num(v.h, 0)}, G {num(v.g, 0)}</span></dd></div>
  return <Dialogo titulo={id ? (esR ? 'Cambiar receta' : 'Cambiar comida') : esR ? 'Receta nueva' : 'Comida nueva'} cerrar={cerrar}>
    <label className="campo"><span>Nombre</span><input value={nombre} maxLength={80} onChange={(e) => ponN(e.target.value)} /></label>
    <section><h3>{esR ? 'Ingredientes, como los pesas al cocinar' : 'Lo que lleva'}</h3>
      {ps.length > 0 && <ul className="lista">{ps.map((q, i) => <li key={i} className="fila ingrediente"><span className="crece">{q.nombre}<br /><span className="suave chica num">{[q.marca, `${num((q.kcal * q.gramos) / 100, 0)} kcal`].filter(Boolean).join(', ')}</span></span><Numero className="entrada" aria-label={`Gramos de ${q.nombre}`} dec={1} max={5000} v={q.gramos} alCambiar={(g) => ponPs(ps.map((z, k) => { if (k !== i) return z; const { medida: _, ...o } = z; return { ...o, gramos: g ?? 0 } }))} /><span className="suave">g</span><button type="button" className="boton redondo" aria-label={`Quitar ${q.nombre}`} onClick={() => ponPs(ps.filter((_, k) => k !== i))}><Trazo n="cerrar" /></button></li>)}</ul>}
      <button type="button" className="boton lleno" disabled={ps.length >= 40} onClick={() => ponB(true)}><Trazo n="mas" />Añadir {esR ? 'ingrediente' : 'alimento'}</button></section>
    {esR && <><div className="a-dos"><label className="campo"><span>Raciones</span><Numero v={raciones} dec={1} max={100} alCambiar={ponR} /></label><label className="campo"><span>Peso ya hecha, g</span><Numero v={peso} dec={0} max={50000} alCambiar={ponP} /></label></div>
      <p className="suave chica">{peso ? 'Al servirte, pesa tu plato y apunta esos gramos.' : `Sin el peso ya hecha se usa el de los ingredientes en crudo${ps.length ? `, ${num(t.gramos, 0)} g` : ''}. Pésala al terminar y saldrá más exacto.`}</p></>}
    {ps.length > 0 && <dl className="nutri" aria-live="polite">{r ? <>{fila('Una ración', r.racion.v)}{fila('100 g', r.por100)}{fila('Entera', r.total)}</> : fila('Entera', t.v)}</dl>}
    {t.cortos.some((k) => k === 'p' || k === 'h' || k === 'g') && <p className="suave chica">Algún ingrediente no dice todos sus macros: la suma real es algo mayor.</p>}
    {esR && <label className="campo"><span>Cómo se hace</span><textarea rows={3} maxLength={1000} value={nota} onChange={(e) => ponNota(e.target.value)} /></label>}
    <button type="button" className="boton principal lleno" disabled={!nombre.trim() || !ps.length || ps.some((q) => !q.gramos) || (esR && !(raciones && raciones >= 0.5))} onClick={() => void guarda()}>Guardar</button>
    {id && <div className="a-dos"><button type="button" className="boton" onClick={() => void guarda(true)}>Duplicar</button><button type="button" className="boton peligro" onClick={() => ponBorra(true)}>Borrar</button></div>}
    {borra && id && <Confirmar titulo={`Borrar «${nombre}»`} texto="Lo que ya apuntaste con ella se queda como está." boton="Borrar" hacer={async () => { if (await d.borrar('despensa', id)) { avisar('Borrada.'); listo() } }} cerrar={() => ponBorra(false)} />}
  </Dialogo>
}
