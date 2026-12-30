import { useMemo, useState } from 'react'
import { cuanto } from '../../atleta/deporte/Dia.tsx'
import { Tramos } from '../../atleta/deporte/comun.tsx'
import { resumenItem, semanaBloque, semanasDe } from '../../dominio/bloque.ts'
import { agenda, refsDe } from '../../dominio/deporte/agenda.ts'
import type { Expediente } from '../../dominio/analisis.ts'
import { corta, DIAS, hoy, lunes, sumar } from '../../dominio/fechas.ts'
import type { Plan, Rutina } from '../../dominio/tipos.ts'
import { useSujeto } from '../../ui/contexto.tsx'
import { Dialogo } from '../../ui/piezas.tsx'

/** El plan tal y como le va a llegar, día a día, antes de aprobarlo. No guarda nada. */
export function AsiLoVera({ plan, r, cerrar }: { plan: Plan & { id: string }; r: Rutina; cerrar: () => void }) {
  const { d, x } = useSujeto(), l0 = lunes(r.bloque?.inicio ?? hoy()), n = semanasDe(r), [k, ponK] = useState(Math.max(0, Math.min(n - 1, semanaBloque(r, hoy())?.k ?? 0))), [i, ponI] = useState(0), f = sumar(l0, k * 7 + i)
  const x2 = useMemo((): Expediente => { const p = { ...plan, estado: 'activo', aprobado: '2000-01-01T00:00:00.000Z', contenido: r } as unknown as NonNullable<Expediente['rutina']>; return { ...x, rutina: p, siguiente: null, planes: [p as never], sesiones: [], actividades: [], ajustes: [], pausas: [] } }, [x, plan, r]), ts = agenda(x2, f), vs = refsDe(x)
  return <Dialogo titulo={`Así lo verá ${x.ficha.nombre.split(' ')[0]}`} cerrar={cerrar}>{n > 1 && <label className="campo"><span>Semana</span><select value={k} onChange={(e) => ponK(+e.target.value)}>{Array.from({ length: n }, (_, w) => <option key={w} value={w}>{w + 1}{r.bloque?.semanas[w]?.nombre ? `. ${r.bloque.semanas[w]!.nombre}` : ''}</option>)}</select></label>}
    <div className="fila dias-prev" role="group" aria-label="Día">{DIAS.map((t, w) => <button key={t} type="button" className="boton chico" aria-pressed={i === w} aria-label={t} onClick={() => ponI(w)}>{w === 2 ? 'X' : t[0]}</button>)}</div>
    <div className="movil-prev"><p className="suave chica">{DIAS[i]}, {corta(f)}</p>{ts.length ? ts.map((t) => <section key={t.clave} className="pila junta"><h3>{t.hora && <span className="num">{t.hora}, </span>}{t.nombre}</h3><p className="suave num">{cuanto(t)}{t.complementaria && '. Complementaria'}</p>{t.espera && <p className="oro">Falta autorización: {t.espera}</p>}{t.dia && <ul className="limpia">{t.dia.items.map((q) => <li key={q.id} className="fila entre"><span>{d.ejercicios.get(q.ejercicioId)?.nombre ?? 'Ejercicio'}</span><span className="suave num chica fijo">{resumenItem(q)}</span></li>)}</ul>}{t.pauta && <>{t.pauta.objetivo && <p>{t.pauta.objetivo}</p>}<Tramos pauta={t.pauta} modalidad={t.modalidad} vs={vs} />{t.pauta.ajuste && <p className="suave chica">{t.pauta.ajuste}</p>}</>}{t.variantes.length > 0 && <p className="suave chica">También puede elegir: {t.variantes.map((v) => v.nombre.toLowerCase()).join(', ')}.</p>}</section>) : <p>Descanso.</p>}</div></Dialogo>
}
