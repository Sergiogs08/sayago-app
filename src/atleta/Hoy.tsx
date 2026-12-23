import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import { dietaDe, macros, planDeHoy, semanaDe, series } from '../dominio/analisis.ts'
import { aFecha, DIAS, hoy, larga, num } from '../dominio/fechas.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { useAccion, useEscena, useSujeto } from '../ui/contexto.tsx'
import { Lamina, Numero } from '../ui/piezas.tsx'
import { empezar, enCurso, guardarDia, resumenItem } from './acciones.ts'

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy()
  const r = x.rutina?.contenido ?? null, dia = r && planDeHoy(r, f), ej = d.ejercicios
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && s.fin && s.diaId === dia?.id), ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f)
  const sig = comidas?.comidas.find((c) => !dd?.comidas[c.id])
  const [peso, ponPeso] = useState<number | null>(null)
  const ms = (k: 'primarios' | 'secundarios') => [...new Set((dia?.items ?? []).flatMap((i) => ej.get(i.ejercicioId)?.[k] ?? []))] as Musculo[]
  const pri = ms('primarios')
  useEscena('hoy', {
    bloques: (dia?.items ?? []).map((i) => ({ id: i.id, nombre: ej.get(i.ejercicioId)?.nombre ?? '', detalle: resumenItem(i), series: i.series, hechas: ses ? series(ses).filter((s) => s.itemId === i.id).length : 0 })),
    musculos: pri, ayudan: ms('secundarios').filter((m) => !pri.includes(m)),
  })
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  useAccion('ejercicio', (id: string) => void comenzar(id))
  useAccion('musculo', (m: Musculo) => ir('/cuerpo/' + m))
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const proximo = r?.dias.filter((q) => q.dia).map((q) => ({ q, n: (q.dia! - (aFecha(f).getDay() || 7) + 7) % 7 || 7 })).sort((a, b) => a.n - b.n)[0]
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  return (
    <Lamina titulo="Hoy" alto="media" fijo={0.42}>
      <div className="pila ancha">
        <header className="pila">
          <div>
            <p className="mono suave">{larga(f)}</p>
            <h1>{dia ? dia.nombre : 'Hoy descansas'}</h1>
            <p className="suave">{dia ? `${dia.items.length} ejercicios, ${total} series. Unos ${Math.round(dia.items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5} minutos.` : proximo ? `Lo siguiente es ${proximo.q.nombre}, el ${DIAS[proximo.q.dia! - 1].toLowerCase()}.` : 'Tu preparador todavía no ha publicado una rutina.'}</p>
          </div>
          {dia && <button type="button" className="boton principal lleno" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : 'Empezar'}</button>}
          {!dia && r && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}
        </header>
        {sig && <section className="fila entre"><div className="crece"><h2>{sig.nombre}, a las {sig.hora}</h2><p className="suave num">{num(macros(sig.items, d.alimentos).kcal, 0)} kcal, {num(macros(sig.items, d.alimentos).p, 0)} g de proteína</p></div><Link href="/dieta" className="boton chico">Ver comida</Link></section>}
        <section className="fila entre">
          <label className="crece" htmlFor="peso-hoy"><h2>Peso de hoy</h2><span className="suave">{dd?.peso ? `Guardado: ${num(dd.peso)} kg` : 'En ayunas, si puedes'}</span></label>
          <Numero id="peso-hoy" className="entrada" style={{ width: 92, textAlign: 'center' }} v={peso ?? dd?.peso ?? null} alCambiar={ponPeso} dec={1} max={350} placeholder="kg" />
          <button type="button" className="boton chico" disabled={!peso || peso < 25} onClick={() => { void guardarDia(d, x, f, { peso: peso! }).then(() => ponPeso(null)) }}>Guardar</button>
        </section>
        {cambio && <section className="tarjeta pila junta"><h2>Tu {cambio.tipo} ha cambiado</h2><p>{cambio.motivo}</p><Link href="/revision/cambios" className="enlace">Ver qué cambia</Link></section>}
      </div>
    </Lamina>
  )
}
