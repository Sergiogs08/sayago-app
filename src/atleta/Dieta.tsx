import { useState } from 'react'
import { dietaDe, macros, macrosDia, planDeHoy } from '../dominio/analisis.ts'
import { hoy, num, sumar } from '../dominio/fechas.ts'
import type { Alimento, ItemDieta } from '../dominio/tipos.ts'
import { useAccion, useEscena, useSujeto } from '../ui/contexto.tsx'
import { Barra, Lamina, Segmento } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'

export const cantidad = (a: Alimento | undefined, g: number) => a?.unidad ? `${num(g / a.unidad.gramos, 1)} ${a.unidad.nombre}${g / a.unidad.gramos > 1.05 && !a.unidad.nombre.endsWith('s') ? 's' : ''} (${g} g)` : `${g} g`
const MAC = [['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const

export function Dieta() {
  const { d, x, soyPreparador } = useSujeto(), [cuando, ponC] = useState<'hoy' | 'ayer'>('hoy'), f = cuando === 'hoy' ? hoy() : sumar(hoy(), -1), [abierta, abrir] = useState<string | null>(null)
  const r = x.rutina?.contenido ?? null, dia = x.dieta && dietaDe(x.dieta.contenido, r, f), hechas = x.dias.find((q) => q.fecha === f)?.comidas ?? {}
  const total = dia && macrosDia(dia, d.alimentos), lleva = dia && macros(dia.comidas.filter((c) => hechas[c.id]).flatMap((c) => c.items), d.alimentos)
  useEscena('dieta', { total, lleva, comidas: dia?.comidas.map((c) => ({ id: c.id, nombre: c.nombre, hora: c.hora, hecha: !!hechas[c.id] })) ?? [], abierta })
  const marcar = (id: string) => { if (!soyPreparador) void guardarDia(d, x, f, { comida: [id, !hechas[id]] }) }
  useAccion('comida', (id: string) => abrir(id))
  if (!dia || !total || !lleva) return <Lamina titulo="Dieta"><h1>Sin dieta todavía</h1><p className="suave">Aparecerá aquí en cuanto tu preparador la apruebe.</p></Lamina>
  const linea = (i: ItemDieta) => { const a = d.alimentos.get(i.alimentoId); return <li key={i.id} className="fila entre"><span>{a?.nombre}{i.cambios?.length ? <span className="suave chica"><br />o {i.cambios.map((c) => `${d.alimentos.get(c.alimentoId)?.nombre.toLowerCase()} ${c.gramos} g`).join(', o ')}</span> : null}</span><span className="num fijo">{cantidad(a, i.gramos)}</span></li> }
  return (
    <Lamina titulo="Dieta" alto="media">
      <div className="pila ancha">
        <header className="pila">
          <div className="fila entre"><div><h1>{dia.nombre}</h1><p className="suave">{r && planDeHoy(r, f) ? `Hoy entrenas ${planDeHoy(r, f)!.nombre}`.replace('Hoy entrenas', cuando === 'hoy' ? 'Hoy entrenas' : 'Ayer entrenabas') : 'Día sin entreno'}</p></div><p className="cifra"><b>{num(lleva.kcal, 0)}</b><span>de {num(total.kcal, 0)} kcal</span></p></div>
          <dl className="macros">{MAC.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num">{num(lleva[k], 0)} <small>/ {num(total[k], 0)} g</small></dd><Barra pct={total[k] ? (lleva[k] / total[k]) * 100 : 0} /></div>)}</dl>
          <Segmento nombre="Día" v={cuando} op={[['ayer', 'Ayer'], ['hoy', 'Hoy']]} alCambiar={ponC} />
        </header>
        <ul className="lista">{dia.comidas.map((c) => { const m = macros(c.items, d.alimentos), ab = abierta === c.id; return (
          <li key={c.id}>
            <div className="fila">
              <button type="button" className="casilla" role="checkbox" aria-checked={!!hechas[c.id]} aria-label={`${c.nombre} hecha`} disabled={soyPreparador} onClick={() => marcar(c.id)} />
              <button type="button" className="fila-boton crece" aria-expanded={ab} onClick={() => abrir(ab ? null : c.id)}><span className="crece"><h2>{c.nombre}</h2><span className="suave num">{c.hora}, {num(m.kcal, 0)} kcal, {num(m.p, 0)} g de proteína</span></span></button>
            </div>
            {ab && <div className="pila detalle"><ul className="pila junta">{c.items.map(linea)}</ul>{c.nota && <p className="suave">{c.nota}</p>}{!soyPreparador && <button type="button" className={'boton lleno' + (hechas[c.id] ? '' : ' principal')} onClick={() => marcar(c.id)}>{hechas[c.id] ? 'Desmarcar comida' : 'Comida hecha'}</button>}</div>}
          </li>) })}</ul>
        {x.dieta?.contenido.notas && <section className="pila junta"><h2>Indicaciones</h2><p>{x.dieta.contenido.notas}</p></section>}
      </div>
    </Lamina>
  )
}
