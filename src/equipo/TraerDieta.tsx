import { useMemo, useState } from 'react'
import { macrosDia } from '../dominio/analisis.ts'
import { DIAS, num } from '../dominio/fechas.ts'
import { interpretarDieta, montarDieta, type DietaTraida } from '../dominio/importarDieta.ts'
import type { Dieta } from '../dominio/tipos.ts'
import { nuevoId } from '../datos/almacen.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { llano } from '../dominio/buscar.ts'
import { Dialogo, Selector } from '../ui/piezas.tsx'

/** Convierte el plan nutricional de Excel en un borrador. Antes enseña qué alimento ha entendido y si las calorías cuadran con las de la hoja. */
export function TraerDieta({ cerrar, crear }: { cerrar: () => void; crear: (c: Dieta, motivo: string) => Promise<string | null> }) {
  const { d, x } = useSujeto(), [t, pon] = useState<DietaTraida | null>(null), [error, ponE] = useState(''), [elige, ponElige] = useState<string | null>(null), [ocupado, ponO] = useState(false), n1 = x.ficha.nombre.split(' ')[0]!
  const lee = async (f: File) => {
    ponE(''); pon(null)
    try {
      const { leerHoja } = await import('../datos/hoja.ts'), r = interpretarDieta(await leerHoja(await f.arrayBuffer()), d.alimentos.values())
      if (!r.dias.length) ponE('No encuentro ninguna dieta en ese archivo. Tiene que haber una tabla con los días de la semana en columnas y las comidas debajo.'); else pon(r)
    } catch { ponE('No se puede leer. Ábrelo en Google Sheets y usa Archivo, Descargar, Microsoft Excel (.xlsx).') }
  }
  const dieta = useMemo(() => t && montarDieta(t, d.alimentos, nuevoId), [t, d.alimentos]), faltan = t?.casa.filter((q) => !q.seguro) ?? [], otro = t?.cliente && !llano(x.ficha.nombre).includes(llano(t.cliente).split(' ')[0]!)
  const op = [...d.alimentos.values()].map((a) => ({ id: a.id, nombre: a.nombre, detalle: `${a.grupo}. ${num(a.kcal, 0)} kcal por 100 g` })).sort((a, b) => a.nombre.localeCompare(b.nombre)), que = t?.casa.find((q) => q.nombre === elige)
  const usar = async () => { if (!dieta) return; ponO(true); if (await crear(dieta, `Empezamos la ${dieta.nombre.toLowerCase()}.`)) cerrar(); else ponO(false) }
  if (que) return <Selector titulo={que.nombre} op={[...que.parecidos.flatMap((id) => op.find((o) => o.id === id) ?? []), ...op.filter((o) => !que.parecidos.includes(o.id))]} elegir={(id) => pon((q) => q && ({ ...q, casa: q.casa.map((z) => z.nombre === que.nombre ? { ...z, id, seguro: true } : z) }))} cerrar={() => ponElige(null)} />
  return <Dialogo titulo="Traer una dieta de Excel" cerrar={cerrar}>
    {!t || !dieta ? <><p>Tu plan nutricional, con los siete días en columnas. Descárgalo como Excel y elígelo aquí. Se crea un borrador: {n1} no ve nada hasta que lo apruebes.</p>
      <label className="boton principal lleno">Elegir archivo<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="oculto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void lee(f) }} /></label></> : <>
      {otro && <p className="error">La hoja es de {t.cliente} y estás en la ficha de {x.ficha.nombre}.</p>}
      <section className="pila junta"><h3>{dieta.nombre}</h3><table className="tabla"><thead><tr><th>Día</th><th>Comidas</th><th>Tu hoja</th><th>Aquí</th></tr></thead><tbody>{dieta.dias.flatMap((q) => q.dias!.map((n) => ({ n, q }))).sort((a, b) => a.n - b.n).map(({ n, q }) => { const v = macrosDia(q, d.alimentos).kcal, h = t.kcal[n], lejos = h && Math.abs(v / h - 1) > 0.04; return <tr key={n}><th scope="row">{DIAS[n - 1]}</th><td className="num">{q.comidas.length}</td><td className="num">{h ? num(h, 0) : 'Sin dato'}</td><td className="num">{lejos && !faltan.length ? <b className="error">{num(v, 0)}</b> : num(v, 0)}</td></tr> })}</tbody></table><p className="suave chica">Kilocalorías. Pequeñas diferencias son normales: cada tabla de alimentos usa sus valores medios.</p></section>
      {faltan.length > 0 && <p><b>{faltan.length === 1 ? 'Hay un alimento que no tengo claro.' : `Hay ${faltan.length} alimentos que no tengo claros.`}</b> Elígelo antes de crear el borrador. Si no está, añádelo en Biblioteca, Alimentos.</p>}
      <ul className="lista">{[...t.casa].sort((a, b) => +a.seguro - +b.seguro).map((q) => { const a = d.alimentos.get(q.id); return <li key={q.nombre}><button type="button" className="fila-boton" onClick={() => ponElige(q.nombre)}><span className="crece"><b>{q.nombre}</b><br /><span className={q.seguro ? 'suave chica' : 'error chica'}>{q.seguro ? a?.nombre : a ? `¿${a.nombre}?` : 'Elige el alimento'}</span></span><span className="suave chica num">{q.veces} {q.veces === 1 ? 'vez' : 'veces'}</span></button></li> })}</ul>
      {t.dudas.length > 0 && <section className="pila junta"><h3>Ten en cuenta</h3><ul className="cambios">{t.dudas.slice(0, 12).map((q) => <li key={q}>{q}</li>)}{t.dudas.length > 12 && <li>Y {t.dudas.length - 12} más.</li>}</ul></section>}
      <button type="button" className="boton principal lleno" disabled={ocupado || faltan.length > 0} onClick={() => void usar()}>{faltan.length ? 'Elige los alimentos que faltan' : 'Crear el borrador'}</button><button type="button" className="boton lleno" onClick={() => pon(null)}>Elegir otro archivo</button></>}
    {error && <p className="error" role="alert">{error}</p>}
  </Dialogo>
}
