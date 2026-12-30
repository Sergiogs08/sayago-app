import { Link } from 'wouter'
import { Avisos } from '../../progreso/Carga.tsx'
import { cuanto, queEs, SITUA } from '../../atleta/deporte/Dia.tsx'
import { diceKm } from '../../atleta/deporte/comun.tsx'
import { cumple, esMulti, conPruebas, semanaDe } from '../../dominio/deporte/agenda.ts'
import { avisosCarga } from '../../dominio/deporte/avisos.ts'
import { partes, total } from '../../dominio/deporte/carga.ts'
import { parciales } from '../../dominio/deporte/referencias.ts'
import { escribeTiempo } from '../../dominio/deporte/tiempo.ts'
import { corta, DIAS, hoy, num, sumar } from '../../dominio/fechas.ts'
import { useSujeto } from '../../ui/contexto.tsx'
import { hecho } from './hecho.ts'
import './equipo-deporte.css'

/** La semana entera de quien hace más de un deporte: lo previsto al lado de lo hecho, sin abrir ninguna sesión. Primero, lo que se sale de lo normal. */
export function SemanaDeporte({ l, avisos = true }: { l: string; avisos?: boolean }) {
  const { x, base } = useSujeto(); if (!esMulti(x) && !conPruebas(x)) return null
  const fin = [sumar(l, 6), hoy()].sort()[0]!, dias = semanaDe(x, l), c = cumple(x, l, fin), t = total(partes(x.sesiones, x.actividades, l, sumar(l, 6))), av = avisos ? avisosCarga(x, fin) : []
  return <section className="pila junta"><div className="fila entre"><h2>Todas sus sesiones</h2><Link className="enlace" href={`${base}/calendario`}>Calendario</Link></div>
    <p className="linea-datos num"><span><b>{c.hechas}</b> de {c.previstas} previstas</span><span><b>{num(t.u, 0)}</b> de carga{t.parcial ? ', faltan datos' : ''}</span><span><b>{num(t.minutos, 0)}</b> minutos</span></p>
    {av.length > 0 && <Avisos av={av.slice(0, 4)} base={base} />}
    <ul className="lista semana-dep">{dias.flatMap(({ fecha, toca }, i) => toca.map((q) => { const a = q.tipo === 'deporte' ? x.actividades.find((z) => z.id === q.registro) : undefined, ps = a ? parciales(a).filter((p) => p.segundos) : [], falta = q.situacion === 'pendiente' && fecha < hoy() && !q.espera; return <li key={fecha + q.clave} data-falta={falta || q.situacion === 'no-hecha' || undefined}><span className="cuando num">{DIAS[i]!.slice(0, 3)} {Number(fecha.slice(-2))}</span><div className="crece"><b>{q.nombre}</b>{q.variante && <span className="pastilla oro">{q.variante.nombre}</span>}{q.ajuste && <span className="pastilla">Cambiada</span>}<br /><span className="suave chica num">Previsto, {[cuanto(q), queEs(q)].filter(Boolean).join('. ') || 'sin pauta'}</span><br /><span className="chica num">{q.situacion === 'hecha' || q.situacion === 'no-hecha' ? `${SITUA[q.situacion]}, ${hecho(x, q)}` : falta ? 'Sin registrar' : q.espera ? `Falta autorización: ${q.espera}` : SITUA[q.situacion]}</span>
      {ps.length > 0 && <details><summary>{ps.length} {ps.length === 1 ? 'tiempo' : 'tiempos'}</summary><p className="num chica">{ps.map((p) => `${p.metros ? `${diceKm(p.metros)} en ` : ''}${escribeTiempo(p.segundos!)}${p.malo ? ' (no cuenta)' : ''}`).join(', ')}</p></details>}{typeof a?.v.nota === 'string' && <p className="chica">«{a.v.nota}»</p>}</div>{q.registro && q.tipo === 'deporte' && <Link className="enlace" href={`${base}/sesion/${fecha}/${encodeURIComponent(q.id)}`} aria-label={`Ver ${q.nombre} del ${corta(fecha)}`}>Ver</Link>}</li> }))}</ul>
  </section>
}
