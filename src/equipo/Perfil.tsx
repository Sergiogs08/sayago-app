import { Link } from 'wouter'
import { useSujeto } from '../ui/contexto.tsx'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { tecnica } from '../dominio/inteligencia.ts'
import { Lamina } from '../ui/piezas.tsx'
import { Rasgos } from '../ui/Rasgos.tsx'
import { MemoriaDecisiones } from './Decisiones.tsx'
import { Memoria } from './Memoria.tsx'
import { Laboratorio } from './Laboratorio.tsx'
import './revision.css'

/** Lo que se sabe de esta persona, lo que se ha decidido y lo que se está probando */
export function Perfil() {
  const { x, d, base } = useSujeto(), n1 = x.ficha.nombre.split(' ')[0], cam = x.sesiones.filter((s) => s.fecha >= sumar(hoy(), -27)).flatMap((s) => Object.values(s.series).flatMap((q) => { const t = !q.borrada && tecnica(q.cam); return t ? [{ id: q.id, f: s.fecha, e: d.ejercicios.get(q.ejercicioId)?.nombre ?? 'Ejercicio', ej: q.ejercicioId, t }] : [] })).reverse().slice(0, 12)
  return <Lamina titulo={`Perfil de ${x.ficha.nombre}`} ancho={1240}><div className="pila ancha">
    <header><h1>Cómo responde {n1}</h1><p className="suave">Sale de lo que registra. Cada lectura dice con cuántos datos cuenta y qué más podría explicarla.</p></header>
    <Memoria />
    <Rasgos coach />
    <Laboratorio />
    <MemoriaDecisiones />
    {cam.length > 0 && <section className="pila junta"><h2>Medido por la cámara</h2><p className="suave chica">Últimas cuatro semanas. Son estimaciones y dependen del ángulo de grabación.</p><ul className="lista">{cam.map((q) => <li key={q.id}><Link href={`${base}/progreso/${q.ej}`} className="fila-boton"><span className="crece"><b>{q.e}</b><br /><span className="suave chica">{corta(q.f)}. {q.t}</span></span></Link></li>)}</ul></section>}
  </div></Lamina>
}
