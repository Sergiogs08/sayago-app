import { useState } from 'react'
import { Link } from 'wouter'
import { corta, diasEntre, hoy, sumar } from '../dominio/fechas.ts'
import { rutinaSemana, semanaBloque } from '../dominio/bloque.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import type { Cerrada } from './calculo.ts'
import { clasificacion, rival, temporada } from './arena.ts'
/** El bloque semana a semana: lo hecho sobre lo que pedía, y las metas con sus días por delante */
export function Temporada({ ss }: { ss: Cerrada[] }) {
  const { x, base } = useSujeto(), r = x.rutina?.contenido, f = hoy(), b = r && semanaBloque(r, f), metas = x.objetivos.filter((o) => o.estado !== 'cerrado').sort((p, q) => (p.para ?? '9').localeCompare(q.para ?? '9'))
  const semanas = r?.bloque?.semanas.map((q, k) => { const inicio = sumar(r.bloque!.inicio, k * 7), pide = rutinaSemana(r, k).dias.filter((d) => d.items.length).length; return { q, k, pide, hechos: Math.min(pide, new Set(ss.filter((s) => s.plan === x.rutina?.id && s.fecha >= inicio && s.fecha < sumar(inicio, 7) && s.completa).map((s) => s.dia)).size) } })
  if (!r && !metas.length) return null
  return <section className="pila temporada"><header><h2>{r?.nombre ?? 'Tus metas'}</h2>{b && <p className="suave">{b.antes ? 'Todavía no ha empezado' : b.despues ? 'Bloque terminado' : `Semana ${b.k + 1} de ${b.n}, ${(b.nombre || (b.descarga ? 'descarga' : 'entrenamiento')).toLowerCase()}`}</p>}</header>
    {semanas && <ol className="temporada-semanas">{semanas.map(({ q, k, pide, hechos }) => { const esta = b && k === b.k && !b.antes && !b.despues; return <li key={k} className={esta ? 'esta' : undefined}><span className="temporada-dias" aria-hidden>{Array.from({ length: pide }, (_, d) => <i key={d} className={d < hechos ? 'si' : ''} />)}</span><span className="chica num"><span className="oculto">Semana {k + 1}{q.descarga ? ', descarga' : ''}{esta ? ', en curso' : ''}: </span>{b && !b.despues && (b.antes || k > b.k) ? `${pide} días` : `${hechos} de ${pide}`}</span></li> })}</ol>}
    {metas.length > 0 && <ul className="lista">{metas.map((o) => { const n = o.para ? diasEntre(f, o.para) : null; return <li key={o.id} className="fila entre temporada-meta"><span className="crece">{o.titulo}</span><span className="suave num">{o.estado === 'logrado' ? 'Lograda' : n == null ? 'Sin fecha' : n < 0 ? `Era el ${corta(o.para!)}` : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `Quedan ${n} días`}</span></li> })}</ul>}
    <p className="fila envuelve" style={{ gap: '0 24px' }}><Link className="enlace" href={base + '/progreso'}>Récords</Link><Link className="enlace" href={base + '/progreso/historial'}>Historial de entrenos</Link></p>
  </section>
}

/** Constancia frente a quien elijas, con un código que solo lleva fecha y puntos */
export function RetoPrivado({ ss, cerrar }: { ss: Cerrada[]; cerrar: () => void }) {
  const { x } = useSujeto(), f = hoy()
  const [codigo, pon] = useState(''), [acepta, aceptar] = useState(false), [otros, lista] = useState<number[]>([]), [aviso, informa] = useState('')
  const t = acepta ? temporada(x, ss, f) : null, otro = t ? rival(codigo, t.fin) : null
  return (
    <Dialogo titulo="Reto privado de constancia" cerrar={cerrar}>
          <div className="pila junta">
            <p>
              Compara las cuatro últimas semanas cerradas con las cuatro anteriores. Hasta 80 puntos por cumplir tu rutina y 20 por mantener o
              mejorar tu adherencia. Una sesión repetida no suma.
            </p>
            <p>
              Intercambia el código solo con quien elijas. Incluye fecha y puntos, sin nombres ni marcas. Comparación de confianza, sin
              verificación externa.
            </p>
            <button
              className={"boton lleno" + (acepta ? "" : " principal")}
              onClick={() => {
                aceptar(!acepta)
                pon('')
                lista([])
                informa('')
              }}
            >
              {acepta ? 'Salir del reto' : 'Participar'}
            </button>
            {acepta &&
              (t ? (
                <>
                  <label className="campo">
                    Tu código
                    <input readOnly className="entrada" value={t.codigo} onFocus={(e) => e.target.select()} />
                  </label>
                  <div className="fila envuelve">
                    <button
                      className="boton"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(t.codigo)
                          informa('Código copiado.')
                        } catch {
                          informa('Selecciona el código para copiarlo manualmente.')
                        }
                      }}
                    >
                      Copiar
                    </button>
                    {typeof navigator.share === 'function' && (
                      <button
                        className="boton"
                        onClick={() => void navigator.share({ text: t.codigo }).catch(() => informa('No se compartió el código.'))}
                      >
                        Compartir código
                      </button>
                    )}
                  </div>
                  <span role="status">{aviso}</span>
                  <label className="campo">
                    Código de tu rival
                    <input className="entrada" maxLength={24} value={codigo} onChange={(e) => pon(e.target.value)} />
                  </label>
                  <p role="status">{codigo && otro === null ? 'Comprueba el código y la semana.' : ''}</p>
                  <button
                    className="boton"
                    disabled={otro === null || otros.length >= 14}
                    onClick={() => {
                      if (otro !== null) {
                        lista([...otros, otro])
                        pon('')
                        informa('Rival añadido.')
                      }
                    }}
                  >
                    Añadir rival
                  </button>
                  <small>
                    Un código por persona. Dos personas pueden lograr la misma puntuación. La lista se borra al salir de esta pantalla.
                  </small>
                  {otros.length > 0 && (
                    <ol className="lista" aria-label="Clasificación privada">
                      {clasificacion(t.puntos, otros).map((q) => (
                        <li className="fila entre" key={q.i}>
                          <span>
                            {q.puesto}. {q.i ? 'Rival ' + q.i : 'Tú'}, {q.puntos} puntos
                          </span>
                          {q.i > 0 && (
                            <button
                              className="boton"
                              aria-label={'Quitar rival ' + q.i}
                              onClick={() => lista(otros.filter((_, k) => k !== q.i - 1))}
                            >
                              Quitar
                            </button>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              ) : (
                <p>
                  Faltan semanas con rutina. Cada bloque requiere tres semanas evaluables, sin pausas ni cambios de plan a mitad de semana.
                </p>
              ))}
          </div>
    </Dialogo>
  )
}
