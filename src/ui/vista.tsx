import { useState, type ReactNode } from 'react'
import { detalleDe, PERFILES, perfilDe } from '../dominio/vista.ts'
import { useMarco, useSujeto } from './contexto.tsx'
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
