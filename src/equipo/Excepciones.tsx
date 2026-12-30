import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { corta, DIAS, diaSemana, hoy, num, sumar } from '../dominio/fechas.ts'
import { deMacros, objetivo } from '../dominio/nutricion.ts'
import type { Meta } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Ajuste, Dialogo, Fecha } from '../ui/piezas.tsx'

/** Un objetivo distinto para un solo día: una recarga, un viaje, la víspera de competir. Manda sobre la dieta y no la toca. */
export function Excepciones() {
  const { d, x } = useSujeto(), { avisar, avisarEnvio } = useMarco(), h = hoy(), [f, ponF] = useState<string | null>(null), [m, ponM] = useState<Meta | null>(null), [motivo, ponT] = useState(''), n1 = x.ficha.nombre.split(' ')[0]
  const fs = x.excepciones.filter((e) => e.fecha >= h).sort((a, b) => a.fecha.localeCompare(b.fecha)), ya = f ? x.excepciones.find((e) => e.fecha === f) : undefined
  const abre = (q: string) => { ponF(q); const o = q ? objetivo(x, q, d.alimentos)?.meta : null; ponM(o ? { kcal: Math.round(o.kcal), p: Math.round(o.p), h: Math.round(o.h), g: Math.round(o.g), ...(o.fib && { fib: Math.round(o.fib) }) } : { kcal: 2000, p: 140, h: 220, g: 62 }); ponT(x.excepciones.find((e) => e.fecha === q)?.motivo ?? '') }
  const pon = (q: Partial<Meta>) => { const v = { ...m!, ...q }; ponM('kcal' in q ? v : { ...v, kcal: deMacros(v) }) }
  return <section className="pila junta"><h2>Días con otro objetivo</h2>
    {fs.length ? <ul className="lista">{fs.map((e) => <li key={e.id}><button type="button" className="fila-boton" onClick={() => abre(e.fecha)}><span className="crece"><b>{DIAS[diaSemana(e.fecha) - 1]} {corta(e.fecha)}</b><br /><span className="suave chica">{e.motivo}</span></span><span className="num fijo">{num(e.meta.kcal, 0)} kcal</span></button></li>)}</ul> : <p className="suave">Una recarga, un viaje o una comida especial: ese día manda este objetivo y la dieta sigue igual.</p>}
    <button type="button" className="boton lleno" onClick={() => abre(sumar(h, 1))}>Cambiar un día</button>
    {f !== null && m && <Dialogo titulo="Objetivo de un día" cerrar={() => ponF(null)}>
      <Fecha etiqueta="Día" v={f} min={h} max={sumar(h, 365)} alCambiar={(q) => q && abre(q)} />
      <label className="campo"><span>Motivo. Lo leerá {n1}</span><input value={motivo} maxLength={200} placeholder="Recarga antes de la pierna" onChange={(e) => ponT(e.target.value)} /></label>
      {([['Proteína', 'p', 600], ['Hidratos', 'h', 1500], ['Grasa', 'g', 500]] as const).map(([t, k, max]) => <Ajuste key={k} nombre={t} u="g" v={m[k]} paso={5} max={max} alCambiar={(v) => pon({ [k]: v })} />)}
      <Ajuste nombre="Calorías" u="kcal" v={m.kcal} paso={25} min={500} max={10000} alCambiar={(v) => pon({ kcal: v })} />
      <button type="button" className="boton principal lleno" disabled={!f || motivo.trim().length < 3} onClick={() => void d.guardar('excepcion', ya?.id ?? nuevoId(), x.id, { fecha: f, meta: m, motivo: motivo.trim(), creada: ya?.creada ?? new Date().toISOString() }).then((ok) => { if (ok) { avisarEnvio(`Guardado. ${n1} lo verá ese día.`); ponF(null) } })}>Guardar</button>
      {ya && <button type="button" className="boton lleno peligro" onClick={() => void d.borrar('excepcion', ya.id).then((ok) => { if (ok) { avisar('Quitado. Vuelve a mandar la dieta.'); ponF(null) } })}>Quitar</button>}
    </Dialogo>}
  </section>
}
