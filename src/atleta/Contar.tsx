import { useEffect, useMemo, useRef, useState } from 'react'
import { busca } from '../alimentos/catalogo.ts'
import { cercanos, dice, entiende, mide, type Dicho } from '../dominio/dictado.ts'
import { num } from '../dominio/fechas.ts'
import { apunte, enGramos, porcion, type Comestible, type Habitual, type Medida } from '../dominio/nutricion.ts'
import type { Extra } from '../dominio/tipos.ts'
import { Numero } from '../ui/piezas.tsx'
import { Trazo } from '../ui/iconos.tsx'

interface Linea { id: string; d: Dicho; op: Comestible[]; i: number; n: number | null; m: Medida; segura: boolean; h?: Habitual }
/** Escribir o dictar la comida entera. Cada cosa se empareja con un alimento y se confirma antes de apuntar. */
export function Contar({ siempre, propios, basicos, apuntar }: { siempre: Habitual[]; propios: Comestible[]; basicos: Comestible[]; apuntar: (es: Omit<Extra, 'id' | 'at'>[]) => Promise<void> }) {
  const [t, ponT] = useState(''), [ls, ponLs] = useState<Linea[]>([]), [abre, ponA] = useState<string | null>(null), [mal, ponMal] = useState<string[]>([]), [va, ponVa] = useState(false), previas = useRef(new Map<string, Linea>()), quitadas = useRef(new Set<string>()), solos = useMemo(() => propios.filter((c) => !c.partes), [propios])
  useEffect(() => { let vale = true; const h = setTimeout(() => void (async () => {
    const veces = new Map<string, number>(), nuevas: Linea[] = [], no: string[] = []
    for (const d of entiende(t)) { const base = `${d.busca}|${d.n}|${d.u}`, k = (veces.get(base) ?? 0) + 1, id = `${base}|${k}`; veces.set(base, k); if (quitadas.current.has(id)) continue; const p = previas.current.get(id); if (p) { nuevas.push(p); continue }
      let op = cercanos(d.busca, siempre, solos, basicos).slice(0, 6); if (op.length < 6 && d.busca.length > 2) { const c = await busca(d.busca).catch(() => null); op = [...op, ...(c?.hay ?? []).filter((o) => !op.some((q) => q.clave === o.clave))].slice(0, 8) }
      if (!op.length) { no.push(d.busca); continue } const hb = siempre.find((s) => s.c.clave === op[0]!.clave), q = mide(op[0]!, d, hb); nuevas.push({ id, d, op, i: 0, n: q.segura ? q.n : null, m: q.m, segura: q.segura }) }
    if (!vale) return; previas.current = new Map(nuevas.map((l) => [l.id, l])); ponLs(nuevas); ponMal(no) })(), 180); return () => { vale = false; clearTimeout(h) } }, [t, siempre, solos, basicos])
  const pon = (l: Linea) => { previas.current.set(l.id, l); ponLs((a) => a.map((q) => q.id === l.id ? l : q)) }, v = (l: Linea) => porcion(l.op[l.i]!, enGramos(l.n ?? 0, l.m)), faltan = ls.filter((l) => !l.n).length, suma = ls.reduce((a, l) => a + v(l).kcal, 0)
  return <>
    <label className="campo"><span>Qué has comido</span><textarea rows={3} value={t} maxLength={600} placeholder="Dos huevos, 80 g de avena y un plátano" onChange={(e) => ponT(e.target.value)} /></label>
    {!t.trim() && <p className="suave">Escríbelo todo seguido, o díctalo con el micrófono de tu teclado. Aquí verás cada cosa con su cantidad para repasarla.</p>}
    {ls.length > 0 && <ul className="lista contadas">{ls.map((l) => { const c = l.op[l.i]!; return <li key={l.id}><div className="fila"><button type="button" className="fila-boton crece" aria-expanded={abre === l.id} onClick={() => ponA(abre === l.id ? null : l.id)}><span className="crece">{c.nombre}<br /><span className="suave chica num">{[c.marca, l.n ? `${num(v(l).kcal, 0)} kcal` : 'Pon la cantidad'].filter(Boolean).join(', ')}</span></span></button>
      <label className="medida-corta"><Numero className="entrada" aria-label={`Cantidad de ${c.nombre}`} v={l.n} dec={l.m.id === 'u' ? 2 : 0} max={5000} alCambiar={(n) => pon({ ...l, n })} /><span className="suave chica">{l.m.id === 'g' ? l.m.nombre : dice(l.n ?? 1, l.m).replace(/^\S+ /, '')}</span></label>
      <button type="button" className="mando" aria-label={`Quitar ${c.nombre}`} onClick={() => { quitadas.current.add(l.id); previas.current.delete(l.id); ponLs(ls.filter((q) => q.id !== l.id)) }}><Trazo n="cerrar" /></button></div>
      {abre === l.id && <div className="tira-op muchas" role="group" aria-label="¿Cuál era?">{l.op.map((o, i) => <button key={o.clave} type="button" aria-pressed={i === l.i} onClick={() => { const q = mide(o, l.d, siempre.find((s) => s.c.clave === o.clave)); pon({ ...l, i, m: q.m, n: q.segura ? q.n : null }); ponA(null) }}>{o.nombre}{o.marca && <span className="suave chica"> {o.marca}</span>}</button>)}</div>}</li> })}</ul>}
    {mal.length > 0 && <p className="suave">No encontramos {mal.map((q) => `«${q}»`).join(', ')}. Apúntalo aparte desde «Buscar» o «A mano».</p>}
    {ls.length > 0 && <button type="button" className="boton principal lleno" disabled={!!faltan || va} onClick={() => { ponVa(true); void apuntar(ls.map((l) => apunte(l.op[l.i]!, enGramos(l.n!, l.m), dice(l.n!, l.m)))).finally(() => ponVa(false)) }}>{faltan ? `Falta ${faltan === 1 ? 'una cantidad' : `poner ${faltan} cantidades`}` : `Apuntar ${ls.length} ${ls.length === 1 ? 'cosa' : 'cosas'}, ${num(suma, 0)} kcal`}</button>}
  </>
}
