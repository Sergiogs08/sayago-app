import { useMemo, useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { enLote, mensajeDe, toca, type Opcion } from '../dominio/decidir.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { claveAparte } from '../dominio/pendientes.ts'
import { Dialogo } from '../ui/piezas.tsx'
import { useCasos } from './Decidir.tsx'

/** Qué clase de cambio es. Solo se aprueban juntos los del mismo tipo: mezclar una descarga con una subida de calorías no se puede repasar de un vistazo. */
const TIPO = (o: Opcion): [string, string] => o.id === 'bloque' ? ['bloque', 'Repetir o seguir el bloque'] : o.ficha ? ['pasos', 'Cambiar los pasos'] : toca(o) === 'dieta' ? ['dieta', 'Ajustar la dieta'] : ['entreno', 'Ajustar el entreno']
/** Varias personas a la vez, solo con lo que ya está listo. Nada viene marcado, cada una enseña qué le cambia y qué se le escribe, y cada decisión se guarda por separado: si una no puede publicarse, las demás no se ven afectadas y se dice cuál. */
export function EnBloque({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), casos = useCasos(), ref = hoy(), yo = d.usuario.id
  const xs = useMemo(() => casos.filter((c) => c.listo).flatMap(({ id, c }) => { const x = d.expediente(id), o = c.opciones.find((q) => q.id === c.elegida); if (!x || !o) return []; const rev = x.revisiones.find((r) => !x.respuestas.has(r.id)); return [{ id, x, c, o, rev, t: TIPO(o), texto: mensajeDe(x, c, [o], d.ejercicios, { rev, reglas: d.reglas }) }] }), [casos, d])
  const [si, pon] = useState<string[]>([]), [va, ponVa] = useState(false), [res, ponRes] = useState<{ bien: string[]; mal: { n: string; por: string }[] } | null>(null), tipo = xs.find((q) => si.includes(q.id))?.t[0], marca = (id: string, s: boolean) => pon(s ? [...si, id] : si.filter((q) => q !== id)), tipos = [...new Map(xs.map((q) => q.t))]
  const aprueba = async () => {
    ponVa(true); const bien: string[] = [], mal: { n: string; por: string }[] = []
    for (const q of xs.filter((z) => si.includes(z.id))) {
      const n = q.x.ficha.nombre, sin = d.charla(q.id).filter((m) => m.autorId !== yo && !m.leido)
      const l = enLote({ x: q.x, caso: q.c, os: [q.o], texto: q.texto, dias: q.o.dias, ref, ahora: new Date().toISOString(), rev: q.rev, leido: sin.at(-1)?.creado, atiende: d.pendientesMios.filter((p) => p.atletaId === q.id && p.clase === 'carga').map(claveAparte), cierra: undefined, nuevo: nuevoId, registro: (id) => { const r = d.registros.get(id); return r && !r.borrado ? r : null } })
      if ('error' in l) mal.push({ n, por: l.error }); else if (await d.decidir(q.id, l.ops, l.si)) bien.push(n); else mal.push({ n, por: 'Sus datos han cambiado mientras tanto. Ábrelo y revísalo.' })
    }
    ponVa(false); ponRes({ bien, mal })
  }
  if (res) return <Dialogo titulo={res.bien.length === 1 ? 'Una decisión aprobada' : `${res.bien.length} decisiones aprobadas`} cerrar={cerrar}><div className="pila">{res.bien.length > 0 && <p>{res.bien.join(', ')}. Si alguna no pudiera publicarse al llegar al servidor, vuelve aquí y te avisa.</p>}{res.mal.length > 0 && <ul className="lista">{res.mal.map((m) => <li key={m.n}><b>{m.n}</b><p className="suave">{m.por}</p></li>)}</ul>}<button type="button" className="boton principal lleno" onClick={cerrar}>Volver al Radar</button></div></Dialogo>
  return <Dialogo titulo="Aprobar varios" cerrar={cerrar}><div className="pila en-bloque">
    <p className="suave">Marca los que quieras. Solo se pueden juntar cambios del mismo tipo, y cada persona recibe el suyo.</p>
    {tipos.map(([k, t]) => { const suyos = xs.filter((q) => q.t[0] === k), fuera = !!tipo && tipo !== k; return <section key={k} aria-label={t} data-fuera={fuera || undefined}><div className="fila entre"><h3>{t}</h3>{!fuera && suyos.length > 1 && <button type="button" className="enlace chica" onClick={() => pon(suyos.every((q) => si.includes(q.id)) ? [] : suyos.map((q) => q.id))}>{suyos.every((q) => si.includes(q.id)) ? 'Quitar todos' : `Marcar los ${suyos.length}`}</button>}</div>
      <ul>{suyos.map((q) => <li key={q.id}><label className="marcar"><input type="checkbox" disabled={fuera || va} checked={si.includes(q.id)} onChange={(e) => marca(q.id, e.target.checked)} /><i /><span><b>{q.x.ficha.nombre}</b><span className="suave chica">{q.o.titulo}. Se vuelve a mirar el {corta(sumar(ref, q.o.dias))}.</span></span></label>
        <details><summary>Qué cambia y qué se le escribe</summary><ul className="decide-cambios">{q.o.planes.flatMap((p) => p.cambios).slice(0, 14).map((c) => <li key={c}>{c}</li>)}{q.o.ficha?.pasos !== undefined && <li>Pasos: de {q.x.ficha.pasos ?? 'sin objetivo'} a {q.o.ficha.pasos}.</li>}</ul>{q.texto && <blockquote>{q.texto}</blockquote>}</details></li>)}</ul></section> })}
    <button type="button" className="boton principal lleno" disabled={!si.length || va} onClick={() => void aprueba()}>{va ? 'Publicando' : si.length ? `Aprobar ${si.length === 1 ? 'uno' : `los ${si.length}`}` : 'Marca al menos uno'}</button></div></Dialogo>
}
