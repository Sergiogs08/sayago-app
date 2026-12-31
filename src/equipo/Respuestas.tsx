import { useState } from 'react'
import { INICIAL } from '../dominio/inicial.ts'
import { fichaCon } from './ficha-con.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { corta, iso } from '../dominio/fechas.ts'
import { Link } from 'wouter'

export function Respuestas() {
  const { d, x, base } = useSujeto(), { avisar } = useMarco(), i = x.inicial, [todo, ver] = useState(!x.rutina)
  if (!i?.enviada) return null
  const n = fichaCon(x.ficha, i), cambia = JSON.stringify(n) !== JSON.stringify(x.ficha), clave = 'inicial:' + i.enviada, nuevo = !x.aplazadas.some((q) => q.clave === clave)
  const visto = () => d.guardar('aplazada', `${x.id}:apl:${clave}`, x.id, { clave, hasta: '9999-12-31' })
  return <section className="pila"><header className="fila entre"><div><h2>Su cuestionario</h2><p className="suave chica">Enviado el {corta(iso(new Date(i.enviada)))}.</p></div><button type="button" className="enlace" aria-expanded={todo} onClick={() => ver(!todo)}>{todo ? 'Plegar' : 'Ver'}</button></header>
    {todo && <dl className="respuestas">{INICIAL(i).map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>}
    <div className="fila envuelve">{cambia && <button type="button" className="boton chico" onClick={() => void d.guardar('atleta', x.id, x.id, n).then((ok) => { if (ok) { avisar('Pasado a la ficha.'); if (nuevo) void visto() } })}>Pasar a la ficha</button>}{(!x.rutina || !x.dieta) && <Link href={`${base}/alta`} className="boton chico principal">Ver su primer plan</Link>}{nuevo && <button type="button" className="enlace" onClick={() => void visto().then((ok) => { if (ok) avisar('Quitado de pendientes.') })}>Marcar como leído</button>}</div>
  </section>
}
