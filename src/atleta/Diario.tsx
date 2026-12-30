import { cambiosDe, comido, extrasDe } from '../dominio/analisis.ts'
import { aOjo } from '../dominio/compra.ts'
import { num } from '../dominio/fechas.ts'
import type { Alimento, Extra } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'

export const medida = (a: Alimento | undefined, g: number) => { const u = aOjo(a, g); return `${u ? u + ', ' : ''}${num(g, 0)} g` }
/** Cómo se lee lo apuntado: con la medida que se usó, o los gramos */
export const cuantoDe = (e: Extra, al: Map<string, Alimento>) => e.medida ? `${e.medida}${e.gramos && !/(^|\s)(g|ml)\b/.test(e.medida) ? `, ${num(e.gramos, 0)} g` : ''}` : e.gramos ? medida(al.get(e.alimentoId ?? ''), e.gramos) : ''

/** Lista de lo apuntado ese día, con su botón */
export function Diario({ f, abrir, editar }: { f: string; abrir: () => void; editar: (e: Extra) => void }) {
  const { d, x, soyPreparador } = useSujeto(), xs = extrasDe(x.dias.find((q) => q.fecha === f)), plan = comido(x, f, d.alimentos).plan
  const cambios = plan ? cambiosDe(plan, x.dias.find((q) => q.fecha === f), d.alimentos) : []
  if (soyPreparador && !xs.length && !cambios.length) return null
  return (
    <section className="pila junta" aria-label="Fuera del plan"><div className="fila entre"><h2>Fuera del plan</h2>{xs.length > 0 && <span className="suave num">{num(xs.reduce((a, e) => a + e.kcal, 0), 0)} kcal</span>}</div>
      {cambios.length > 0 && <p className="chica"><b>Alternativas usadas.</b> {cambios.join('. ')}.</p>}
      {xs.length ? <ul className="lista">{xs.map((e) => { const en = plan?.comidas.find((c) => c.id === e.comidaId); return <li key={e.id}><button type="button" className="fila-boton" disabled={soyPreparador} onClick={() => editar(e)}><span className="crece"><b>{e.nombre}</b>{e.libre && <span className="pastilla libre">Libre</span>}<br /><span className="suave chica num">{[e.marca ?? '', cuantoDe(e, d.alimentos), en ? `En lugar de ${en.nombre.toLowerCase()}` : ''].filter(Boolean).join('. ') || 'Apuntado a mano'}</span></span><span className="num fijo">{num(e.kcal, 0)} kcal</span></button></li> })}</ul>
        : !soyPreparador && <p className="suave">¿Has comido algo que no estaba en el plan? Apúntalo, sin drama: así las cuentas salen.</p>}
      {!soyPreparador && <button type="button" className="boton lleno" onClick={abrir}><Trazo n="mas" />Apuntar comida</button>}
    </section>
  )
}
