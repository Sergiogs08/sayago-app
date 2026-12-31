import { useState } from 'react'
import { Link } from 'wouter'
import { useSujeto } from '../ui/contexto.tsx'
import { decisiones } from '../dominio/decisiones.ts'
import { corta, iso } from '../dominio/fechas.ts'
import { DECIDE, pruebas } from '../dominio/laboratorio.ts'
import { libres } from '../dominio/notas.ts'

const QUE = { todo: 'Todo', planes: 'Planes', revisiones: 'Revisiones', decisiones: 'Decisiones y pruebas', medidas: 'Medidas', notas: 'Notas' } as const
type Que = keyof typeof QUE
/** Todo lo que ha pasado con esta persona, en orden y con acceso a cada cosa */
export function Historia({ sin }: { /** el título ya está puesto */ sin?: boolean }) {
  const { x, base } = useSujeto(), [n, mas] = useState(8), [q, filtra] = useState<Que>('todo')
  const es = ([
    ...x.planes.filter((p) => p.aprobado).map((p) => ({ k: 'planes', f: p.aprobado!, t: `${p.tipo === 'rutina' ? 'Rutina' : 'Dieta'}, versión ${p.version}`, d: p.motivo, ir: 'revision/cambios' })),
    ...x.revisiones.map((r) => { const a = x.respuestas.get(r.id); return { k: 'revisiones', f: r.enviada, t: `Revisión del ${corta(r.semana)}`, d: [r.comentario, a ? `Le contestaste: ${a.texto}` : 'Sin responder.'].filter(Boolean).join(' '), ir: 'revision/' + r.semana } }),
    ...x.medidas.map((m) => ({ k: 'medidas', f: m.fecha, t: 'Control de medidas', d: m.nota ?? '', ir: 'seguimiento/medidas' })),
    ...decisiones(x.notas).map((p) => ({ k: 'decisiones', f: x.notas.find((z) => z.id === p.id)!.at, t: `Decisión: ${p.accion.toLowerCase()}`, d: p.resultado ? `${p.motivo} Resultado: ${p.resultado}` : p.motivo, ir: 'perfil' })),
    ...pruebas(x.notas).map((p) => ({ k: 'decisiones', f: p.inicio, t: `Prueba: ${p.que}`, d: p.decision ? `${DECIDE[p.decision]}. ${p.resultado}` : p.hipotesis, ir: 'perfil' })),
    ...libres(x).map((z) => ({ k: 'notas', f: z.at, t: 'Nota', d: z.texto, ir: '' })),
  ] as { k: Que; f: string; t: string; d: string; ir: string }[]).filter((e) => q === 'todo' || e.k === q).sort((a, b) => b.f.localeCompare(a.f))
  return <section className="pila junta"><div className="fila entre">{!sin && <h2>Historial</h2>}<label className="comparar chica"><span className="oculto">Qué se muestra</span><select value={q} onChange={(e) => { filtra(e.target.value as Que); mas(8) }}>{Object.entries(QUE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label></div>
    {es.length ? <ol className="historial">{es.slice(0, n).map((e, i) => <li key={i}><span className="suave chica">{corta(e.f.length > 10 ? iso(new Date(e.f)) : e.f)}</span><div>{e.ir ? <Link href={`${base}/${e.ir}`}><b>{e.t}</b></Link> : <b>{e.t}</b>}{e.d && <p className="suave chica">{e.d}</p>}</div></li>)}</ol> : <p className="suave">Nada todavía.</p>}
    {es.length > n && <button type="button" className="enlace" onClick={() => mas(n + 20)}>Ver más antiguas</button>}</section>
}
