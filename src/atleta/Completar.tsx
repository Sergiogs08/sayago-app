import { useMemo, useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { candidatos, completar, falta, parteDe } from '../dominio/completar.ts'
import { dice } from '../dominio/dictado.ts'
import { num } from '../dominio/fechas.ts'
import { apunte, medidasDe, porcion, type Comestible, type Hueco } from '../dominio/nutricion.ts'
import { motor } from '../escena/motor.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'

const medida = (c: Comestible, g: number) => { const m = medidasDe(c)[0]!; return m.id === 'u' && Math.abs(g / m.gramos - Math.round(g / m.gramos)) < 0.02 ? `${dice(Math.round(g / m.gramos), m)}` : `${num(g, 0)} ${c.ml ? 'ml' : 'g'}` }
/** Qué comer para cerrar el día: el cálculo es matemático, sin servicios de fuera, y no apunta nada hasta que se elige */
export function Completar({ f, huecos, sitio, cerrar }: { f: string; huecos: Hueco[]; sitio?: string | undefined; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [en, ponEn] = useState(sitio), [fuera, ponF] = useState<ReadonlySet<string>>(new Set()), [k, ponK] = useState(0), [va, ponVa] = useState(false)
  const q = useMemo(() => falta(x, f, d.alimentos), [x, f, d.alimentos]), { cs, vetos } = useMemo(() => candidatos(x, f, d.alimentos, en, fuera, huecos.find((h) => h.id === en)?.nombre), [x, f, d.alimentos, en, fuera, huecos]), { q: t, entre } = useMemo(() => q ? parteDe(q, huecos, en) : { q: null, entre: 1 }, [q, huecos, en]), ps = useMemo(() => t ? completar(t, cs) : [], [t, cs]), p = ps[Math.min(k, ps.length - 1)], libres = huecos.filter((h) => h.id && !h.puesta)
  if (!q || !t) return null
  const pon = async (previsto: boolean) => { if (!p || va) return; ponVa(true); const ok = await guardarDia(d, x, f, { extras: p.partes.map((w) => ({ ...apunte(w.c, w.gramos, medida(w.c, w.gramos)), id: nuevoId(), ...(en && { comidaId: en }), ...(previsto && { previsto: true }) })) }); ponVa(false); if (ok) { if (!previsto) motor.destello(true); avisar(previsto ? 'Preparado. Márcalo cuando te lo comas.' : 'Apuntado.'); cerrar() } }
  return <Dialogo titulo="Completar el día" cerrar={cerrar}>
    <p className="num">Te quedan <b>{num(Math.max(0, q.kcal), 0)} kcal</b>: {num(Math.max(0, q.p), 0)} g de proteína, {num(Math.max(0, q.h), 0)} de hidratos y {num(Math.max(0, q.g), 0)} de grasa.{entre > 1 && ` Repartido entre las ${entre} comidas que faltan, a esta le tocan unas ${num(t.kcal, 0)}.`}</p>
    {libres.length > 1 && <div className="tira-op" role="group" aria-label="En qué comida">{libres.map((h) => <button key={h.id} type="button" aria-pressed={en === h.id} onClick={() => { ponEn(h.id); ponK(0) }}>{h.nombre}</button>)}</div>}
    {p ? <>
      <ul className="lista">{p.partes.map((w) => <li key={w.c.clave} className="fila-mas"><div className="fila-boton"><span className="crece"><b>{w.c.nombre}</b><br /><span className="suave chica num">{[w.c.marca, medida(w.c, w.gramos), w.c.coccion ? 'en crudo' : ''].filter(Boolean).join(', ')}</span></span><span className="num fijo">{num(porcion(w.c, w.gramos).kcal, 0)} kcal</span></div><button type="button" className="mando" aria-label={`${w.c.nombre}: hoy no`} onClick={() => { ponF(new Set([...fuera, w.c.clave])); ponK(0) }}><Trazo n="cerrar" /></button></li>)}</ul>
      <dl className="nutri">{([['Calorías', 'kcal', 'kcal'], ['Proteína', 'p', 'g'], ['Hidratos', 'h', 'g'], ['Grasa', 'g', 'g']] as const).map(([n, c, u]) => { const s = Math.round(t[c] - p.v[c]); return <div key={c}><dt>{n}</dt><dd className="num">{num(p.v[c], 0)} {u}<span className="suave chica"> {Math.abs(s) < (c === 'kcal' ? 15 : 2) ? 'justo' : s > 0 ? `faltan ${num(s, 0)}` : `sobran ${num(-s, 0)}`}</span></dd></div> })}</dl>
      <button type="button" className="boton principal lleno" disabled={va} onClick={() => void pon(false)}>Apuntarlo, ya me lo he comido</button>
      <div className="a-dos"><button type="button" className="boton" disabled={va} onClick={() => void pon(true)}>Dejarlo previsto</button>{ps.length > 1 && <button type="button" className="boton" onClick={() => ponK((k + 1) % ps.length)}>Otra idea</button>}</div>
      <p className="suave chica">La cruz quita algo que hoy no te apetece o no tienes. Sale de lo que sueles comer y de los básicos de la app.{vetos.alergia && ' Tenemos en cuenta las alergias que contaste, pero comprueba siempre la etiqueta.'}{vetos.dudas.length > 0 && ` No sabemos qué alimentos llevan ${vetos.dudas.map((w) => `«${w}»`).join(', ')}: compruébalo tú.`}</p>
    </> : <p className="suave">{q.kcal < 60 ? 'Ya has llegado a tus calorías de hoy. No hace falta añadir nada.' : 'Con lo que has quitado no sale una combinación. Cierra y vuelve a abrir para empezar de nuevo.'}</p>}
  </Dialogo>
}
