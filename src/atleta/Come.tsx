import { lazy, Suspense, useState } from 'react'
import { Link } from 'wouter'
import { num } from '../dominio/fechas.ts'
import { deAhora, diario, horaYa, objetivo } from '../dominio/nutricion.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Barra } from '../ui/piezas.tsx'

const Apuntar = lazy(() => import('./Apuntar.tsx').then((m) => ({ default: m.Apuntar })))

/** Lo que lleva comido hoy quien no sigue un menú cerrado (sin dieta, flexible, híbrida o en día libre), y apuntar desde aquí mismo */
export function Come({ f }: { f: string }) {
  const { d, x } = useSujeto(), [abre, ponA] = useState(false), dr = diario(x, f, d.alimentos), ob = objetivo(x, f, d.alimentos), n = dr.huecos.reduce((a, h) => a + h.extras.length, 0), id = deAhora(dr.huecos, horaYa())
  return <section className="pila junta come" aria-label="Lo que comes hoy">
    <Link href="/dieta" className="fila entre"><div className="crece"><h2>{ob ? ob.meta.kcal >= dr.v.kcal ? `Te quedan ${num(ob.meta.kcal - dr.v.kcal, 0)} kcal` : `${num(dr.v.kcal - ob.meta.kcal, 0)} kcal por encima` : dr.hay ? `${num(dr.v.kcal, 0)} kcal hoy` : '¿Qué has comido hoy?'}</h2>
      <p className="suave num chica">{ob ? `Proteína, ${num(dr.v.p, 0)} de ${num(ob.meta.p, 0)} g` : dr.hay ? `${num(dr.v.p, 0)} g de proteína, ${n} ${n === 1 ? 'cosa apuntada' : 'cosas apuntadas'}` : dr.plan?.libre ? 'Día libre: come lo que quieras y apúntalo.' : 'No hace falta dieta para llevar la cuenta.'}</p></div><Trazo n="delante" /></Link>
    {ob && <Barra pct={(dr.v.kcal / ob.meta.kcal) * 100} />}
    <button type="button" className="boton lleno" onClick={() => ponA(true)}><Trazo n="mas" />Apuntar comida</button>
    {abre && <Suspense><Apuntar f={f} {...(id && { comidaId: id })} cerrar={() => ponA(false)} /></Suspense>}
  </section>
}
