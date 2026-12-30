import type { ReactNode } from 'react'
import type { Foto } from '../dominio/fotos-sayago.ts'
import { Toma } from './Toma.tsx'

/** Foto con texto encima, para abrir un apartado. Siempre a oscuras, también con la app en claro, para que se lea igual sobre cualquier foto. */
export const Apertura = ({ foto, children, clase = '' }: { foto: Foto; children: ReactNode; clase?: string }) => <section className={('apertura ' + clase).trim()}><Toma foto={foto} oculta prisa medidas="(min-width: 900px) 820px, 100vw" /><div className="apertura-texto">{children}</div></section>
