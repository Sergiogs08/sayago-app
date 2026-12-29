import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, DIAS, hoy, lunes, sumar } from '../dominio/fechas.ts'
import { Trazo } from '../ui/iconos.tsx'
import { agenda } from './planificacion.ts'
import './calendario.css'

/** La semana del equipo: revisiones, finales de plan, controles, objetivos y decisiones, cada cosa en su día */
export function Calendario() {
  const d = useDatos(), [k, pon] = useState(0), [todo, abre] = useState<string | null>(null), ref = hoy(), l = sumar(lunes(ref), k * 7), es = agenda(d.atletas, ref, k), MAX = 4
  return <section className="calendario" aria-label="Calendario del equipo">
    <header className="fila entre"><h2>{k ? `Semana del ${corta(l)}` : 'Esta semana'}</h2><div className="fila"><button type="button" className="boton redondo" aria-label="Semana anterior" onClick={() => pon(k - 1)}><Trazo n="atras" /></button>{k !== 0 && <button type="button" className="enlace" onClick={() => pon(0)}>Hoy</button>}<button type="button" className="boton redondo" aria-label="Semana siguiente" onClick={() => pon(k + 1)}><Trazo n="delante" /></button></div></header>
    <ol>{DIAS.map((t, i) => { const f = sumar(l, i), xs = es.filter((e) => e.fecha === f), ve = todo === f ? xs : xs.slice(0, MAX); return <li key={t} className={(f === ref ? 'hoy' : f < ref ? 'pasado' : '') + (xs.length ? '' : ' libre')}><h3><span>{t.slice(0, 3)}</span><b className="num">{Number(f.slice(8))}</b></h3>
      {xs.length ? <ul>{ve.map((e, j) => <li key={e.url + e.titulo + j}><Link href={e.url}><b>{e.nombre}</b><span>{e.titulo}</span></Link></li>)}</ul> : <p className="oculto">Nada previsto</p>}{xs.length > ve.length && <button type="button" className="enlace" onClick={() => abre(f)}>{xs.length - ve.length} más</button>}</li> })}</ol>
    {!es.length && <p className="suave">Sin revisiones ni cambios previstos.</p>}
  </section>
}
