import { useState, type ReactNode } from 'react'
import { detalleDe, PERFILES, perfilDe } from '../dominio/vista.ts'
import { useMarco, useMedia, useSujeto } from './contexto.tsx'
import { Trazo } from './iconos.tsx'

/** Cómo ve la app quien la está usando. El preparador, al mirar a un cliente, lo ve siempre entero. */
export function useDetalle() {
  const { x, soyPreparador } = useSujeto(), { pref } = useMarco(), detalle = soyPreparador ? 'completa' as const : detalleDe(x.ficha, pref.vista)
  return { detalle, sencilla: detalle === 'sencilla', perfil: PERFILES[perfilDe(x.ficha)] }
}
/** Lo que no hace falta de entrada. En la vista sencilla se abre con un toque; en la completa ya está abierto, salvo que `siempre` lo guarde en las dos. */
export function Mas({ t, q, siempre, children }: { t: string; /** qué hay dentro */ q?: string; siempre?: boolean; children: ReactNode }) {
  const { sencilla } = useDetalle(), [ab, abrir] = useState(false)
  if (!sencilla && !siempre) return <>{children}</>
  return <section className="mas-de"><button type="button" className="fila-boton" aria-expanded={ab} onClick={() => abrir(!ab)}><span className="crece"><b>{t}</b>{q && <span className="suave chica">{q}</span>}</span><Trazo n="delante" /></button>{ab && <div className="pila ancha mas-dentro">{children}</div>}</section>
}

/** Lo que en pantalla grande se lee de un vistazo y en el móvil obligaría a deslizar media página */
export function EnMovil({ t, q, children }: { t: string; q?: string; children: ReactNode }) { return useMedia('(min-width: 900px)') ? <>{children}</> : <Mas t={t} {...(q && { q })} siempre>{children}</Mas> }

/** Una sección que plegada ya dice lo suyo: el título y, debajo, el dato por el que casi siempre se abriría. En ancho puede salir abierta. Lo de dentro no se calcula hasta que hace falta. */
export function Pliega({ t, q, n, abierta, enAncho, children }: { t: string; /** el dato, no «ver más» */ q?: ReactNode; n?: number; abierta?: boolean; enAncho?: boolean; children: ReactNode }) {
  const ancho = useMedia('(min-width: 1100px)'), [ab, abrir] = useState<boolean | null>(null), si = ab ?? (!!abierta || (!!enAncho && ancho))
  return <details className="pliega" open={si}><summary onClick={(e) => { e.preventDefault(); abrir(!si) }}><span className="crece"><h2>{t}{n !== undefined && <b className="num pliega-n">{n}</b>}</h2>{q && <span className="pliega-q num">{q}</span>}</span><Trazo n="delante" /></summary>{si && <div className="pila pliega-d">{children}</div>}</details>
}
