import { useEffect, useState } from 'react'
import { useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { llamar } from '../datos/servidor.ts'
import type { Uso } from '../datos/uso.ts'
import { pasosAlta, recordatorio } from '../dominio/arranque.ts'
import { corta, num } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { cuando } from '../ui/Movil.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Pliega } from '../ui/vista.tsx'

let guardado: { de: string; at: number; xs: Uso[] } | null = null
/** Una consulta para todo el equipo, y vale un minuto. `null`: no se sabe, que no es lo mismo que «no». */
export function useUsos(): Uso[] | null {
  const d = useDatos(), yo = d.usuario.id, [xs, pon] = useState<Uso[] | null>(() => guardado?.de === yo ? guardado.xs : null)
  useEffect(() => { if (d.modo !== 'servidor' || d.usuario.rol !== 'preparador' || (guardado?.de === yo && Date.now() - guardado.at < 6e4)) return; let v = true; void llamar<Uso[]>('uso_clientes').then((q) => { guardado = { de: yo, at: Date.now(), xs: q }; if (v) pon(q) }, () => {}); return () => { v = false } }, [d, yo])
  return xs
}
const SIS = { ios: 'iPhone o iPad', android: 'Android', ordenador: 'Ordenador' }, MODO = { instalada: 'app instalada', navegador: 'navegador', nativa: 'app nativa' }, DICE = { si: 'Sí', no: 'Todavía no', nose: 'No se sabe' }
/** Cómo va con la app: lo confirmado, lo que falta y lo que no se puede saber */
export function SuApp() {
  const { d, x, base } = useSujeto(), us = useUsos(), [, ir] = useLocation(), u = us?.find((q) => q.id === x.id) ?? null, ps = pasosAlta(x, u), r = recordatorio(x, u), a = u?.aparatos[0], nuevo = !x.sesiones.length
  if (d.modo !== 'servidor' && !nuevo) return null
  const falla = u?.aparatos.find((q) => q.fallo || q.pendientes > 0)
  const q = r ? `${r.que}.` : falla ? `${falla.pendientes ? `${num(falla.pendientes, 0)} cambios sin enviar` : falla.fallo} en su ${SIS[falla.sistema]}.` : a ? `${SIS[a.sistema]}, ${MODO[a.modo]}. Última vez, ${cuando(a.ultima)}.` : 'Todavía no ha entrado con esta versión: no se sabe.'
  return <Pliega t="Su app" q={q} abierta={!!r}><ul className="lista alta-pasos">{ps.map((p) => <li key={p.id} data-e={p.e}><i>{p.e === 'si' ? <Trazo n="bien" /> : p.e === 'nose' ? '?' : ''}</i><span className="crece"><b>{p.t}</b>{p.q && <span className="suave chica">{p.q}</span>}</span><span className="suave chica fijo">{p.e === 'si' && p.cuando ? corta(p.cuando.slice(0, 10)) : DICE[p.e]}</span></li>)}</ul>
    {u && u.aparatos.length > 0 && <table className="tabla"><thead><tr><th>Aparato</th><th>Última vez</th><th>Último envío</th><th>Versión</th></tr></thead><tbody>{u.aparatos.slice(0, 4).map((q) => <tr key={q.dispositivo}><th scope="row">{SIS[q.sistema]}<br /><span className="suave chica">{MODO[q.modo]}{q.pendientes > 0 ? `, ${q.pendientes} sin enviar` : ''}</span></th><td>{cuando(q.ultima)}</td><td>{q.sinc ? cuando(q.sinc) : 'No consta'}</td><td className="num">{q.version}</td></tr>)}</tbody></table>}
    {r && <div className="pila junta"><p className="pozo">«{r.texto}»</p><button type="button" className="boton" onClick={() => void d.borradorRevision('chat:' + x.id, r.texto).then(() => ir(`${base}/mensajes`))}>Llevarlo al chat para revisarlo</button><p className="suave chica">Queda escrito en el chat. No se manda hasta que pulses Enviar.</p></div>}</Pliega>
}
