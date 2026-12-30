import { Link } from 'wouter'
import { Barra, Dialogo } from '../../ui/piezas.tsx'
import { enPalabras, llevas, type Medalla } from '../forja.ts'
import { piezaDe } from './forjado.ts'
import { largaCon, mayus, MedallaViva, Medallon } from './piezas.tsx'

/** Rareza, dicha con palabras: no se fía solo al color del metal */
export const RAREZA = { hierro: 'Hierro', bronce: 'Bronce', plata: 'Plata', oro: 'Oro', fuego: 'Brasa' } as const
/** Una medalla de cerca: si es tuya, se gira; si no, dice cuánto falta */
export function Detalle({ m, cerrar }: { m: Medalla; cerrar: () => void }) {
  return <Dialogo titulo={m.nombre} cerrar={cerrar}>{m.ya ? <MedallaViva p={piezaDe(m)} /> : <div className="medalla-viva"><Medallon p={piezaDe(m)} ya={false} t={220} /></div>}<p className="grande">{mayus(enPalabras(m))}.</p>{m.ya ? <><p className="suave">{RAREZA[m.metal]}. Desde el {largaCon(m.ya.f)}{m.ya.t && !m.ya.t.startsWith('Semana del') ? `, con ${m.ya.t}` : ''}.</p>{m.ya.ir && <Link href={m.ya.ir} className="boton lleno">Ver ese día</Link>}</> : <><Barra pct={(m.v / m.meta) * 100} /><p className="suave">Llevas {llevas(m)}. {m.familia.dice}</p></>}</Dialogo>
}
