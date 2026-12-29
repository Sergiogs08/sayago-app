import { Link } from 'wouter'
import { hoy, sumar, corta, diasEntre } from '../dominio/fechas.ts'
import { semanaBloque } from '../dominio/bloque.ts'
import { useSujeto } from '../ui/contexto.tsx'
import type { Cerrada } from './calculo.ts'
import { arena } from '../arena/estado.ts'
import { temporada } from './arena.ts'
export function Temporada({ ss }: { ss: Cerrada[] }) {
  const { d, x, base, soyPreparador } = useSujeto(),
    r = x.rutina?.contenido,
    f = hoy(),
    b = r && semanaBloque(r, f)
  const metas=x.objetivos.filter(o=>o.estado==='abierto'&&o.para).sort((a,b)=>a.para!.localeCompare(b.para!))
  const t = temporada(arena(x, d.ejercicios, f).sem)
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
      {t && (
        <div className="pila junta">
          <h3>{soyPreparador ? 'Sus' : 'Tus'} últimas cuatro semanas</h3>
          <p>
            <b className="num">{Math.round(t.ahora * 100)} %</b> del plan cumplido. En las cuatro anteriores, <span className="num">{Math.round(t.antes * 100)} %</span>.
          </p>
          <p className="suave chica">Solo semanas cerradas, sin contar las pausas. Repetir una sesión no suma.</p>
        </div>
      )}
    </section>
  )
}
