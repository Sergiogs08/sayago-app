import { useState } from 'react'
import { Link } from 'wouter'
import { hoy, sumar, corta, diasEntre } from '../dominio/fechas.ts'
import { semanaBloque } from '../dominio/bloque.ts'
import { useSujeto } from '../ui/contexto.tsx'
import type { Cerrada } from './calculo.ts'
import { clasificacion, rival, temporada } from './arena.ts'
export function Temporada({ ss }: { ss: Cerrada[] }) {
  const { x, base, soyPreparador } = useSujeto(),
    r = x.rutina?.contenido,
    f = hoy(),
    b = r && semanaBloque(r, f)
  const metas=x.objetivos.filter(o=>o.estado==='abierto'&&o.para).sort((a,b)=>a.para!.localeCompare(b.para!))
  const [codigo, pon] = useState(''),
    [acepta, aceptar] = useState(false)
  const [otros, lista] = useState<number[]>([]),
    [aviso, informa] = useState('')
  const t = acepta ? temporada(x, ss, f) : null
  const otro = t ? rival(codigo, t.fin) : null
  return (
    <section className="tarjeta pila">
      <header>
        <span className="suave chica">SAYAGO ARENA · CARRERA</span>
        <h2>{r?.nombre ?? 'Trayectoria'}</h2>
      </header>
      {metas.length>0&&<details className="sg-pasos"><summary>Objetivos · {metas.length}</summary>
       <ul>{metas.map(o=>{const n=diasEntre(f,o.para!);return <li key={o.id} className="sg-carrera"><strong>{n<0?'—':n}</strong><span>{o.titulo}<br/><small>{n<0?'Fecha superada':n===0?'Hoy':n===1?'Día restante':'Días restantes'} · {corta(o.para!)}</small></span></li>})}</ul></details>}
      {b && r?.bloque && (
        <>
          <p>
            {b.antes ? 'Próxima temporada' : b.despues ? 'Temporada cerrada' : 'Semana ' + (b.k + 1) + ' de ' + b.n} ·{' '}
            {b.nombre || (b.descarga ? 'Descarga' : 'Entrenamiento')}
          </p>
          <div style={{ display: 'flex', gap: 4 }}>
            {r.bloque.semanas.map((q, k) => {
              const inicio = sumar(r.bloque!.inicio, k * 7)
              const dias = new Set(
                ss.filter((s) => s.plan === x.rutina?.id && s.fecha >= inicio && s.fecha < sumar(inicio, 7) && s.completa).map((s) => s.dia),
              ).size
              return (
                <span
                  key={k}
                  role="img"
                  aria-label={'Semana ' + (k + 1) + ', ' + dias + ' días completados'}
                  style={{
                    flex: 1,
                    borderRadius: 6,
                    height: 12,
                    background: dias ? '#c2974a' : '#8885',
                    outline: k === b.k && !b.antes && !b.despues ? '2px solid currentColor' : 'none',
                  }}
                  title={q.nombre}
                />
              )
            })}
          </div>
          <small>Oro indica semanas con algún día completado. El borde marca la semana actual.</small>
        </>
      )}
      {x.objetivos
        .filter((o) => o.estado !== 'cerrado')
        .map((o) => (
          <p key={o.id}>
            {o.estado === 'logrado' ? '✓ Logrado' : 'Meta'} · {o.titulo}
            {o.para ? ' · ' + corta(o.para) : ''}
          </p>
        ))}
      <div className="fila envuelve">
        <Link className="boton" href={base + '/progreso'}>
          Récords
        </Link>
        <Link className="boton" href={base + '/progreso/historial'}>
          Historial
        </Link>
      </div>
      {!soyPreparador && (
        <details>
          <summary>Reto privado de constancia</summary>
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
              className="boton"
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
                            {q.puesto}. {q.i ? 'Rival ' + q.i : 'Tú'} · {q.puntos} pts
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
        </details>
      )}
    </section>
  )
}
