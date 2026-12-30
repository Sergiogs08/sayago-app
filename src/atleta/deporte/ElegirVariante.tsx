import type { Toca } from '../../dominio/deporte/agenda.ts'
import { Trazo } from '../../ui/iconos.tsx'
import { Dialogo } from '../../ui/piezas.tsx'

/** Las formas de hacerla que ha dejado autorizadas el preparador. Elegir otra no cuenta como dejarla a medias. */
export function ElegirVariante({ t, porque = [], abre, pon, cerrar }: { /** elegir ya la empieza */ abre?: boolean;  t: Pick<Toca, 'variante' | 'variantes'>; porque?: string[]; pon: (id: string | null) => void; cerrar: () => void }) {
  return <Dialogo titulo="Elige la versión" cerrar={cerrar}>{abre && <p>Al elegirla empieza el entreno con ella.</p>}{porque.length > 0 && <p className="suave">{porque.join('. ')}.</p>}<ul className="lista variantes"><li><button type="button" className="fila-boton" aria-pressed={!t.variante} onClick={() => pon(null)}><span className="crece"><b>La prevista</b></span>{!t.variante && <Trazo n="bien" />}</button></li>{t.variantes.map((v) => <li key={v.id}><button type="button" className="fila-boton" aria-pressed={t.variante?.id === v.id} onClick={() => pon(v.id)}><span className="crece"><b>{v.nombre}</b><br /><span className="suave chica">{v.cuando}</span>{v.condicion && <><br /><span className="chica">{v.condicion}</span></>}</span>{t.variante?.id === v.id && <Trazo n="bien" />}</button></li>)}</ul></Dialogo>
}
