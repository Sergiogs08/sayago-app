import { macros } from '../dominio/analisis.ts'
import { vetos } from '../dominio/completar.ts'
import { enCocina } from '../dominio/compra.ts'
import { num } from '../dominio/fechas.ts'
import { coccion } from '../dominio/nutricion.ts'
import type { Comida, ItemDieta } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { Mas } from '../ui/vista.tsx'
import { guardarDia } from './acciones.ts'

const signo = (n: number, dec = 0) => { const q = Math.round(n * 10 ** dec) / 10 ** dec; return `${q > 0 ? '+' : q < 0 ? '−' : ''}${num(Math.abs(q), dec)}` }
/** «Igual», o lo que cambia: «−12 kcal, +3 g de proteína» */
const cambia = (a: ReturnType<typeof macros>, b: ReturnType<typeof macros>) => [[b.kcal - a.kcal, 'kcal', 1], [b.p - a.p, 'g de proteína', 1], [b.h - a.h, 'g de hidratos', 1], [b.g - a.g, 'g de grasa', 1]].filter(([n]) => Math.abs(n as number) >= 1).map(([n, u]) => `${signo(n as number)} ${u}`).join(', ') || 'Aporta lo mismo'

/** Un alimento del plan: cómo se mide en casa, cuánto pesa ya cocinado y qué puede ir en su lugar. Solo salen los cambios que ha dejado el preparador. */
export function Alimento({ f, c, i, puede, cerrar }: { f: string; /** la comida tal como está en el plan */ c: Comida; /** lo que toca hoy */ i: ItemDieta; puede: boolean; cerrar: () => void }) {
  const { d, x } = useSujeto(), vs = vetos(x.inicial?.alergias, x.inicial?.noCome), { avisar } = useMarco(), a = d.alimentos.get(i.alimentoId), base = c.items.find((q) => q.id === i.id) ?? i, u = enCocina(a, i.gramos), k = a && coccion(a), ya = macros([i], d.alimentos)
  const ops = [{ alimentoId: base.alimentoId, gramos: base.gramos, plan: true }, ...(base.cambios ?? []).map((q) => ({ ...q, plan: false }))].filter((q) => d.alimentos.has(q.alimentoId))
  const usa = async (q: typeof ops[number]) => { const antes = i.alimentoId === base.alimentoId ? null : i.alimentoId, pon = (v: string | null) => guardarDia(d, x, f, { cambio: [c.id, i.id, v] }); if (await pon(q.plan ? null : q.alimentoId)) { avisar(`${d.alimentos.get(q.alimentoId)!.nombre}, ${num(q.gramos, 0)} g`, { texto: 'Deshacer', hacer: () => void pon(antes) }); cerrar() } }
  return <Dialogo titulo={a?.nombre ?? 'Alimento'} cerrar={cerrar}>
    <p className="linea-datos num"><span><b>{num(i.gramos, 0)}</b> g</span>{u && !u.cerca && <span><b>{u.t}</b>{u.talla && ` de talla ${u.talla}`}</span>}</p>
    {u?.talla && <p>{u.real ? `Sin cáscara, ${u.t} de talla ${u.talla} pesan unos ${u.real} g. Para que sea exacto: ${u.justo!.toLowerCase()}` : 'Los gramos son sin cáscara.'}</p>}
    {u?.cerca && <p>{u.justo ? `No sale con huevos enteros. ${u.justo}` : `${u.t[0]!.toUpperCase() + u.t.slice(1)} pesan unos ${u.real} g. Mandan los gramos del plan.`}</p>}
    {k ? <p>Se pesa en crudo. Ya cocinado se queda en unos <b className="num">{num(Math.round((i.gramos * k) / 5) * 5, 0)} g</b>, según el tiempo y el agua.</p> : /cocid|bote|conserva/i.test(a?.nombre ?? '') ? <p>Se pesa ya cocido y escurrido.</p> : null}
    {a && vs.no(a.nombre) && <p className="aviso-n" role="status">Puede chocar con lo que pusiste en tu cuestionario. Si es una alergia o una intolerancia, no lo tomes y avisa a tu preparador.</p>}
    {ops.length > 1 ? <section className="pila junta"><h3>Puedes cambiarlo por</h3><ul className="lista">{ops.map((q) => { const es = q.alimentoId === i.alimentoId; return <li key={q.alimentoId} className="fila" style={{ padding: '10px 0' }}><span className="crece"><b>{d.alimentos.get(q.alimentoId)!.nombre}, <span className="num">{num(q.gramos, 0)} g</span></b><br /><span className="suave chica num">{es ? 'Lo que toca hoy' : cambia(ya, macros([q], d.alimentos))}{q.plan && !es ? '. El de tu plan' : ''}</span>{!es && vs.no(d.alimentos.get(q.alimentoId)!.nombre) && <span className="aviso-n chica" style={{ display: 'block' }}>Choca con tu cuestionario: consúltalo antes.</span>}</span>{!es && puede && <button type="button" className="boton chico" aria-label={`Hoy ${d.alimentos.get(q.alimentoId)!.nombre}`} onClick={() => void usa(q)}>Usar hoy</button>}</li> })}</ul></section>
      : <p className="suave">Tu preparador no ha dejado cambios para este alimento. Si no te va bien, pídeselo por mensaje.</p>}
    <Mas t="Calorías y macros"><p className="linea-datos num"><span><b>{num(ya.kcal, 0)}</b> kcal</span><span><b>{num(ya.p, 1)}</b> g proteína</span><span><b>{num(ya.h, 1)}</b> g hidratos</span><span><b>{num(ya.g, 1)}</b> g grasa</span></p></Mas>
  </Dialogo>
}
