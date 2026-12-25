import { useState } from 'react'
import { resumenItem, itemEn, semanasDe } from '../dominio/bloque.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { interpretarRutina, sesionesTraidas, type RutinaTraida } from '../dominio/importarRutina.ts'
import { MUSCULOS, type Rutina } from '../dominio/tipos.ts'
import { nuevoId } from '../datos/almacen.ts'
import { seriesSemana } from '../ui/Bloque.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { buscarEjercicios, llano } from '../dominio/buscar.ts'
import { Dato, Dialogo, Selector } from '../ui/piezas.tsx'

/** Convierte un bloque de Excel en un borrador. Antes de crearlo enseña qué ejercicio ha entendido en cada fila. */
export function TraerRutina({ cerrar, crear }: { cerrar: () => void; crear: (c: Rutina, motivo: string, hasta?: string) => Promise<string | null> }) {
  const { d, x } = useSujeto(), [t, pon] = useState<RutinaTraida | null>(null), [error, ponE] = useState(''), [elige, ponElige] = useState<string | null>(null), [ocupado, ponO] = useState(false), [cargas, ponCargas] = useState(true), amp = d.ampliado(x.id), { avisar } = useMarco(), n1 = x.ficha.nombre.split(' ')[0]!
  const lee = async (f: File) => {
    ponE(''); pon(null)
    try {
      const { leerHoja } = await import('../datos/hoja.ts'), r = interpretarRutina(await leerHoja(await f.arrayBuffer()), d.ejercicios.values(), nuevoId)
      if (!r.rutina.dias.length) ponE('No encuentro ningún entreno en ese archivo. Tiene que tener una pestaña por día, con los ejercicios en filas y las semanas en columnas.'); else pon(r)
    } catch { ponE('No se puede leer. Ábrelo en Google Sheets y usa Archivo, Descargar, Microsoft Excel (.xlsx).') }
  }
  const cambia = (nombre: string, id: string) => pon((q) => q && ({ ...q, casa: q.casa.map((z) => z.nombre === nombre ? { ...z, id, seguro: true } : z) }))
  const n = t ? semanasDe(t.rutina) : 0, faltan = t?.casa.filter((q) => !q.seguro) ?? [], otro = t?.cliente && !llano(x.ficha.nombre).includes(llano(t.cliente).split(' ')[0]!)
  const usar = async () => {
    if (!t) return; ponO(true); const de = new Map(t.casa.flatMap((q) => q.items.map((i) => [i, q.id] as const))), r: Rutina = { ...t.rutina, dias: t.rutina.dias.map((q) => ({ ...q, items: q.items.map((i) => ({ ...i, ejercicioId: de.get(i.id) ?? i.ejercicioId })) })) }
    const id = await crear(r, `Empezamos ${r.nombre.replace(/^./, (q) => q.toLowerCase())}.`); if (!id) return ponO(false)
    const ss = cargas && amp ? sesionesTraidas(t.hechas, r, id, hoy()).filter((s) => !x.sesiones.some((q) => q.fecha === s.fecha && !q.traida)) : []; let van = 0
    for (const s of ss) if (await d.guardar('sesion', `${x.id}:tr:${id}:${s.fecha}:${s.diaId}`.slice(0, 120), x.id, s)) van++; else break
    if (ss.length) avisar(van === ss.length ? `${van} ${van === 1 ? 'entreno traído' : 'entrenos traídos'} con sus cargas.` : `Se han traído ${van} de ${ss.length} entrenos. Vuelve a intentarlo.`)
    cerrar()
  }
  const op = [...d.ejercicios.values()].map((e) => ({ id: e.id, nombre: e.nombre, detalle: `${e.primarios.map((m) => MUSCULOS[m].nombre).join(', ')}. ${e.equipo}` })).sort((a, b) => a.nombre.localeCompare(b.nombre)), que = t?.casa.find((q) => q.nombre === elige)
  if (que) return <Selector titulo={que.nombre} filtra={(q) => buscarEjercicios(q, d.ejercicios.values()).map((e) => e.id)} op={[...que.parecidos.flatMap((id) => op.find((o) => o.id === id) ?? []), ...op.filter((o) => !que.parecidos.includes(o.id))]} elegir={(id) => cambia(que.nombre, id)} cerrar={() => ponElige(null)} />
  return <Dialogo titulo="Traer un bloque de Excel" cerrar={cerrar}>
    {!t ? <><p>Tu hoja de entrenamiento de Google Sheets, con una pestaña por día. Descárgala como Excel y elígela aquí. Se crea un borrador: {n1} no ve nada hasta que lo apruebes.</p>
      <label className="boton principal lleno">Elegir archivo<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="oculto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void lee(f) }} /></label></> : <>
      {otro && <p className="error">La hoja es de {t.cliente} y estás en la ficha de {x.ficha.nombre}.</p>}
      <div><h3>{t.rutina.nombre}</h3>{t.rutina.bloque && <p className="suave">{n} semanas, del {corta(t.rutina.bloque.inicio)} al {corta(sumar(t.rutina.bloque.inicio, n * 7 - 1))}</p>}</div>
      <dl className="datos"><Dato t="Días" v={t.rutina.dias.length} /><Dato t="Ejercicios" v={t.rutina.dias.reduce((a, q) => a + q.items.length, 0)} /></dl>
      <p className="suave num">Series por semana: {Array.from({ length: n }, (_, k) => seriesSemana(t.rutina, k)).join(', ')}.</p>
      {faltan.length > 0 && <p><b>{faltan.length === 1 ? 'Hay un ejercicio que no tengo claro.' : `Hay ${faltan.length} ejercicios que no tengo claros.`}</b> Elígelo antes de crear el borrador.</p>}
      <ul className="lista">{t.casa.map((q) => { const e = d.ejercicios.get(q.id), i = t.rutina.dias.flatMap((z) => z.items).find((z) => z.id === q.items[0])!; return <li key={q.nombre}><button type="button" className="fila-boton" onClick={() => ponElige(q.nombre)}><span className="crece"><b>{q.nombre}</b><br /><span className={q.seguro ? 'suave chica' : 'error chica'}>{q.seguro ? e?.nombre : `¿${e?.nombre}?`}</span><br /><span className="suave chica num">{resumenItem(itemEn(i, 0))}</span></span><span className="oro">{q.seguro ? 'Cambiar' : 'Elegir'}</span></button></li> })}</ul>
      {t.hechas.length > 0 && (amp ? <label className="marcar"><input type="checkbox" checked={cargas} onChange={(e) => ponCargas(e.target.checked)} /><i /><span><b>Traer también lo que ya ha hecho</b><br /><span className="suave chica">{t.hechas.reduce((a, q) => a + q.series.length, 0)} series con su peso y sus repeticiones. {n1} seguirá desde ahí, no desde cero.</span></span></label> : <p className="suave">La hoja tiene {t.hechas.reduce((a, q) => a + q.series.length, 0)} series ya hechas. Para traerlas, {n1} tiene que aceptar antes el permiso ampliado.</p>)}
      {t.dudas.length > 0 && <section className="pila junta"><h3>Ten en cuenta</h3><ul className="cambios">{t.dudas.slice(0, 12).map((q) => <li key={q}>{q}</li>)}{t.dudas.length > 12 && <li>Y {t.dudas.length - 12} más.</li>}</ul></section>}
      <button type="button" className="boton principal lleno" disabled={ocupado || faltan.length > 0} onClick={() => void usar()}>{faltan.length ? 'Elige los ejercicios que faltan' : 'Crear el borrador'}</button><button type="button" className="boton lleno" onClick={() => pon(null)}>Elegir otro archivo</button></>}
    {error && <p className="error" role="alert">{error}</p>}
  </Dialogo>
}
