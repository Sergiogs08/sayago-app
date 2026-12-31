import { Link } from 'wouter'
import { decisiones } from '../dominio/decisiones.ts'
import { cambiosDePlan, efecto, lineas } from '../dominio/efecto.ts'
import { corta, diasEntre, hoy, num, sumar } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'

/** Lo último que se decidió, lo último que se cambió y qué ha pasado desde entonces. Lo que no se puede saber todavía se dice. */
export function Antecedentes() {
  const { d, x, base } = useSujeto(), ref = hoy(), u = decisiones(x.notas).sort((a, b) => b.semana.localeCompare(a.semana))[0], c = cambiosDePlan(x, d.alimentos).find((q) => diasEntre(q.fecha, ref) <= 84), e = c && efecto(x, c.fecha, ref, d.ejercicios)
  // el peso primero si se tocó la comida; las marcas, si se tocó la rutina. Con dos cifras basta: el resto está en su perfil
  const ls = e ? lineas(e).filter((l) => (c.tipo === 'kcal' ? ['Ritmo de peso', 'Hambre'] : ['Marcas', 'RIR medio']).includes(l.t)) : [], cosa = c?.tipo === 'kcal' ? 'kcal al día' : 'series por semana'
  if (!u && !c) return <p className="suave chica">Sin decisiones ni cambios de plan en los últimos tres meses.</p>
  return <dl className="antecedentes">{u && <div><dt>Última decisión</dt><dd><b>{u.accion}</b>, semana del {corta(u.semana)}. {u.motivo}{/[.!?]$/.test(u.motivo) ? '' : '.'} <span className="suave">{u.resultado ? `Resultado: ${u.resultado}` : u.fecha <= ref ? `Tocaba reevaluarla el ${corta(u.fecha)}.` : `Se reevalúa el ${corta(u.fecha)}.`}</span></dd></div>}
    {c && <div><dt>Último cambio</dt><dd><Link className="dedo en-linea" href={`${base}/${c.tipo === 'kcal' ? 'dieta' : 'rutina'}`}><b>De {num(c.antes, 0)} a {num(c.ahora, 0)} {cosa}</b></Link>, el {corta(c.fecha)}. <span className="suave">{!e ? `Ha pasado menos de una semana: se podrá leer desde el ${corta(sumar(c.fecha, 7))}.` : ls.length ? `${ls.map((l) => `${l.t}: ${l.antes} antes, ${l.ahora} después`).join('. ')}. ${e.limites[0] ?? ''}` : 'Faltan datos para comparar antes y después.'}</span></dd></div>}</dl>
}
